import assert from 'node:assert/strict'
import { test } from 'node:test'
import starter from '../../domain/single-api.json' with { type: 'json' }
import { starterInput } from '../../domain/starter.ts'
import { prepareRunInput, submitRunInput } from './run-input.ts'

test('hands a frozen, independently replayable copy of the graph and scenario to the controller', () => {
  const graph = structuredClone(starter.graph)
  const scenario = starterInput(graph)
  scenario.seed = 42
  scenario.failures = [{ id: 'fault', nodeId: 'a', startMs: 100, durationMs: 200, factor: 0 }]
  const expected = structuredClone({ ...scenario, graph })

  const snapshot = submitRunInput(graph, { ...scenario, zoom: 2 }, {
    start(input) { return input },
  })
  assert.deepEqual(snapshot, expected)
  assert.deepEqual(structuredClone(snapshot), expected)
  assert.deepEqual(prepareRunInput(graph, scenario), snapshot)
  assert.throws(() => { snapshot.graph.nodes[1].service.capacityOpsPerSecond = 0 }, TypeError)
  assert.throws(() => { snapshot.failures.push(scenario.failures[0]) }, TypeError)
  graph.nodes[1].service.capacityOpsPerSecond = 350
  scenario.traffic.profile.segments[0].startRps = 25
  assert.deepEqual(snapshot, expected)
})

test('keeps invalid graphs and scenario settings out of the controller', () => {
  const graph = structuredClone(starter.graph)
  const scenario = starterInput(graph)
  const controller = { start() { assert.fail('Invalid inputs must never reach the controller') } }
  assert.throws(() => submitRunInput({ ...graph, ingressNodeId: 'missing' }, scenario, controller))
  assert.throws(() => submitRunInput(graph, { ...scenario, seed: -1 }, controller))
})
