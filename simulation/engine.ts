import { inputSchema, resultSchema } from '../domain/decode.ts'
import type { Edge, Node, NodeMetrics, RunInput, RunResult, SystemMetrics, TimeWindow, TrafficProfile } from '../domain/models.ts'

type Parcel = { mass: number; operation: 'read' | 'write'; arrivedMs: number; delayMs: number }
type ReasonCounts = Record<string, number>
type Diagnosis = RunResult['bottlenecks'][number]['state']
type Totals = { offered: number; succeeded: number; failed: number }
type Stage = {
  node: Node
  incoming: Edge[]
  outgoing: Edge[]
  queue: Parcel[]
  factor: number
  rate: number
  diagnosis: string
}

const maxParcelWork = 1_000_000
const ascending = (left: string, right: string) => left < right ? -1 : left > right ? 1 : 0
const tolerance = (mass: number) => 1e-12 * Math.max(1, Math.abs(mass))
const massOf = (parcels: readonly Parcel[]) => parcels.reduce((sum, parcel) => sum + parcel.mass, 0)

function finite(value: number) {
  if (!Number.isFinite(value)) throw new Error('The simulation exceeded its numeric limit.')
  return Object.is(value, -0) ? 0 : value
}

function checkBalance(total: number, accounted: number) {
  if (Math.abs(total - accounted) > tolerance(total)) {
    throw new Error('The simulation could not account for all request mass within its numeric tolerance.')
  }
}

function integral(segments: TrafficProfile['segments'], startMs: number, endMs: number) {
  let mass = 0
  for (const segment of segments) {
    const left = Math.max(startMs, segment.startMs)
    const right = Math.min(endMs, segment.endMs)
    if (right <= left) continue
    const rate = (ms: number) => segment.startRps +
      (segment.endRps - segment.startRps) * ((ms - segment.startMs) / (segment.endMs - segment.startMs))
    mass += (rate(left) + rate(right)) * (right - left) / 2000
  }
  return mass
}

function offeredAt(profile: TrafficProfile, startMs: number, endMs: number) {
  if (profile.kind === 'segments') return integral(profile.segments, startMs, endMs)
  const period = profile.periodMs
  const first = startMs % period
  const firstEnd = Math.min(period, first + endMs - startMs)
  const remaining = endMs - startMs - (firstEnd - first)
  return integral(profile.segments, first, firstEnd) +
    Math.floor(remaining / period) * integral(profile.segments, 0, period) +
    integral(profile.segments, 0, remaining % period)
}

function topology(graph: RunInput['graph']) {
  const edges = [...graph.edges].sort((a, b) => ascending(a.id, b.id))
  const unvisited = [...graph.nodes].sort((a, b) => ascending(a.id, b.id))
  const visited = new Set<string>()
  const stages: Stage[] = []
  while (unvisited.length) {
    const index = unvisited.findIndex(node => edges.every(edge => edge.targetId !== node.id || visited.has(edge.sourceId)))
    if (index === -1) throw new Error('Simulation requires an acyclic graph.')
    const [node] = unvisited.splice(index, 1)
    visited.add(node.id)
    stages.push({
      node,
      incoming: edges.filter(edge => edge.targetId === node.id),
      outgoing: edges.filter(edge => edge.sourceId === node.id),
      queue: [],
      factor: 1,
      rate: 0,
      diagnosis: '',
    })
  }
  return stages
}

function fifo(parcels: readonly Parcel[], limit: number) {
  const prefix: Parcel[] = []
  let remaining = limit
  for (let i = 0; i < parcels.length; i++) {
    const parcel = parcels[i]
    if (remaining <= 0) return { prefix, rest: parcels.slice(i) }
    if (parcel.mass > remaining) {
      const restMass = parcel.mass - remaining
      if (restMass === parcel.mass) throw new Error('The simulation cannot represent a positive parcel split.')
      prefix.push({ ...parcel, mass: remaining })
      return { prefix, rest: [{ ...parcel, mass: restMass }, ...parcels.slice(i + 1)] }
    }
    prefix.push(parcel)
    remaining -= parcel.mass
  }
  return { prefix, rest: [] }
}

function emptyMetrics(nodeId: string): NodeMetrics {
  return {
    nodeId, offeredOps: 0, admittedOps: 0, processedOps: 0, rejectedOps: 0, lostOps: 0,
    backlogOps: 0, queueGrowthOps: 0, serviceBudgetOps: 0, utilization: 0, offeredRatio: null,
    queueTailMs: null, stageStatus: 'available', reasonCounts: {},
  }
}

function mergeMetrics(previous: NodeMetrics, tick: NodeMetrics): NodeMetrics {
  const budget = previous.serviceBudgetOps + tick.serviceBudgetOps
  const processed = previous.processedOps + tick.processedOps
  const offered = previous.offeredOps + tick.offeredOps
  const reasons = { ...previous.reasonCounts }
  for (const [reason, count] of Object.entries(tick.reasonCounts)) reasons[reason] = (reasons[reason] ?? 0) + count
  return {
    ...tick,
    offeredOps: offered,
    admittedOps: previous.admittedOps + tick.admittedOps,
    processedOps: processed,
    rejectedOps: previous.rejectedOps + tick.rejectedOps,
    lostOps: previous.lostOps + tick.lostOps,
    queueGrowthOps: previous.queueGrowthOps + tick.queueGrowthOps,
    serviceBudgetOps: budget,
    utilization: budget > 0 ? Math.min(1, processed / budget) : 0,
    offeredRatio: budget > 0 ? finite(offered / budget) : null,
    reasonCounts: reasons,
    ...(tick.cacheHits === undefined ? {} : { cacheHits: (previous.cacheHits ?? 0) + tick.cacheHits }),
  }
}

function diagnose(stage: Stage, metrics: NodeMetrics, thresholds: RunInput['settings']['healthThresholds']) {
  const reasons: string[] = []
  const excess = tolerance(metrics.offeredOps)
  if (stage.factor === 0) reasons.push('outage')
  if (metrics.reasonCounts.capacityRejected > excess) reasons.push('capacityRejected')
  if (metrics.offeredOps - metrics.serviceBudgetOps > excess) reasons.push('offeredExceedsCapacity')
  if (metrics.queueGrowthOps > excess) reasons.push('queueGrowing')
  if (metrics.stageStatus === 'zeroCapacity' && metrics.offeredOps > excess) reasons.push('noCapacity')
  const overloaded = reasons.length > 0
  const saturated = metrics.serviceBudgetOps > 0 && metrics.utilization >= thresholds.saturationUtilization
  if (saturated) reasons.push('nearCapacity')
  if (metrics.reasonCounts.noHealthyRoute > 0 || metrics.reasonCounts.noCacheWriteRoute > 0) reasons.push('dependencyFailed')
  if (metrics.stageStatus === 'degraded') reasons.push('degraded')
  if (metrics.serviceBudgetOps > 0 && metrics.utilization >= thresholds.warningUtilization) reasons.push('highUtilization')
  if (stage.node.service.queueLimitOps > 0 && metrics.backlogOps / stage.node.service.queueLimitOps >= thresholds.warningOccupancy) {
    reasons.push('highQueueOccupancy')
  }
  const serviceDelay = stage.node.service.serviceDelayMs ?? (stage.rate > 0 ? 1000 / stage.rate : 0)
  if (thresholds.latencyBudgetMs !== undefined && metrics.queueTailMs !== null &&
    metrics.queueTailMs + serviceDelay > thresholds.latencyBudgetMs) reasons.push('latencyBudget')
  const state: Diagnosis = stage.factor === 0 ? 'offline' : overloaded ? 'overloaded' :
    saturated ? 'saturated' : reasons.length ? 'warning' : 'healthy'
  return { state, reasons }
}

function modeledLatency(succeeded: number, histogram: ReadonlyMap<number, number>, countWork: (work: number) => void): SystemMetrics['latency'] {
  if (succeeded === 0) return { status: 'noSuccesses', covered: 0, meanMs: null, p95Ms: null }
  countWork(histogram.size)
  const delays = [...histogram].sort(([left], [right]) => left - right)
  let cumulativeMass = 0
  let meanMs = 0
  let p95Ms = delays.at(-1)![0]
  let found = false
  for (const [delay, mass] of delays) {
    cumulativeMass += mass
    meanMs += (mass / succeeded) * delay
    if (!found && cumulativeMass >= 0.95 * succeeded) {
      p95Ms = delay
      found = true
    }
  }
  return { status: 'modeled', covered: succeeded, meanMs: finite(meanMs), p95Ms }
}

function systemSnapshot(totals: Totals, pending: number, endMs: number, histogram: ReadonlyMap<number, number>, countWork: (work: number) => void): SystemMetrics {
  checkBalance(totals.offered, totals.succeeded + totals.failed + pending)
  return {
    ...totals, pendingAtEnd: pending, acknowledged: 0, asyncCompleted: 0, asyncLost: 0, asyncPendingAtEnd: 0,
    successfulPerSecond: finite(totals.succeeded / (endMs / 1000)),
    latency: modeledLatency(totals.succeeded, histogram, countWork),
  }
}

const risks: Record<Diagnosis, number> = { offline: 4, overloaded: 3, saturated: 2, warning: 1, healthy: 0 }
type Risk = { nodeId: string; state: Diagnosis; reasons: string[]; signals: NodeMetrics }

function compareRisk(a: Risk, b: Risk) {
  return risks[b.state] - risks[a.state] ||
    (b.signals.rejectedOps + b.signals.lostOps) - (a.signals.rejectedOps + a.signals.lostOps) ||
    Math.max(0, b.signals.queueGrowthOps) - Math.max(0, a.signals.queueGrowthOps) ||
    b.signals.utilization - a.signals.utilization || ascending(a.nodeId, b.nodeId)
}

export function simulate(input: RunInput, onProgress?: (completedSamples: number) => void): RunResult {
  const run = inputSchema.parse(input)
  if (run.failures.some(failure => failure.slotId !== undefined)) throw new Error('Replica-slot faults are unavailable in this engine.')
  if (run.settings.measurementWindows.length) throw new Error('Custom measurement windows are unavailable in this engine.')
  if (run.pricing.rates.length || run.pricing.meters.length) throw new Error('Metered cost estimation is unavailable in this engine.')
  if (run.traffic.profile.segments.length + run.traffic.classes.length + run.failures.length > 1024) {
    throw new Error('The simulation supports up to 1,024 traffic segments, classes and faults combined.')
  }
  const stages = topology(run.graph)
  for (const { node, outgoing } of stages) {
    if (node.kind === 'loadBalancer' && node.routing === 'weighted' &&
      outgoing.some(edge => edge.role !== 'balance' || edge.weight === undefined)) {
      throw new Error('Weighted load balancers require a positive weight on every route.')
    }
  }
  const byId = new Map(stages.map(stage => [stage.node.id, stage]))
  const classes = [...run.traffic.classes].filter(item => item.fraction > 0).sort((a, b) => ascending(a.id, b.id))
  const failures = new Map(stages.map(stage => [stage.node.id, run.failures.filter(item => item.nodeId === stage.node.id)]))
  const ticks = Math.ceil(run.durationMs / run.stepMs)
  const ticksPerSample = Math.ceil(ticks / run.settings.maxSamples)
  const totals: Totals = { offered: 0, succeeded: 0, failed: 0 }
  const histogram = new Map<number, number>()
  const windowHistogram = new Map<number, number>()
  let interval: Totals = { offered: 0, succeeded: 0, failed: 0 }
  const samples: RunResult['samples'][number][] = []
  const events: RunResult['events'][number][] = []
  const bottlenecks: RunResult['bottlenecks'][number][] = []
  const sums = new Map(stages.map(stage => [stage.node.id, emptyMetrics(stage.node.id)]))
  let windowMetrics = new Map<string, NodeMetrics>()
  let windowRisks = new Map<string, Risk>()
  let sampleStart = 0
  let parcelWork = 0

  function countWork(work: number) {
    parcelWork += work
    if (parcelWork > maxParcelWork) throw new Error('The simulation reached its parcel work limit. Shorten the run or simplify the graph.')
  }
  function noteEvent(event: RunResult['events'][number]) {
    if (events.length >= 10000) throw new Error('The simulation reached its health event limit.')
    events.push(event)
  }
  function succeed(parcel: Parcel) {
    totals.succeeded += parcel.mass
    interval.succeeded += parcel.mass
    windowHistogram.set(parcel.delayMs, (windowHistogram.get(parcel.delayMs) ?? 0) + parcel.mass)
    histogram.set(parcel.delayMs, (histogram.get(parcel.delayMs) ?? 0) + parcel.mass)
  }
  function fail(mass: number) {
    totals.failed += mass
    interval.failed += mass
  }

  for (let tick = 0; tick < ticks; tick++) {
    const startMs = tick * run.stepMs
    const endMs = Math.min(startMs + run.stepMs, run.durationMs)
    const seconds = (endMs - startMs) / 1000
    for (const stage of stages) {
      const previous = stage.factor
      stage.factor = failures.get(stage.node.id)!.reduce((factor, event) =>
        event.startMs <= startMs && startMs < event.startMs + event.durationMs ? Math.min(factor, event.factor) : factor, 1)
      const nominal = stage.node.service.capacityOpsPerSecond
      stage.rate = nominal * stage.factor
      if (stage.node.kind === 'database' && stage.node.connections) {
        stage.rate = Math.min(stage.rate, stage.node.connections.maxConnections / stage.node.connections.holdSeconds)
      }
      if (previous !== stage.factor) noteEvent({
        atMs: startMs, nodeId: stage.node.id,
        kind: stage.factor === 0 ? 'outage' : stage.factor > previous ? 'recovery' : 'degradation',
        reason: 'capacityFactor ' + stage.factor,
      })
    }

    const deliveries = new Map<string, Parcel[]>()
    let liveParcels = stages.reduce((count, stage) => count + stage.queue.length, 0)
    function trackParcels(change: number) {
      liveParcels += change
      if (liveParcels > 16384) throw new Error('The simulation reached its live parcel limit.')
    }
    function send(edge: Edge, parcel: Parcel) {
      trackParcels(1)
      countWork(1)
      const moved = { ...parcel, arrivedMs: startMs, delayMs: finite(parcel.delayMs + edge.networkDelayMs) }
      const bucket = deliveries.get(edge.id)
      if (bucket) bucket.push(moved)
      else deliveries.set(edge.id, [moved])
    }
    const offered = offeredAt(run.traffic.profile, startMs, endMs)
    totals.offered += offered
    interval.offered += offered
    const ingress: Parcel[] = []
    let allocated = 0
    for (const [index, trafficClass] of classes.entries()) {
      if (offered === 0) break
      const mass = index === classes.length - 1 ? offered - allocated : offered * trafficClass.fraction
      if (mass <= 0 || allocated + mass === allocated) throw new Error('The simulation cannot represent a positive traffic class.')
      allocated += mass
      ingress.push({ mass, operation: trafficClass.operation, arrivedMs: startMs, delayMs: 0 })
    }
    trackParcels(ingress.length)

    for (const stage of stages) {
      const { node, outgoing } = stage
      countWork(1)
      const reasonCounts: ReasonCounts = {}
      const arrivals = node.id === run.graph.ingressNodeId ? ingress :
        stage.incoming.flatMap(edge => deliveries.get(edge.id) ?? [])
      for (const edge of stage.incoming) deliveries.delete(edge.id)
      trackParcels(-arrivals.length - stage.queue.length)
      countWork(arrivals.length + stage.queue.length)
      const lookup: Parcel[] = []
      let bypassed = 0
      let unrouted = 0
      for (const parcel of arrivals) {
        if (node.kind === 'cache' && parcel.operation === 'write') {
          const edge = outgoing.find(item => item.role === 'cacheWrite') ?? outgoing.find(item => item.role === 'cacheBypass')
          if (edge) {
            send(edge, parcel)
            bypassed += parcel.mass
          } else {
            unrouted += parcel.mass
          }
        } else {
          lookup.push(parcel)
        }
      }

      const incoming = massOf(lookup)
      const before = massOf(stage.queue)
      const offline = stage.factor === 0
      const lost = offline && node.service.outageQueuePolicy === 'drop' ? before : 0
      if (lost > 0) {
        stage.queue = []
        reasonCounts.outageQueueLoss = lost
      }
      const backlog = before - lost
      const closed = offline && node.service.outageQueuePolicy !== 'retainAndAdmit'
      const budget = stage.rate * seconds
      const service = fifo([...stage.queue, ...(closed ? [] : lookup)], budget)
      const retained = fifo(service.rest, node.service.queueLimitOps)
      stage.queue = retained.prefix
      trackParcels(stage.queue.length)
      const processed = massOf(service.prefix)
      const rejected = closed ? incoming : massOf(retained.rest)
      if (rejected > 0) reasonCounts[closed ? 'offline' : 'capacityRejected'] = rejected
      if (unrouted > 0) reasonCounts.noCacheWriteRoute = unrouted
      fail(lost + rejected + unrouted)
      const stored = massOf(stage.queue)
      checkBalance(before + incoming, processed + stored + rejected + lost)
      const rates = node.kind === 'loadBalancer' ? outgoing.flatMap(edge => {
        const target = byId.get(edge.targetId)!
        if (target.rate <= 0 || edge.role !== 'balance') return []
        const weight = node.routing === 'capacityAware' ? target.rate : node.routing === 'weighted' ? edge.weight! : 1
        return [{ edge, weight }]
      }) : []
      const totalWeight = finite(rates.reduce((sum, route) => sum + route.weight, 0))

      let cacheHits = 0
      for (const parcel of service.prefix) {
        const nominal = node.service.capacityOpsPerSecond
        const delay = node.service.serviceDelayMs ?? 1000 / nominal
        const completed = { ...parcel, delayMs: finite(parcel.delayMs + startMs - parcel.arrivedMs + delay) }
        if (node.kind === 'api' || node.kind === 'database') {
          if (node.responseTerminal) succeed(completed)
          else send(outgoing[0], completed)
        } else if (node.kind === 'cache') {
          const hit = completed.mass * node.hitRatio
          cacheHits += hit
          const miss = completed.mass - hit
          if ((node.hitRatio > 0 && hit <= 0) || (node.hitRatio < 1 && miss <= 0)) {
            throw new Error('The simulation cannot represent a positive cache split.')
          }
          if (hit > 0) succeed({ ...completed, mass: hit })
          if (miss > 0) send(outgoing.find(edge => edge.role === 'cacheMiss')!, { ...completed, mass: miss })
        } else if (rates.length === 0) {
          fail(completed.mass)
          reasonCounts.noHealthyRoute = (reasonCounts.noHealthyRoute ?? 0) + completed.mass
        } else {
          let split = 0
          for (const [index, { edge, weight }] of rates.entries()) {
            const mass = index === rates.length - 1 ? completed.mass - split : completed.mass * (weight / totalWeight)
            if (mass <= 0 || split + mass === split) throw new Error('The simulation cannot represent a positive route split.')
            send(edge, { ...completed, mass })
            split += mass
          }
        }
      }

      const signals: NodeMetrics = {
        nodeId: node.id, offeredOps: incoming + bypassed + unrouted,
        admittedOps: Math.max(0, incoming - rejected) + bypassed, processedOps: processed,
        rejectedOps: rejected + unrouted, lostOps: lost, backlogOps: stored, queueGrowthOps: stored - backlog,
        serviceBudgetOps: budget, utilization: budget > 0 ? Math.min(1, processed / budget) : 0,
        offeredRatio: budget > 0 ? finite(incoming / budget) : null,
        queueTailMs: stage.rate > 0 ? finite(stored / stage.rate * 1000) : null,
        stageStatus: offline ? 'outage' : stage.rate === 0 ? 'zeroCapacity' : stage.factor < 1 ? 'degraded' : 'available',
        reasonCounts,
        ...(node.kind === 'cache' ? { cacheHits } : {}),
      }
      const diagnostic = diagnose(stage, signals, run.settings.healthThresholds)
      const signature = [diagnostic.state, ...diagnostic.reasons].join(' ')
      if (signature !== stage.diagnosis) {
        noteEvent({ atMs: endMs, nodeId: node.id, kind: 'health', reason: signature })
        stage.diagnosis = signature
      }
      sums.set(node.id, mergeMetrics(sums.get(node.id)!, signals))
      windowMetrics.set(node.id, mergeMetrics(windowMetrics.get(node.id) ?? emptyMetrics(node.id), signals))
      if (diagnostic.state !== 'healthy') {
        const risk = { nodeId: node.id, ...diagnostic, signals }
        const previous = windowRisks.get(node.id)
        if (!previous || compareRisk(risk, previous) < 0) windowRisks.set(node.id, risk)
      }
    }

    const pending = stages.reduce((sum, stage) => sum + massOf(stage.queue), 0)
    checkBalance(totals.offered, totals.succeeded + totals.failed + pending)
    if ((tick + 1) % ticksPerSample === 0 || tick + 1 === ticks) {
      const window: TimeWindow = { startMs: sampleStart, endMs }
      // System counts and latency are cumulative through endMs. Node work is per chart window.
      samples.push({
        window,
        system: systemSnapshot(totals, pending, endMs, histogram, countWork),
        interval: { ...interval, latency: modeledLatency(interval.succeeded, windowHistogram, countWork) },
        nodes: [...windowMetrics.values()].sort((a, b) => ascending(a.nodeId, b.nodeId)),
      })
      const bottleneck = [...windowRisks.values()].sort(compareRisk)[0]
      if (bottleneck) {
        bottlenecks.push({ ...bottleneck, signals: windowMetrics.get(bottleneck.nodeId)!, window })
      }
      windowMetrics = new Map()
      windowHistogram.clear()
      interval = { offered: 0, succeeded: 0, failed: 0 }
      windowRisks = new Map()
      sampleStart = endMs
      onProgress?.(samples.length)
    }
  }
  const summary = samples.at(-1)!.system
  return resultSchema.parse({
    summary,
    nodeSummaries: [...sums.values()].sort((a, b) => ascending(a.nodeId, b.nodeId)),
    samples,
    events: events.sort((a, b) => a.atMs - b.atMs || ascending(a.nodeId, b.nodeId)),
    bottlenecks,
    cost: {
      status: 'incomplete', catalogVersion: run.pricing.catalogVersion, currency: 'USD', missingRateKeys: [],
      lines: [], horizonCents: null, projectedHourlyCents: null, projectedMonthlyCents: null, costPerSuccessUsd: null,
      costPerSuccessStatus: summary.succeeded > 0 ? 'incomplete' : 'noSuccesses',
    },
  })
}
