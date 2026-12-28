import assert from 'node:assert/strict'
import { test } from 'node:test'
import { offeredInWindow } from './traffic.ts'

test('integrates a workload before the run using the same windows as the engine', () => {
  const initial = { startMs: 0, endMs: 20000, startRps: 300, endRps: 300 }
  const spike = { startMs: 20000, endMs: 60000, startRps: 900, endRps: 900 }
  const workload = { kind: 'segments', segments: [initial, spike] }
  assert.equal(offeredInWindow(workload, 0, 60000), 42000)
  assert.equal(offeredInWindow({ ...workload, segments: [initial, { ...spike, startRps: 750, endRps: 750 }] }, 0, 60000), 36000)
  assert.equal(offeredInWindow({ kind: 'segments', segments: [] }, 0, 60000), 0)
})

test('integrates ramps, gaps and partial repeats without rounding arrivals', () => {
  const segments = [{ startMs: 1000, endMs: 3000, startRps: 100, endRps: 300 }]
  assert.equal(offeredInWindow({ kind: 'segments', segments }, 1500, 2500), 200)
  assert.equal(offeredInWindow({ kind: 'periodic', periodMs: 4000, segments }, 2500, 9500), 600)
})
