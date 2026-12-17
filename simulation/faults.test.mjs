import assert from 'node:assert/strict'
import { test } from 'node:test'
import { starterInput } from '../domain/starter.ts'
import { simulate } from './engine.ts'

test('overlapping faults use the minimum factor and preserve FIFO accounting through recovery', () => {
  const graph = {
    ingressNodeId: 'api',
    nodes: [{
      id: 'api', kind: 'api', responseTerminal: true,
      service: { capacityOpsPerSecond: 100, queueLimitOps: 20, serviceDelayMs: 10, outageQueuePolicy: 'drop' },
    }],
    edges: [],
  }
  const scenario = starterInput(graph)
  const input = {
    ...scenario, stepMs: 1000, durationMs: 6000,
    traffic: {
      ...scenario.traffic,
      profile: { kind: 'segments', segments: [{ startMs: 0, endMs: 5000, startRps: 100, endRps: 100 }] },
    },
    failures: [
      { id: 'reduced', nodeId: 'api', factor: 0.5, startMs: 1000, durationMs: 3000 },
      { id: 'down', nodeId: 'api', factor: 0, startMs: 2000, durationMs: 1000 },
    ],
  }
  const result = simulate(input)
  // The outage drops the 20 queued operations from the degraded tick. The last tick drains the recovered queue.
  assert.deepEqual(result.samples.map(({ interval, nodes: [node] }) =>
    [interval.succeeded, interval.failed, node.backlogOps, node.serviceBudgetOps]), [
    [100, 0, 0, 100], [50, 30, 20, 50], [0, 120, 0, 0],
    [50, 30, 20, 50], [100, 0, 20, 100], [20, 0, 0, 100],
  ])
  assert.deepEqual(result.events.filter(event => event.kind !== 'health').map(({ atMs, kind }) => [atMs, kind]), [
    [1000, 'degradation'], [2000, 'outage'], [3000, 'recovery'], [4000, 'recovery'],
  ])
  for (const { system } of result.samples) {
    assert.equal(system.offered, system.succeeded + system.failed + system.pendingAtEnd)
  }
  assert.deepEqual(simulate(input), result)
})
