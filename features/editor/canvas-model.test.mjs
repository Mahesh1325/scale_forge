import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { templateSchema } from '../../domain/decode.ts'
import starter from '../../domain/single-api.json' with { type: 'json' }
import replicated from '../../domain/replicated-api.json' with { type: 'json' }
import { initialLayout, toCanvas } from './canvas-model.ts'

const graph = templateSchema.parse(starter).graph

test('both offline starters match their shipped database seeds', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/202612090001_design_history.sql', import.meta.url), 'utf8')
  for (const starter of [graph, templateSchema.parse(replicated).graph]) {
    const slug = starter.nodes.length === 3 ? 'single-api' : 'replicated-api'
    const match = sql.match(new RegExp("\\('" + slug + "', '([^']+)'\\)"))
    assert.ok(match, 'Expected the ' + slug + ' seed in the baseline migration')
    assert.deepEqual(starter, JSON.parse(match[1]))
  }
})

test('replicas share a row without overlapping, between ingress and database', () => {
  const layout = initialLayout(templateSchema.parse(replicated).graph)
  assert.equal(layout.a.y, layout.b.y)
  assert.notEqual(layout.a.x, layout.b.x)
  assert.ok(layout.lb.y < layout.a.y && layout.a.y < layout.db.y)
})

test('canvas preserves IDs and directed endpoints for arbitrary validated input', () => {
  const renamed = structuredClone(starter)
  renamed.graph.nodes.find(node => node.id === 'a').id = 'api-west'
  for (const edge of renamed.graph.edges) {
    if (edge.sourceId === 'a') edge.sourceId = 'api-west'
    if (edge.targetId === 'a') edge.targetId = 'api-west'
  }
  const { nodes, edges } = toCanvas(templateSchema.parse(renamed).graph)
  assert.deepEqual(nodes.map(node => node.id), ['lb', 'api-west', 'db'])
  assert.equal(nodes[1].data.label, 'API server · api-west')
  assert.deepEqual(edges.map(({ id, source, target }) => [id, source, target]), [
    ['lb-a', 'lb', 'api-west'], ['a-db', 'api-west', 'db'],
  ])
})

test('changes to visual objects leave the entire simulation graph intact', () => {
  const before = structuredClone(graph)
  const { nodes, edges } = toCanvas(graph)
  nodes[0].position.y += 200
  nodes[0].data.label = 'presentation only'
  edges[0].target = 'presentation only'
  assert.deepEqual(graph, before)
  assert.equal(toCanvas(graph).nodes[0].position.y, 0)
})
