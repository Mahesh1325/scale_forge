import type { Edge as FlowEdge, Node as FlowNode, XYPosition } from '@xyflow/react'
import type { Graph, Node, NodeMetrics, RunResult } from '../../domain/models.ts'

export const nodeLabels = {
  loadBalancer: 'Load balancer',
  api: 'API server',
  cache: 'Redis cache',
  database: 'Database',
} satisfies Record<Node['kind'], string>

export type Positions = Readonly<Record<string, XYPosition>>
export type NodeHealth = Readonly<{
  utilization: number
  backlog: number
  diagnosis?: RunResult['bottlenecks'][number]['state']
  availability?: NodeMetrics['stageStatus']
}>
export type InfrastructureNode = FlowNode<{
  label: string; capacity: number; kind: Node['kind']; ingress: boolean; health?: NodeHealth
}, 'infrastructure'>

export function initialLayout(graph: Graph): Positions {
  const depths = new Map([[graph.ingressNodeId, 0]])
  for (let pass = 0; pass < graph.nodes.length; pass++) {
    let changed = false
    for (const edge of graph.edges) {
      const source = depths.get(edge.sourceId)
      if (source !== undefined && source + 1 > (depths.get(edge.targetId) ?? -1)) {
        depths.set(edge.targetId, source + 1)
        changed = true
      }
    }
    if (!changed) break
  }
  const rows = new Map<number, Node[]>()
  for (const node of graph.nodes) {
    const depth = depths.get(node.id) ?? 0
    const row = rows.get(depth) ?? []
    row.push(node)
    rows.set(depth, row)
  }
  return Object.fromEntries([...rows].flatMap(([depth, row]) => row.map((node, index) =>
    [node.id, { x: (index - (row.length - 1) / 2) * 185, y: depth * 112 }])))
}

export function toCanvas(graph: Graph, positions: Positions = {}): { nodes: InfrastructureNode[]; edges: FlowEdge[] } {
  const nodes = graph.nodes.map((node, index) => ({
    id: node.id,
    type: 'infrastructure' as const,
    position: Object.hasOwn(positions, node.id) ? { ...positions[node.id] } : { x: 0, y: index * 112 },
    data: { capacity: node.service.capacityOpsPerSecond, label: nodeLabels[node.kind] + ' · ' + node.id, kind: node.kind, ingress: node.id === graph.ingressNodeId },
    ariaLabel: nodeLabels[node.kind] + ', ID ' + node.id + (node.id === graph.ingressNodeId ? ', ingress' : ''),
  }))
  const edges = graph.edges.map(edge => ({
    id: edge.id,
    source: edge.sourceId,
    target: edge.targetId,
    ariaLabel: edge.sourceId + ' to ' + edge.targetId + ', ' + edge.role,
  }))
  return { nodes, edges }
}
