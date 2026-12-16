'use client'

import { useMemo, type DragEvent } from 'react'
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, useReactFlow } from '@xyflow/react'
import type { Connection, NodeProps, XYPosition } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { Graph, Node } from '@/domain/models'
import { nodeLabels, toCanvas, type InfrastructureNode, type Positions } from './canvas-model'

export const infrastructureDragType = 'application/x-scaleforge-infrastructure'

function NodeCard({ data, selected }: NodeProps<InfrastructureNode>) {
  return <div className="infrastructure-node" data-kind={data.kind} data-selected={selected}>
    <Handle type="target" position={Position.Top} />
    <strong>{data.label}</strong>
    {data.ingress && <span>Ingress</span>}
    <Handle type="source" position={Position.Bottom} />
  </div>
}

const nodeTypes = { infrastructure: NodeCard }
const defaultEdgeOptions = { markerEnd: { type: MarkerType.ArrowClosed, color: '#8ceac6' } }
const fitViewOptions = { padding: 0.2, maxZoom: 1.15 }

type Props = {
  graph: Graph
  positions: Positions
  selectedNodeId: string | null
  selectedEdgeId: string | null
  onSelectNode: (id: string | null) => void
  onSelectEdge: (id: string | null) => void
  onPosition: (positions: Positions) => void
  onAdd: (kind: Node['kind'], position: XYPosition) => void
  onConnect: (connection: Connection) => void
}

export function InfrastructureCanvas({
  graph, positions, selectedNodeId, selectedEdgeId, onSelectNode, onSelectEdge, onPosition, onAdd, onConnect,
}: Props) {
  const { screenToFlowPosition } = useReactFlow<InfrastructureNode>()
  const { nodes, edges } = useMemo(() => toCanvas(graph, positions), [graph, positions])

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    const kind = event.dataTransfer.getData(infrastructureDragType)
    if (Object.hasOwn(nodeLabels, kind)) {
      onAdd(kind as Node['kind'], screenToFlowPosition({ x: event.clientX, y: event.clientY }))
    }
  }

  return <div className="starter-flow" onDrop={drop} onDragOver={event => {
    if (event.dataTransfer.types.includes(infrastructureDragType)) {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    }
  }}>
    <ReactFlow
      nodes={nodes.map(node => node.id === selectedNodeId
        ? { ...node, selected: true, ariaLabel: node.ariaLabel + ', selected' }
        : { ...node, selected: false })}
      edges={edges.map(edge => ({ ...edge, selected: edge.id === selectedEdgeId }))}
      nodeTypes={nodeTypes}
      onNodesChange={changes => {
        const moved = changes.flatMap(change => change.type === 'position' && change.position
          ? [[change.id, change.position] as const]
          : [])
        if (moved.length) onPosition(Object.fromEntries(moved))
        const selected = changes.find(change => change.type === 'select' && change.selected)
        if (selected?.type === 'select') onSelectNode(selected.id)
      }}
      onEdgesChange={changes => {
        const selected = changes.find(change => change.type === 'select' && change.selected)
        if (selected?.type === 'select') onSelectEdge(selected.id)
      }}
      onPaneClick={() => onSelectNode(null)}
      onNodeClick={(_, node) => onSelectNode(node.id)}
      onEdgeClick={(_, edge) => onSelectEdge(edge.id)}
      onConnect={onConnect}
      fitView
      fitViewOptions={fitViewOptions}
      colorMode="dark"
      aria-label="Architecture canvas"
      deleteKeyCode={null}
      multiSelectionKeyCode={null}
      edgesReconnectable={false}
      defaultEdgeOptions={defaultEdgeOptions}
    >
      <Background />
      <Controls showInteractive={false} />
    </ReactFlow>
  </div>
}
