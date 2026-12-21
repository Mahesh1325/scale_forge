'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import type { Failure, RunResult } from '@/domain/models'
import type { NodeHealth } from './canvas-model'

export type CanvasHealth = ReadonlyMap<string, NodeHealth>
type Sample = RunResult['samples'][number]
const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const reasons: Record<string, string> = {
  outage: 'Scheduled outage', capacityRejected: 'Requests exceeded queue and service capacity',
  offeredExceedsCapacity: 'Offered load exceeded service capacity', queueGrowing: 'Queue grew',
  noCapacity: 'No service capacity', nearCapacity: 'Near service capacity',
  dependencyFailed: 'Routing dependency failed', degraded: 'Reduced capacity',
  highUtilization: 'High utilization', highQueueOccupancy: 'High queue occupancy', latencyBudget: 'Latency budget exceeded',
}

function plot(result: RunResult, nodeId: string, metric: string) {
  function value(row: Sample): number | null {
    const stage = row.nodes.find(item => item.nodeId === nodeId)
    const seconds = (row.window.endMs - row.window.startMs) / 1000
    switch (metric) {
      case 'offered': return row.interval ? row.interval.offered / seconds : null
      case 'throughput': return row.interval ? row.interval.succeeded / seconds : null
      case 'failed': return row.interval?.failed ?? null
      case 'pending': return row.system.pendingAtEnd
      case 'latency': return row.interval?.latency.p95Ms ?? null
      case 'utilization': return stage ? stage.utilization * 100 : null
      case 'backlog': return stage?.backlogOps ?? null
      case 'hits': return stage?.cacheHits !== undefined && stage.processedOps > 0 ? 100 * stage.cacheHits / stage.processedOps : null
      default: return null
    }
  }

  const series = result.samples.map(value)
  const max = Math.max(1, ...series.map(item => item ?? 0))
  const horizon = result.samples[result.samples.length - 1].window.endMs
  const x = (index: number) => 300 * result.samples[index].window.endMs / horizon
  const path = series.map((item, index) => {
    if (item === null) return ''
    const y = 90 - 80 * item / max
    const start = index === 0 || series[index - 1] === null
      ? 'M' + 300 * result.samples[index].window.startMs / horizon + ',' + y
      : 'V' + y
    return start + 'H' + x(index)
  }).join(' ')
  return { series, max, horizon, path, x }
}

export function SimulationTimeline({ result, scheduledFaults, onHealth }: {
  result: RunResult; scheduledFaults: readonly Failure[]; onHealth: (health: CanvasHealth | undefined) => void
}) {
  const [cursor, setCursor] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [metric, setMetric] = useState('offered')
  const [nodeId, setNodeId] = useState(result.nodeSummaries[0]?.nodeId ?? '')
  const metricId = useId()
  const nodeSelectId = useId()
  const last = result.samples.length - 1
  const sample = result.samples[cursor]
  const node = sample?.nodes.find(row => row.nodeId === nodeId)
  const diagnostics = useMemo(() => new Map(result.bottlenecks.map(entry => [entry.window.endMs, entry])), [result])
  const diagnosis = sample && diagnostics.get(sample.window.endMs)
  const faultEvents = useMemo(() => result.events.filter(event => event.kind !== 'health'), [result])
  const faultNodes = useMemo(() => new Set(scheduledFaults.map(fault => fault.nodeId)), [scheduledFaults])

  useEffect(() => () => onHealth(undefined), [onHealth])
  useEffect(() => {
    if (!sample) return
    const health = new Map<string, NodeHealth>()
    for (const stage of sample.nodes) {
      const availability = faultNodes.has(stage.nodeId) ? stage.stageStatus : undefined
      const state = diagnosis?.nodeId === stage.nodeId && diagnosis.state !== 'offline' ? diagnosis.state : undefined
      health.set(stage.nodeId, {
        availability: availability ?? (stage.stageStatus === 'available' ? undefined : stage.stageStatus),
        diagnosis: state, utilization: stage.utilization, backlog: stage.backlogOps,
      })
    }
    onHealth(health)
  }, [diagnosis, faultNodes, onHealth, sample])
  useEffect(() => {
    if (!playing || cursor >= last) return
    const timer = setTimeout(() => setCursor(cursor + 1), (sample.window.endMs - sample.window.startMs) / speed)
    return () => clearTimeout(timer)
  }, [cursor, last, playing, sample, speed])

  const { series, max, horizon, path, x } = useMemo(() => plot(result, nodeId, metric), [result, nodeId, metric])
  if (!sample) return null
  const selected = series[cursor]
  return <section id="playback" tabIndex={-1} className="simulation-timeline" aria-label="Simulation timeline">
    <div className="plot-options"><h3>Playback</h3>
    <a href="#canvas">View canvas ↑</a>
    <label htmlFor={metricId}>Metric</label>
    <select id={metricId} value={metric} onChange={event => setMetric(event.target.value)}>
      <option value="offered">Offered load (requests/s)</option>
      <option value="throughput">Successful throughput (requests/s)</option>
      <option value="failed">Failed requests per interval</option>
      <option value="pending">Pending requests</option>
      <option value="latency">Estimated p95 latency (ms)</option>
      <option value="utilization">Node utilization (%)</option>
      <option value="backlog">Node queue depth (operations)</option>
      <option value="hits">Cache hits among processed lookups (%)</option>
    </select>
    <label htmlFor={nodeSelectId}>Metrics node</label>
    <select id={nodeSelectId} value={nodeId} onChange={event => setNodeId(event.target.value)}>
      {result.nodeSummaries.map(row => <option key={row.nodeId}>{row.nodeId}</option>)}
    </select>
    <label>Speed <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
      {[0.5, 1, 2, 4].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
    </select></label>
    </div>
    <div className="plot">
    <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true" className="simulation-plot">
      {[10, 50, 90].map(y => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="currentColor" opacity=".2" />)}
      {scheduledFaults.map(fault => <rect key={fault.id} x={300 * fault.startMs / horizon} y="0"
        width={300 * fault.durationMs / horizon} height="100" fill="#ff9b89" opacity=".2" />)}
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      <line x1={x(cursor)} x2={x(cursor)} y1="0" y2="100" stroke="white" vectorEffect="non-scaling-stroke" opacity=".8" />

    </svg>
    <div className="ticks">{[0, 1, 2, 3, 4, 5, 6].map(i => <span key={i}>{format.format(i * horizon / 6000)} s</span>)}</div>
    <label><span className="sr-only">Simulation interval</span><input type="range" min={0} max={last} value={cursor}
      aria-valuetext={format.format(sample.window.endMs / 1000) + ' seconds simulated'}
      onChange={event => { setPlaying(false); setCursor(Number(event.target.value)) }} /></label>
    <p>Scale 0–{format.format(max)} · Simulated time{scheduledFaults.length > 0 && ' · Shading marks scheduled faults'}</p>
    </div>
    <div className="transport">
      <button className="editor-action" onClick={() => {
        if (cursor === last) { setCursor(0); setPlaying(true) }
        else setPlaying(!playing)
      }}>{playing && cursor < last ? 'Pause playback' : 'Play timeline'}</button>
      <button className="editor-action" onClick={() => { setPlaying(false); setCursor(0) }}>Reset timeline</button>
    <p className="sample-reading">{format.format(sample.window.startMs / 1000)}–{format.format(sample.window.endMs / 1000)} s · {selected === null
      ? metric === 'latency' && sample.interval?.latency.status === 'noSuccesses' ? 'No successful requests' : 'Unavailable'
      : format.format(selected)}</p>
    {node && <p>{node.nodeId} · {format.format(node.utilization * 100)}% utilization · {format.format(node.backlogOps)} queued operations</p>}
    </div>
    {diagnosis && <p className="diagnosis">{diagnosis.nodeId} · {diagnosis.state} · {diagnosis.reasons.map(reason => reasons[reason] ?? reason).join(', ')}</p>}
    {result.bottlenecks.length > 0 && <button className="jump" onClick={() => {
      const first = result.bottlenecks.find(risk => risk.state === 'overloaded') ?? result.bottlenecks[0]
      setPlaying(false)
      setNodeId(first.nodeId)
      setCursor(result.samples.findIndex(row => row.window.endMs === first.window.endMs))
    }}>Find bottleneck</button>}
    {faultEvents.length > 0 && <details className="fault-events">
      <summary>Fault events</summary>
      <ol>
        {faultEvents.map((event, index) => <li key={index}>
          <button className="editor-action" onClick={() => {
            const target = result.samples.findIndex(row => row.window.endMs > event.atMs)
            setPlaying(false)
            setNodeId(event.nodeId)
            setCursor(target === -1 ? last : target)
          }}>{format.format(event.atMs / 1000)} s · {event.nodeId} · {event.kind}</button>
        </li>)}
      </ol>
    </details>}
  </section>
}
