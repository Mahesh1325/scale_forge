import type { Edge, Graph, Node, Service } from '../../domain/models.ts'
import { graphSchema } from '../../domain/decode.ts'
import { MAX_GRAPH_EDGES, outgoingEdges, reachableNodes } from '../../domain/topology.ts'

type GraphEdit = { ok: true; graph: Graph } | { ok: false; message: string }

export function makeNode(kind: Node['kind'], id: string): Node {
  const service: Service = { capacityOpsPerSecond: 100, queueLimitOps: 0, outageQueuePolicy: 'drop' }
  switch (kind) {
    case 'loadBalancer': return { id, kind, service, routing: 'equal' }
    case 'cache': return { id, kind, service, hitRatio: 0.8 }
    case 'api': return { id, kind, service, responseTerminal: false }
    case 'database': return { id, kind, service, responseTerminal: true }
  }
}

export function availableEdgeRoles(node: Node): readonly Edge['role'][] {
  switch (node.kind) {
    case 'loadBalancer': return ['balance']
    case 'cache': return ['cacheMiss', 'cacheWrite', 'cacheBypass']
    case 'api':
    case 'database': return node.responseTerminal ? [] : ['next']
  }
}

export function connectNodes(graph: Graph, sourceId: string, targetId: string, edgeId: string, role?: Edge['role']): GraphEdit {
  const source = graph.nodes.find(node => node.id === sourceId)
  if (!source || !graph.nodes.some(node => node.id === targetId)) {
    return { ok: false, message: 'Choose two existing nodes to connect.' }
  }
  if (!edgeId || edgeId.length > 256 || graph.edges.some(edge => edge.id === edgeId)) {
    return { ok: false, message: 'A connection requires a unique edge ID.' }
  }
  if (graph.edges.length >= MAX_GRAPH_EDGES) {
    return { ok: false, message: `The canvas supports at most ${MAX_GRAPH_EDGES} connections.` }
  }
  if (sourceId === targetId) return { ok: false, message: 'A node cannot connect to itself.' }
  const outgoing = outgoingEdges(graph.edges)
  if (reachableNodes(targetId, outgoing).has(sourceId)) {
    return { ok: false, message: 'This connection would create a directed cycle.' }
  }
  if (targetId === graph.ingressNodeId) {
    return { ok: false, message: 'Ingress receives external traffic. Choose a different target.' }
  }
  const roles = availableEdgeRoles(source)
  const selectedRole = role ?? roles[0]
  if (selectedRole === undefined) {
    return { ok: false, message: 'Turn off response terminal before adding a downstream connection.' }
  }
  if (!roles.includes(selectedRole)) return { ok: false, message: 'This routing role is incompatible with the source node.' }
  const existing = outgoing.get(sourceId) ?? []
  if (existing.some(edge => edge.role === selectedRole && (selectedRole !== 'balance' || edge.targetId === targetId))) {
    return { ok: false, message: 'This source already has a connection for that route.' }
  }
  const connection = { id: edgeId, sourceId, targetId, networkDelayMs: 0 }
  const edge: Edge = selectedRole === 'balance'
    ? { ...connection, role: 'balance', weight: 1 }
    : { ...connection, role: selectedRole }
  return { ok: true, graph: { ...graph, edges: [...graph.edges, edge] } }
}

export function removeEdge(graph: Graph, id: string): Graph {
  return { ...graph, edges: graph.edges.filter(edge => edge.id !== id) }
}

export function removeNode(graph: Graph, id: string): Graph {
  return {
    ingressNodeId: graph.ingressNodeId === id ? '' : graph.ingressNodeId,
    nodes: graph.nodes.filter(node => node.id !== id),
    edges: graph.edges.filter(edge => edge.sourceId !== id && edge.targetId !== id),
  }
}

export function setIngress(graph: Graph, id: string): GraphEdit {
  if (!graph.nodes.some(node => node.id === id) || graph.edges.some(edge => edge.targetId === id)) {
    return { ok: false, message: 'Choose an existing node with no incoming connections as ingress.' }
  }
  return { ok: true, graph: { ...graph, ingressNodeId: id } }
}

const fieldLabels = {
  capacityOpsPerSecond: 'Capacity (ops/s)',
  queueLimitOps: 'Queue limit (ops)',
  serviceDelayMs: 'Service delay (ms)',
  outageQueuePolicy: 'Outage queue policy',
  hitRatio: 'Cache hit ratio',
  maxConnections: 'Maximum database connections',
  holdSeconds: 'Database connection hold time (s)',
  routing: 'Routing policy',
} satisfies Record<string, string>

export function validateDraftGraph(graph: Graph): string[] {
  const result = graphSchema.safeParse(graph)
  if (result.success) {
    // Older browser saves can still be opened and repaired in the inspector.
    const weighted = new Set(graph.nodes.filter(node =>
      node.kind === 'loadBalancer' && node.routing === 'weighted').map(node => node.id))
    return graph.edges.flatMap(edge => edge.role === 'balance' && weighted.has(edge.sourceId) && edge.weight === undefined
      ? [`Set a positive route weight for ${edge.sourceId} → ${edge.targetId} in the inspector.`] : [])
  }
  return result.error.issues.map(issue => {
    if (issue.code === 'custom') return issue.message
    const [section, index] = issue.path
    if (section === 'ingressNodeId') return 'Choose an existing node as ingress.'
    if (typeof index === 'number' && section === 'nodes') {
      const field = issue.path.at(-1)
      const label = fieldLabels[field as keyof typeof fieldLabels] ?? String(field)
      return `Node ${graph.nodes[index]?.id ?? index + 1} has an invalid value for ${label}.`
    }
    return `${issue.path.join('.')}. ${issue.message}`
  }).filter((message, index, messages) => messages.indexOf(message) === index)
}
