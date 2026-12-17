import type { RunInput, RunResult } from '../domain/models.ts'
import { MAX_GRAPH_EDGES, MAX_GRAPH_NODES } from '../domain/topology.ts'
import { withGraph } from '../cost/provisioned.ts'

export type ReplicaProposal = Readonly<{
  sourceId: string
  replicaId: string
  rejected: number
  unavailable: number
  input: RunInput
}>

export function proposeReplica(input: RunInput, result: RunResult): ReplicaProposal | undefined {
  const { nodes, edges, ingressNodeId } = input.graph
  if (nodes.length >= MAX_GRAPH_NODES || edges.length + 2 > MAX_GRAPH_EDGES) return
  const ingress = nodes.find(node => node.id === ingressNodeId)
  if (ingress?.kind !== 'loadBalancer' || ingress.routing !== 'equal') return
  const routes = edges.filter(edge => edge.sourceId === ingress.id)
  if (routes.length !== 1) return
  const route = routes[0]
  const api = nodes.find(node => node.id === route.targetId)
  if (api?.kind !== 'api' || api.service.capacityOpsPerSecond === 0) return
  const downstream = edges.find(edge => edge.sourceId === api.id)
  const rejected = result.nodeSummaries.find(node => node.nodeId === api.id)?.reasonCounts.capacityRejected ?? 0
  const unavailable = result.nodeSummaries.find(node => node.nodeId === ingress.id)?.reasonCounts.noHealthyRoute ?? 0
  if (rejected === 0 && unavailable === 0) return

  const ids = new Set([...nodes, ...edges].map(item => item.id))
  function unique(base: string) {
    let id = base
    for (let index = 2; ids.has(id); index++) id = base + '-' + index
    ids.add(id)
    return id
  }
  const replicaId = unique('b')
  const added = [{ ...route, id: unique('replica-in'), targetId: replicaId }]
  if (downstream) added.push({ ...downstream, id: unique('replica-out'), sourceId: replicaId })
  return {
    sourceId: api.id, replicaId, rejected, unavailable,
    input: withGraph(input, {
      ingressNodeId, nodes: [...nodes, { ...api, id: replicaId }], edges: [...edges, ...added],
    }),
  }
}
