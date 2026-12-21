import assert from 'node:assert/strict'
import { test } from 'node:test'
import starter from '../domain/single-api.json' with { type: 'json' }
import { starterInput } from '../domain/starter.ts'
import { loadLocalDesign, saveLocalDesign } from './local-design.ts'

function fixture() {
  return {
    input: {
      ...starterInput(structuredClone(starter.graph)),
      seed: 123,
      failures: [{ id: 'fault-1', nodeId: 'a', startMs: 200, durationMs: 400, factor: 0.5 }],
    },
    positions: { lb: { x: 21, y: -53 }, a: { x: 82, y: 22 }, db: { x: 14, y: 100 } },
  }
}

test('reopens a saved graph, layout, workload, faults and seed with independent objects', () => {
  let raw = null
  const storage = { getItem: () => raw, setItem: (_, value) => { raw = value } }
  assert.equal(loadLocalDesign(storage), null)

  const design = fixture()
  const expected = structuredClone(design)
  saveLocalDesign(storage, design)
  design.positions.a.x = 199
  design.input.graph.nodes[1].service.capacityOpsPerSecond = 7
  assert.deepEqual(loadLocalDesign(storage), expected)
})

test('rejects an invalid save before touching the storage record', () => {
  const storage = { setItem: () => assert.fail('Invalid designs must never be written') }
  const design = fixture()
  delete design.positions.a
  assert.throws(() => saveLocalDesign(storage, design), /Cannot save/)
  design.positions.a = { x: Infinity, y: 0 }
  assert.throws(() => saveLocalDesign(storage, design), /Cannot save/)
  design.positions.a.x = 42
  design.input.graph.edges = []
  assert.throws(() => saveLocalDesign(storage, design), /Cannot save/)
})

test('reports malformed, unsupported and inaccessible records', () => {
  const denied = () => { throw new Error('Storage denied') }
  assert.throws(() => loadLocalDesign({ getItem: () => 'invalid json' }), /invalid JSON/)
  assert.throws(() => loadLocalDesign({ getItem: () => '{"version":2}' }), /unsupported/)
  assert.throws(() => loadLocalDesign({ getItem: denied }), /storage is unavailable/)
  assert.throws(() => saveLocalDesign({ setItem: denied }, fixture()), /storage may be unavailable or full/)
})
