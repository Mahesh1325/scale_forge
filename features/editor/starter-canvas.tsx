'use client'

import { useEffect, useMemo, useState } from 'react'
import { Background, Controls, MarkerType, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { templateSchema } from '@/domain/decode'
import type { Graph } from '@/domain/models'
import bundledStarter from '@/domain/single-api.json'
import { toCanvas } from './canvas-model'

const fallback = templateSchema.safeParse(bundledStarter)
type Starter = { graph: Graph | null; notice: string }

function GraphView({ graph }: { graph: Graph }) {
  const { nodes, edges } = useMemo(() => toCanvas(graph), [graph])
  return <div className="starter-flow">
    <ReactFlow nodes={nodes} edges={edges} colorMode="dark" fitView
      aria-label="Single-API starter architecture"
      fitViewOptions={{ padding: 0.25, maxZoom: 1.3 }}
      nodesDraggable={false} nodesConnectable={false} edgesReconnectable={false}
      elementsSelectable={false} deleteKeyCode={null}
      defaultEdgeOptions={{ markerEnd: { type: MarkerType.ArrowClosed } }}>
      <Background />
      <Controls showInteractive={false} />
    </ReactFlow>
  </div>
}

export function StarterCanvas() {
  const [starter, setStarter] = useState<Starter | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const timeout = window.setTimeout(() => controller.abort(), 5000)
    async function load() {
      try {
        const response = await fetch('/api/templates', { signal: controller.signal })
        if (!response.ok) throw new Error('Template service unavailable')
        const payload: unknown = await response.json()
        const templates = templateSchema.array().parse(payload)
        const single = templates.find(template => template.slug === 'single-api')
        if (!single) throw new Error('Starter missing')
        if (active) setStarter({ graph: single.graph, notice: '' })
      } catch {
        if (active) setStarter(fallback.success
          ? { graph: fallback.data.graph, notice: 'Using the bundled single-API starter.' }
          : { graph: null, notice: 'The single-API starter could not be loaded.' })
      } finally {
        window.clearTimeout(timeout)
      }
    }
    void load()
    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [])

  return <>
    {starter?.graph && <GraphView graph={starter.graph} />}
    <p role="status">{starter ? starter.notice : 'Loading the single-API starter…'}</p>
  </>
}
