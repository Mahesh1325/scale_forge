'use client'

import { Icon } from '@/components/icon'
import { useThemePreference } from '@/components/theme-control'
import { useMemo, type DragEvent } from 'react'
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, useReactFlow } from '@xyflow/react'
import type { Connection, NodeProps, XYPosition } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { Graph, Node } from '@/domain/models'
import { nodeLabels, toCanvas, type InfrastructureNode, type Positions } from './canvas-model'
import type { CanvasHealth } from './simulation-timeline'

export const infrastructureDragType = 'application/x-scaleforge-infrastructure'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

function NodeCard({ data, selected }: NodeProps<InfrastructureNode>) {
  return <div className="infrastructure-node" data-kind={data.kind} data-selected={selected}
    data-health={data.health?.diagnosis} data-availability={data.health?.availability}>
    <Handle type="target" position={Position.Top} />
    <div className="node-title"><Icon name={data.kind} size={17}/><strong>{data.label}</strong></div>
    {data.health ? <>
      <div className="node-reading">{data.health.availability !== 'available' && data.health.availability
        ? availabilityLabels[data.health.availability] : data.health.diagnosis ?? 'Available'}
        <span>{number.format(100 * data.health.utilization)}%</span></div>
      <div className="util"><i style={{width: (100 * data.health.utilization) + '%'}} /></div>
      <small>{number.format(data.health.backlog)} queued</small>
    </> : <div className="node-reading">{number.format(data.capacity)} ops/s {data.ingress && <span>Ingress</span>}</div>}
    <Handle type="source" position={Position.Bottom} />
  </div>
}

const nodeTypes = { infrastructure: NodeCard }
const availabilityLabels = { available: 'Available', degraded: 'Reduced capacity', outage: 'Unavailable', zeroCapacity: 'Zero capacity' }
const defaultEdgeOptions = { markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--route)' } }
const fitViewOptions = { padding: 0.2, maxZoom: 1.15 }

type Props = {
  graph: Graph
  positions: Positions
  selectedNodeId: string | null
  selectedEdgeId: string | null
  health?: CanvasHealth
  onSelectNode: (id: string | null) => void
  onSelectEdge: (id: string | null) => void
  onPosition: (positions: Positions) => void
  onAdd: (kind: Node['kind'], position: XYPosition) => void
  onConnect: (connection: Connection) => void
}

export function InfrastructureCanvas({
  graph, positions, selectedNodeId, selectedEdgeId, health, onSelectNode, onSelectEdge, onPosition, onAdd, onConnect,
}: Props) {
  const theme = useThemePreference()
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
      nodes={nodes.map(node => {
        const selected = node.id === selectedNodeId
        const state = health?.get(node.id)
        const labels = [
          selected ? 'selected' : undefined,
          state?.availability && availabilityLabels[state.availability],
          state?.diagnosis,
          state && number.format(100 * state.utilization) + '% utilized, ' + number.format(state.backlog) + ' queued',
        ].filter(Boolean)
        return {
          ...node, selected, data: { ...node.data, health: state },
          ariaLabel: [node.ariaLabel, ...labels].join(', '),
        }
      })}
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
      colorMode={theme}
      aria-label="Architecture canvas"
      deleteKeyCode={null}
      multiSelectionKeyCode={null}
      edgesReconnectable={false}
      defaultEdgeOptions={defaultEdgeOptions}
    >
      <Background gap={19} size={1.1} color="var(--canvas-grid)" />
      <Controls showInteractive={false} />
    </ReactFlow>
  </div>
}
