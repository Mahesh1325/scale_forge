'use client'

import { useState } from 'react'
import type { Node } from '@/domain/models'
import { Topology } from '@/components/topology'

const library = {
  loadBalancer: ['Load balancer', 'Distributes arrivals across eligible replicas.'],
  api: ['API server', 'Processes requests up to its configured service capacity.'],
  cache: ['Redis cache', 'Serves hits locally and forwards misses downstream.'],
  database: ['Database', 'Shares read and write capacity across upstream services.'],
} satisfies Record<Node['kind'], readonly [string, string]>

export function Workspace() {
  const [selected, select] = useState<keyof typeof library>('loadBalancer')
  return <>
    <section className="bench" aria-label="Architecture canvas and tools">
      <aside><h2>Node library</h2><div className="library">{(Object.keys(library) as (keyof typeof library)[]).map(kind =>
        <button key={kind} aria-pressed={selected === kind} onClick={() => select(kind)}>{library[kind][0]}</button>)}</div></aside>
      <div className="canvas"><h2>Architecture canvas</h2><Topology/><p>Read-only preview · Canvas editing is planned.</p></div>
      <aside aria-live="polite"><h2>Inspector</h2><h3>{library[selected][0]}</h3><p>{library[selected][1]}</p></aside>
    </section>
    <div className="panels"><section><h2>Simulation controls</h2><button className="disabled" disabled>▷ Run simulation</button><p>Available when the engine is connected.</p></section>
      <section><h2>Metrics</h2><p>Throughput, queue depth and latency will appear after a completed run.</p></section>
      <section><h2>Cloud cost</h2><p>A completed estimate will show the resource breakdown and projected monthly cost.</p></section>
    </div></>
}
