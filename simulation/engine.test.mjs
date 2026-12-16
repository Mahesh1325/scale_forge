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
