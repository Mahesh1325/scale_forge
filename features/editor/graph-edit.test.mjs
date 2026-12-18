import assert from 'node:assert/strict'
import { test } from 'node:test'
import { graphSchema, nodeSchema } from '../../domain/decode.ts'
import seed from '../../domain/single-api.json' with { type: 'json' }
import { availableEdgeRoles, connectNodes, makeNode, removeEdge, removeNode, setIngress, validateDraftGraph } from './graph-edit.ts'

const starter = graphSchema.parse(seed.graph)

test('a saved weighted starter can be repaired before running', () => {
  const draft = structuredClone(starter)
  draft.nodes.find(node => node.id === 'lb').routing = 'weighted'
  assert.match(validateDraftGraph(draft).join(' '), /route weight for lb → a/)
  draft.edges.find(edge => edge.sourceId === 'lb').weight = 1
  assert.deepEqual(validateDraftGraph(draft), [])
})

test('adding a replica connects a balance edge and a next edge without mutating the starter', () => {
  const replica = makeNode('api', 'replica')
  const draft = { ...starter, nodes: [...starter.nodes, replica] }
  assert.match(validateDraftGraph(draft).join(' '), /replica is unreachable/)

  const fromIngress = connectNodes(draft, 'lb', 'replica', 'replica-route')
  assert.ok(fromIngress.ok)
  assert.deepEqual(fromIngress.graph.edges.at(-1), {
    id: 'replica-route', sourceId: 'lb', targetId: 'replica', role: 'balance', weight: 1, networkDelayMs: 0,
  })
  const toDatabase = connectNodes(fromIngress.graph, 'replica', 'db', 'replica-db')
  assert.ok(toDatabase.ok)
  assert.equal(toDatabase.graph.edges.at(-1).role, 'next')
  assert.deepEqual(validateDraftGraph(toDatabase.graph), [])
  assert.deepEqual(starter, seed.graph)
  assert.deepEqual(removeNode(toDatabase.graph, 'replica'), starter)
})

test('rejects invalid endpoints, cycles, duplicate connections and wrong routing roles', () => {
  assert.match(connectNodes(starter, 'lb', 'missing', 'bad').message, /existing nodes/)
  assert.match(connectNodes(starter, 'db', 'db', 'bad').message, /itself/)
  assert.match(connectNodes(starter, 'db', 'a', 'bad').message, /cycle/)
  assert.match(connectNodes(starter, 'lb', 'a', 'bad', 'cacheMiss').message, /incompatible/)
  assert.match(connectNodes(starter, 'lb', 'a', 'bad').message, /already has a connection/)
  const isolatedApi = { ...starter, nodes: [...starter.nodes, makeNode('api', 'isolated')] }
  assert.match(connectNodes(isolatedApi, 'db', 'isolated', 'bad').message, /Turn off response terminal/)
  assert.match(connectNodes(isolatedApi, 'isolated', 'lb', 'bad').message, /Ingress receives external traffic/)
})

test('new graph nodes use valid, discriminated service and routing configurations', () => {
  for (const [kind, roles] of Object.entries({
    loadBalancer: ['balance'],
    api: ['next'],
    cache: ['cacheMiss', 'cacheWrite', 'cacheBypass'],
    database: [],
  })) {
    const node = makeNode(kind, kind)
    assert.deepEqual(nodeSchema.parse(node), node)
    assert.deepEqual(availableEdgeRoles(node), roles)
  }
})

test('diagnoses invalid ingress, cycles, disconnected nodes, routing and parameters in editable drafts', () => {
  const withoutIngress = removeNode(starter, 'lb')
  assert.match(validateDraftGraph(withoutIngress).join(' '), /Choose an existing node as ingress/)
  const repaired = setIngress(withoutIngress, 'a')
  assert.ok(repaired.ok)
  assert.deepEqual(validateDraftGraph(repaired.graph), [])
  assert.match(setIngress(starter, 'a').message, /no incoming/)
  const missingRoute = removeEdge(starter, 'a-db')
  assert.match(validateDraftGraph(missingRoute).join(' '), /one next edge.*db is unreachable/)
  const cycle = {
    ...starter,
    edges: [...starter.edges, { id: 'cycle', sourceId: 'db', targetId: 'a', role: 'next', networkDelayMs: 0 }],
  }
  assert.match(validateDraftGraph(cycle).join(' '), /directed cycle/)
  const negativeCapacity = { ...starter, nodes: starter.nodes.map(node => ({
    ...node, service: { ...node.service, capacityOpsPerSecond: -1 },
  })) }
  assert.match(validateDraftGraph(negativeCapacity).join(' '), /lb has an invalid value for Capacity/)
})
