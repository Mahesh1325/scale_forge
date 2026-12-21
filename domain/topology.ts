import type { Edge, Graph, Node } from './models.ts'

export const MAX_GRAPH_NODES = 64
export const MAX_GRAPH_EDGES = 128

const cacheRoles: ReadonlySet<Edge['role']> = new Set(['cacheMiss', 'cacheWrite', 'cacheBypass'])

export function reachableNodes(startId: string, outgoing: ReadonlyMap<string, readonly Edge[]>): Set<string> {
  const reached = new Set<string>()
  const pending = [startId]
  for (const id of pending) {
    if (reached.has(id)) continue
    reached.add(id)
    for (const edge of outgoing.get(id) ?? []) pending.push(edge.targetId)
  }
  return reached
}

export function outgoingEdges(edges: readonly Edge[]): ReadonlyMap<string, readonly Edge[]> {
  const outgoing = new Map<string, Edge[]>()
  for (const edge of edges) {
    const group = outgoing.get(edge.sourceId)
    if (group) group.push(edge)
    else outgoing.set(edge.sourceId, [edge])
  }
  return outgoing
}

function routingProblem(node: Node, edges: readonly Edge[]): string | undefined {
  if (node.kind === 'loadBalancer') {
    if (!edges.length || edges.some(edge => edge.role !== 'balance')) {
      return 'Connect this load balancer using at least one balance edge.'
    }
  } else if (node.kind === 'cache') {
    if (edges.filter(edge => edge.role === 'cacheMiss').length !== 1 ||
      edges.some(edge => !cacheRoles.has(edge.role)) ||
      new Set(edges.map(edge => edge.role)).size !== edges.length) {
      return 'Connect this cache using one miss route and at most one route for each other cache role.'
    }
  } else if (node.responseTerminal) {
    if (edges.length) return 'Remove outgoing edges from this response terminal.'
  } else if (edges.length !== 1 || edges[0].role !== 'next') {
    return 'Connect this node using one next edge or mark it as a response terminal.'
  }
}

type TopologyIssue = { path: (string | number)[]; message: string }

export function topologyIssues(graph: Graph): TopologyIssue[] {
  const issues: TopologyIssue[] = []
  const nodes = new Map(graph.nodes.map((node, index) => [node.id, index]))
  const outgoing = outgoingEdges(graph.edges)
  if (!nodes.has(graph.ingressNodeId)) {
    issues.push({ path: ['ingressNodeId'], message: 'Choose an existing node as ingress.' })
  }
  if (nodes.size !== graph.nodes.length) {
    issues.push({ path: ['nodes'], message: 'Node IDs must be unique.' })
  }
  if (new Set(graph.edges.map(edge => edge.id)).size !== graph.edges.length) {
    issues.push({ path: ['edges'], message: 'Edge IDs must be unique.' })
  }
  graph.edges.forEach((edge, index) => {
    if (!nodes.has(edge.sourceId) || !nodes.has(edge.targetId)) {
      issues.push({ path: ['edges', index], message: `Edge ${edge.id} references a missing node.` })
    }
  })
  const reached = nodes.has(graph.ingressNodeId) ? reachableNodes(graph.ingressNodeId, outgoing) : undefined
  const visited = new Set<string>()
  const visiting = new Set<string>()
  function visit(id: string) {
    if (!nodes.has(id) || visited.has(id)) return
    if (visiting.has(id)) {
      issues.push({ path: ['nodes', nodes.get(id)!], message: `Node ${id} participates in a directed cycle.` })
      return
    }
    visiting.add(id)
    for (const edge of outgoing.get(id) ?? []) visit(edge.targetId)
    visiting.delete(id)
    visited.add(id)
  }
  graph.nodes.forEach((node, index) => {
    const problem = routingProblem(node, outgoing.get(node.id) ?? [])
    if (problem) issues.push({ path: ['nodes', index], message: `${node.id}. ${problem}` })
    if (reached && !reached.has(node.id)) {
      issues.push({ path: ['nodes', index], message: `Node ${node.id} is unreachable from ingress.` })
    }
    visit(node.id)
  })
  return issues
}
