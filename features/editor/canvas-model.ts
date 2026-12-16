import type { Edge as FlowEdge, Node as FlowNode } from '@xyflow/react'
import type { Graph, Node } from '../../domain/models.ts'

export const nodeLabels = {
  loadBalancer: 'Load balancer',
  api: 'API server',
  cache: 'Redis cache',
  database: 'Database',
} satisfies Record<Node['kind'], string>

export function toCanvas(graph: Graph): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const nodes = graph.nodes.map((node, index) => ({
    id: node.id,
    position: { x: 0, y: index * 95 },
    data: { label: nodeLabels[node.kind] + ' · ' + node.id },
    ariaLabel: nodeLabels[node.kind] + ', ID ' + node.id,
  }))
  const edges = graph.edges.map(edge => ({
    id: edge.id,
    source: edge.sourceId,
    target: edge.targetId,
    ariaLabel: edge.sourceId + ' to ' + edge.targetId + ', ' + edge.role,
  }))
  return { nodes, edges }
}
