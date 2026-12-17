import assert from 'node:assert/strict'
import { test } from 'node:test'
import { starterInput } from '../domain/starter.ts'
import single from '../domain/single-api.json' with { type: 'json' }
import replicated from '../domain/replicated-api.json' with { type: 'json' }
import { simulate } from './engine.ts'

// Independent V25 targets in the approved mathematical reference.
for (const [starter, counts, rates] of [
  [single, [42000, 24000, 17700, 300], [300, 600, 0]],
  [replicated, [42000, 39300, 2700, 0], [300, 900, 600]],
]) {
  test(starter.slug + ' conserves requests through a spike, outage and recovery', () => {
    const input = starterInput(starter.graph)
    input.failures = [{ id: 'outage', nodeId: 'a', startMs: 40000, durationMs: 10000, factor: 0 }]
    const result = simulate(input)
    const { offered, succeeded, failed, pendingAtEnd } = result.summary
    assert.deepEqual([offered, succeeded, failed, pendingAtEnd], counts)
    const cumulative = ms => result.samples.find(s => s.window.endMs === ms).system.succeeded
    assert.deepEqual([[5,20],[30,40],[42,48]].map(([a,b]) =>
      (cumulative(b * 1000) - cumulative(a * 1000)) / (b-a)), rates)
    for (const {system} of result.samples) assert.equal(system.offered, system.succeeded + system.failed + system.pendingAtEnd)
    assert.deepEqual(simulate(input), result)
  })
}

test('reports window latency and actual cache hits without counting bypassed writes', () => {
  const service = { capacityOpsPerSecond: 100, queueLimitOps: 0, serviceDelayMs: 2, outageQueuePolicy: 'drop' }
  const graph = {
    ingressNodeId: 'cache',
    nodes: [
      { id: 'cache', kind: 'cache', service, hitRatio: 0.75 },
      { id: 'db', kind: 'database', service, responseTerminal: true },
    ],
    edges: [
      { id: 'miss', sourceId: 'cache', targetId: 'db', role: 'cacheMiss', networkDelayMs: 10 },
      { id: 'write', sourceId: 'cache', targetId: 'db', role: 'cacheWrite', networkDelayMs: 0 },
    ],
  }
  const input = {
    ...starterInput(graph), stepMs: 1000, durationMs: 2000,
    traffic: {
      classes: [{ id: 'r', operation: 'read', fraction: 0.8 }, { id: 'w', operation: 'write', fraction: 0.2 }],
      profile: { kind: 'segments', segments: [{ startMs: 0, endMs: 1000, startRps: 100, endRps: 100 }] },
    },
  }
  const [busy, idle] = simulate(input).samples
  assert.equal(busy.nodes[0].cacheHits, 60)
  assert.equal(busy.nodes[0].processedOps, 80)
  assert.equal(busy.interval.succeeded, 100)
  assert.equal(busy.interval.latency.p95Ms, 14)
  assert.equal(idle.interval.succeeded, 0)
  assert.equal(idle.interval.latency.status, 'noSuccesses')
  assert.equal(idle.system.latency.p95Ms, 14)
})
