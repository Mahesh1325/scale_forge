import assert from 'node:assert/strict'

// Planning checks. The storefront oracle uses explicit FIFO entries to avoid
// relying on the aggregate implementation's parcel splitting or queue updates.
let verified = 0
function check(id, description, verify) {
  verify()
  verified += 1
  console.log(`${id} ${description}`)
}

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= 1e-10 * Math.max(1, Math.abs(expected)),
    `expected ${expected}, got ${actual}`)
}

function queue({ backlog = 0, arrivals, rate, seconds = 1, limit = 2_000, outage }) {
  const budget = rate * seconds
  const lost = outage === 'drop' ? backlog : 0
  const waiting = backlog - lost
  const closed = outage === 'drop' || outage === 'retain'
  const processed = Math.min(waiting + (closed ? 0 : arrivals), budget)
  const stored = Math.min(limit, waiting + (closed ? 0 : arrivals) - processed)
  const rejected = waiting + arrivals - processed - stored
  const utilization = budget ? processed / budget : 0
  const offeredRatio = budget ? arrivals / budget : null
  close(backlog + arrivals, lost + processed + stored + rejected)
  assert.ok([processed, rejected, stored, lost, utilization].every(value => value >= 0))
  assert.ok(processed <= budget && stored <= limit && utilization <= 1)
  return { processed, stored, rejected, lost, utilization, offeredRatio }
}

function markov(arrival, service, slots = 1) {
  const capacity = service * slots
  if (capacity === 0) return { status: 'unavailable', meanMs: null }
  if (arrival >= capacity) {
    return { status: arrival === capacity ? 'saturated' : 'overloaded', meanMs: null }
  }
  // Direct normalization of birth-death weights, independent of the Erlang B
  // recurrence proposed for the engine. Small slot counts suffice here.
  let weight = 1
  let normalizer = 0
  const offered = arrival / service
  const rho = arrival / capacity
  for (let i = 0; i < slots; i += 1) {
    normalizer += weight
    weight *= offered / (i + 1)
  }
  const tail = weight / (1 - rho)
  const waitProbability = tail / (normalizer + tail)
  const waitSeconds = waitProbability / (capacity - arrival)
  const serviceSeconds = 1 / service
  return {
    status: arrival ? 'stable' : 'idle', rho, waitProbability,
    meanMs: 1_000 * (waitSeconds + serviceSeconds), waitMs: 1_000 * waitSeconds,
    serviceMs: 1_000 * serviceSeconds, system: arrival * (waitSeconds + serviceSeconds),
    length: arrival * waitSeconds,
  }
}

function expectedQueue(input, output) {
  const result = queue(input)
  assert.deepEqual([result.processed, result.stored, result.rejected, result.lost], output)
  return result
}

function runStorefront({ apiRate = 600, replica = false, seed = 0 } = {}) {
  const queued = { A: [], B: [] }
  const ticks = []
  for (let tick = 0; tick < 600; tick += 1) {
    const offline = tick >= 400 && tick < 500
    const offered = tick < 200 ? 30 : 90
    let failed = 0
    const delays = []
    if (tick === 400) failed += queued.A.splice(0).length
    const routes = offline ? (replica ? ['B'] : []) : (replica ? ['A', 'B'] : ['A'])
    if (!routes.length) failed += offered
    for (const node of routes) {
      for (let request = 0; request < offered / routes.length; request += 1) queued[node].push(tick)
      for (const started of queued[node].splice(0, apiRate / 10)) {
        delays.push(32 + (tick - started) * 100)
      }
      failed += queued[node].splice(300).length
    }
    // The fixture's balancer and database each have 120 operations/tick.
    assert.ok(offered <= 120 && delays.length <= 120)
    const pending = queued.A.length + queued.B.length
    assert.equal((ticks.at(-1)?.pending ?? 0) + offered, delays.length + failed + pending)
    ticks.push({ tick, offered, failures: failed, successes: delays.length, pending, delays })
  }
  return { seed, ticks }
}

function window(run, start, end) {
  const ticks = run.ticks.slice(start * 10, end * 10)
  const offered = ticks.reduce((sum, tick) => sum + tick.offered, 0)
  const failures = ticks.reduce((sum, tick) => sum + tick.failures, 0)
  const delays = ticks.flatMap(tick => tick.delays).sort((a, b) => a - b)
  return {
    offered, failures, successes: delays.length, perSecond: delays.length / (end - start),
    p95Ms: delays[Math.ceil(delays.length * 0.95) - 1] ?? null, pending: ticks.at(-1).pending,
  }
}

check('V01', 'zero traffic', () => {
  const result = expectedQueue({ arrivals: 0, rate: 1_000 }, [0, 0, 0, 0])
  assert.equal(result.utilization, 0)
  const idle = markov(0, 1_000)
  assert.deepEqual([idle.status, idle.meanMs, idle.waitMs, idle.length], ['idle', 1, 0, 0])
})

check('V02', 'stable M/M/1 and throughput (A)', () => {
  const result = expectedQueue({ arrivals: 800, rate: 1_000 }, [800, 0, 0, 0])
  assert.equal(result.utilization, 0.8)
  const m = markov(800, 1_000)
  for (const [field, expected] of Object.entries({
    rho: 0.8, serviceMs: 1, meanMs: 5, waitMs: 4, system: 4, length: 3.2,
  })) close(m[field], expected)
})

check('V03', 'near saturation', () => {
  assert.equal(expectedQueue({ arrivals: 990, rate: 1_000 }, [990, 0, 0, 0]).utilization, 0.99)
  close(markov(990, 1_000).meanMs, 100)
})

check('V04', 'exact saturation', () => {
  assert.equal(expectedQueue({ arrivals: 1_000, rate: 1_000 }, [1_000, 0, 0, 0]).utilization, 1)
  assert.deepEqual(markov(1_000, 1_000), { status: 'saturated', meanMs: null })
})

check('V05', 'offered work above capacity', () => {
  const result = expectedQueue({ arrivals: 1_500, rate: 1_000 }, [1_000, 500, 0, 0])
  assert.deepEqual([result.offeredRatio, result.utilization], [1.5, 1])
  assert.deepEqual(markov(1_500, 1_000), { status: 'overloaded', meanMs: null })
})

check('V06', 'four ticks accumulate a queue (B)', () => {
  let backlog = 0
  for (const stored of [500, 1_000, 1_500, 2_000]) {
    backlog = expectedQueue({ backlog, arrivals: 1_500, rate: 1_000 }, [1_000, stored, 0, 0]).stored
  }
})

check('V07', 'tick five overflows (B)', () => {
  expectedQueue({ backlog: 2_000, arrivals: 1_500, rate: 1_000 }, [1_000, 2_000, 500, 0])
})

check('V08', 'four ticks drain a queue (C)', () => {
  let backlog = 2_000
  for (const stored of [1_500, 1_000, 500, 0]) {
    backlog = expectedQueue({ backlog, arrivals: 500, rate: 1_000 }, [1_000, stored, 0, 0]).stored
  }
})

check('V09', 'zero service capacity', () => {
  const result = expectedQueue({ arrivals: 9, rate: 0, limit: 4 }, [0, 4, 5, 0])
  assert.equal(result.offeredRatio, null)
  assert.deepEqual(markov(9, 0), { status: 'unavailable', meanMs: null })
})

check('V10', 'zero queue capacity', () => {
  expectedQueue({ arrivals: 12, rate: 10, limit: 0 }, [10, 0, 2, 0])
})

check('V11', 'independent replicas and common-pool Erlang C', () => {
  const replicas = [500, 500].map(arrivals => queue({ arrivals, rate: 1_000 }))
  assert.equal(replicas.reduce((sum, replica) => sum + replica.processed, 0), 1_000)
  close(markov(500, 1_000).meanMs, 2)
  const pool = markov(1_000, 1_000, 2)
  close(pool.waitProbability, 1 / 3)
  close(pool.meanMs, 4 / 3)
})

check('V12', 'one failed replica and shared downstream cap', () => {
  const healthy = expectedQueue({ arrivals: 900, rate: 600 }, [600, 300, 0, 0])
  expectedQueue({ arrivals: healthy.processed, rate: 500, limit: 0 }, [500, 0, 100, 0])
})

check('V13', 'cache at 0%, 50%, 80% and 100% (D)', () => {
  for (const [ratio, hits, misses] of [[0, 0, 1_000], [0.5, 500, 500], [0.8, 800, 200], [1, 1_000, 0]]) {
    assert.deepEqual([1_000 * ratio, 1_000 - 1_000 * ratio], [hits, misses])
    assert.equal(hits + misses, 1_000)
  }
})

check('V14', 'token-bucket burst and fractional refill', () => {
  let tokens = 4
  const amounts = []
  for (const arrivals of [6, 1, 3]) {
    const available = Math.min(4, tokens + 1.5)
    const accepted = Math.min(arrivals, available)
    tokens = available - accepted
    amounts.push([accepted, arrivals - accepted, tokens])
  }
  assert.deepEqual(amounts, [[4, 2, 0], [1, 0, 0.5], [2, 1, 0]])
})

check('V15', 'worker slower than message arrivals', () => {
  let storage = 0
  let completed = 0
  let acknowledged = 0
  const counts = []
  for (let tick = 0; tick < 3; tick += 1) {
    const dispatch = Math.min(storage, 4, 3)
    const enqueued = Math.min(5, 5, 7 - storage + dispatch)
    storage += enqueued - dispatch
    completed += dispatch
    acknowledged += enqueued
    counts.push([dispatch, enqueued, 5 - enqueued, storage])
  }
  assert.deepEqual(counts, [[0, 5, 0, 5], [3, 5, 0, 7], [3, 3, 2, 7]])
  assert.equal(acknowledged, completed + storage)
})

check('V16', 'drop, retain, retain-and-admit and recovery', () => {
  expectedQueue({ backlog: 7, arrivals: 5, rate: 0, outage: 'drop' }, [0, 0, 5, 7])
  const retained = expectedQueue({ backlog: 7, arrivals: 5, rate: 0, outage: 'retain' }, [0, 7, 5, 0])
  expectedQueue({ backlog: 7, arrivals: 5, rate: 0, limit: 10, outage: 'retainAndAdmit' }, [0, 10, 2, 0])
  expectedQueue({ backlog: retained.stored, arrivals: 2, rate: 9 }, [9, 0, 0, 0])
})

check('V17', 'invalid numeric inputs', () => {
  const valid = (n, max) => Number.isFinite(n) && n >= 0 && n <= max
  for (const rate of [-1, Infinity, -Infinity, NaN]) assert.equal(valid(rate, 1e6), false)
  assert.equal(valid(1.01, 1), false)
  assert.equal(valid(0, 1), true)
})

check('V18', 'weighted conservation', () => {
  const mass = 11
  const first = mass / 6
  const second = mass * 2 / 6
  const third = mass - (first + second)
  close(third, 5.5)
  assert.equal(first + second + third, mass)
})

check('V19', 'fan-out, failed slices and joins', () => {
  // Enumerate tiny integer slices as an oracle for the interval-intersection rule.
  const parent = [0, 1, 2, 3, 4, 5]
  const branchA = ['ok', 'ok', 'ok', 'ok', 'ok', 'failed']
  const branchB = ['failed', 'ok', 'ok', 'ok', 'pending', 'ok']
  const ok = parent.filter(id => branchA[id] === 'ok' && branchB[id] === 'ok')
  const bad = parent.filter(id => [branchA[id], branchB[id]].includes('failed'))
  assert.deepEqual(ok, [1, 2, 3])
  assert.deepEqual(bad, [0, 5])
  assert.equal(2 * parent.length, 12)
  assert.equal(parent.length - ok.length - bad.length, 1)
})

check('V20', 'cost and no-success status (E)', () => {
  const line = 3n * 10n * 730n
  assert.equal(line, 21_900n)
  assert.equal(3n * 10n, 30n)
  const successful = 0
  const perSuccess = successful > 0 ? Number(line) / successful : null
  assert.equal(perSuccess, null)
})

check('V21', 'three identical input/seed reference runs', () => {
  const snapshots = Array.from({ length: 3 }, () => JSON.stringify(runStorefront({ seed: 123 })))
  assert.equal(snapshots[0], snapshots[1])
  assert.equal(snapshots[1], snapshots[2])
  assert.deepEqual(runStorefront({ seed: 456 }).ticks, runStorefront({ seed: 123 }).ticks)
})

check('V22', 'timestep-dependent handling of an integrated burst', () => {
  expectedQueue({ arrivals: 400 * 0.25, rate: 100, seconds: 1, limit: 0 }, [100, 0, 0, 0])
  expectedQueue({ arrivals: 400 * 0.25, rate: 100, seconds: 0.25, limit: 0 }, [25, 0, 75, 0])
  for (let tick = 0; tick < 3; tick += 1) {
    expectedQueue({ arrivals: 0, rate: 100, seconds: 0.25, limit: 0 }, [0, 0, 0, 0])
  }
  expectedQueue({ arrivals: 3.75, rate: 75, seconds: 0.05, limit: 0 }, [3.75, 0, 0, 0])
})

check('V23', 'constant, ramp, spike, periodic, burst and custom integrals', () => {
  close(75 / 10, 7.5)
  const rampPrimitive = t => 100 * t + 25 * t * t
  assert.deepEqual([rampPrimitive(1), rampPrimitive(2) - rampPrimitive(1)], [125, 175])
  close(100 + (300 - 100) * 0.5, 200)
  const cycle = 100 / 4 + 20 * 3 / 4
  assert.deepEqual([cycle, cycle + 100 / 4], [40, 65])
  close(2 * 400 * 0.05, 40)
  close(80 / 2 + 80 / 2, 80)
})

check('V24', 'modeled weighted percentile and null serialization', () => {
  const observations = [[32, 19.25], [132, 0.75]]
  const total = observations.reduce((sum, [, mass]) => sum + mass, 0)
  let massSeen = 0
  const [p95Ms] = observations.find(([, mass]) => (massSeen += mass) >= 0.95 * total)
  assert.equal(p95Ms, 32)
  close(observations.reduce((sum, [ms, mass]) => sum + ms * mass, 0) / total, 35.75)
  const metrics = { p95Ms, unavailable: markov(1, 0).meanMs, offered: queue({ arrivals: 1, rate: 0 }).offeredRatio }
  assert.ok(Object.values(metrics).every(value => value === null || Number.isFinite(value)))
  assert.deepEqual(JSON.parse(JSON.stringify(metrics)), { p95Ms: 32, unavailable: null, offered: null })
})

check('V25', 'storefront windows, rate perturbation and horizon balances', () => {
  const original = runStorefront()
  const replicated = runStorefront({ replica: true })
  const higherCapacity = runStorefront({ apiRate: 750 })
  const windows = [[5, 20], [30, 40], [42, 48]]
  for (const [run, rates] of [[original, [300, 600, 0]], [replicated, [300, 900, 600]], [higherCapacity, [300, 750, 0]]]) {
    assert.deepEqual(windows.map(([start, end]) => window(run, start, end).perSecond), rates)
  }
  assert.equal(window(original, 5, 20).p95Ms, 32)
  assert.equal(window(original, 30, 40).p95Ms, 532)
  assert.equal(window(original, 42, 48).p95Ms, null)
  assert.equal(window(replicated, 5, 20).p95Ms, 32)
  assert.equal(window(replicated, 30, 40).p95Ms, 32)
  assert.equal(window(replicated, 42, 48).p95Ms, 532)
  assert.equal(original.ticks[399].pending, 300)
  assert.equal(original.ticks[400].failures, 390)
  for (const [run, counts] of [[original, [42_000, 24_000, 17_700, 300]], [replicated, [42_000, 39_300, 2_700, 0]]]) {
    const { offered, successes, failures, pending } = window(run, 0, 60)
    assert.deepEqual([offered, successes, failures, pending], counts)
    assert.equal(offered, successes + failures + pending)
  }
})

check('V26', 'storefront monthly costs and changed catalog rate', () => {
  for (const [api, base, revised, delta] of [[2_000n, 6_000n, 8_000n, 2_000n], [2_500n, 6_500n, 9_000n, 2_500n]]) {
    assert.equal(1_000n + 3_000n + api, base)
    assert.equal(1_000n + 3_000n + 2n * api, revised)
    assert.equal(revised - base, delta)
  }
})

check('V27', 'fractional queue and capacity invariants across 125 input tuples', () => {
  for (const limit of [0, 0.25, 1, 5, 10]) {
    for (const arrivals of [0, 0.01, 0.5, 2, 10]) {
      for (const rate of [0, 0.5, 1, 5, 10]) queue({ backlog: limit / 2, arrivals, rate, seconds: 0.1, limit })
    }
  }
})

console.log(`Verified ${verified} named numerical vectors`)
