'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import type { Failure, Node, RunResult } from '@/domain/models'
import type { NodeHealth } from './canvas-model'
import { charts, chartGroups, formatSample as format, reading, SampleChart, type ChartMetric } from './sample-chart'

export type CanvasHealth = ReadonlyMap<string, NodeHealth>
const reasons: Record<string, string> = {
  outage: 'Scheduled outage', capacityRejected: 'Requests exceeded queue and service capacity',
  offeredExceedsCapacity: 'Offered load exceeded service capacity', queueGrowing: 'Queue grew',
  noCapacity: 'No service capacity', nearCapacity: 'Near service capacity',
  dependencyFailed: 'Routing dependency failed', degraded: 'Reduced capacity',
  highUtilization: 'High utilization', highQueueOccupancy: 'High queue occupancy', latencyBudget: 'Latency budget exceeded',
}

export function SimulationTimeline({ result, nodes, scheduledFaults, onHealth }: {
  result: RunResult; nodes: readonly Node[]; scheduledFaults: readonly Failure[]
  onHealth: (health: CanvasHealth | undefined) => void
}) {
  const [cursor, setCursor] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [metric, setMetric] = useState<ChartMetric>('traffic')
  const [nodeId, setNodeId] = useState(result.nodeSummaries[0]?.nodeId ?? '')
  const [timeWindow, setTimeWindow] = useState('full')
  const metricId = useId()
  const nodeSelectId = useId()
  const chart = charts[metric]
  const kind = metric === 'database' ? 'database' : metric === 'cache' || metric === 'hits' ? 'cache' : undefined
  const selectable = kind ? nodes.filter(node => node.kind === kind) : nodes
  const selectedNodeId = selectable.some(node => node.id === nodeId) ? nodeId : selectable[0]?.id
  const { first, last, displayed } = useMemo(() => {
    const samples = result.samples
    const endMs = samples.at(-1)?.window.endMs ?? 0
    const first = timeWindow === 'last' ? Math.max(0, samples.findIndex(row => row.window.endMs > endMs - 10000)) : 0
    const cutoff = timeWindow === 'first' ? samples.findIndex(row => row.window.startMs >= 10000) : -1
    const last = cutoff < 0 ? samples.length - 1 : cutoff - 1
    return { first, last, displayed: samples.slice(first, last + 1) }
  }, [result.samples, timeWindow])
  const current = Math.max(first, Math.min(cursor, last))
  const sample = result.samples[current]
  const node = sample?.nodes.find(row => row.nodeId === selectedNodeId)
  const diagnostics = useMemo(() => new Map(result.bottlenecks.map(entry => [entry.window.endMs, entry])), [result])
  const diagnosis = sample && diagnostics.get(sample.window.endMs)
  const faultEvents = useMemo(() => result.events.filter(event => event.kind !== 'health'), [result])
  const faultNodes = useMemo(() => new Set(scheduledFaults.map(fault => fault.nodeId)), [scheduledFaults])

  useEffect(() => () => onHealth(undefined), [onHealth])
  useEffect(() => {
    if (!sample) return
    const health = new Map<string, NodeHealth>()
    for (const stage of sample.nodes) {
      const availability = faultNodes.has(stage.nodeId) ? stage.stageStatus : undefined
      const state = diagnosis?.nodeId === stage.nodeId && diagnosis.state !== 'offline' ? diagnosis.state : undefined
      health.set(stage.nodeId, {
        availability: availability ?? (stage.stageStatus === 'available' ? undefined : stage.stageStatus),
        diagnosis: state, utilization: stage.utilization, backlog: stage.backlogOps,
      })
    }
    onHealth(health)
  }, [diagnosis, faultNodes, onHealth, sample])
  useEffect(() => {
    if (!playing || !sample || current >= last) return
    const timer = setTimeout(() => setCursor(current + 1), (sample.window.endMs - sample.window.startMs) / speed)
    return () => clearTimeout(timer)
  }, [current, last, playing, sample, speed])

  if (!sample) return null
  const sampleLabel = format.format(sample.window.startMs / 1000) + '–' + format.format(sample.window.endMs / 1000) + ' s'
  const sampleReading = chart.series.map(series => {
    const value = series.read(sample, node)
    const label = (metric === 'latency' || metric === 'mean') && sample.interval?.latency.status === 'noSuccesses'
      ? 'No successful requests' : reading(chart, value)
    return chart.series.length > 1 ? series.label + ' ' + label : label
  }).join(' · ')
  function seek(index: number) {
    setPlaying(false)
    if (index < first || index > last) setTimeWindow('full')
    setCursor(index)
  }
  return <section id="playback" tabIndex={-1} className="simulation-timeline" aria-label="Simulation timeline">
    <div className="plot-options"><h3>Playback</h3>
    <a href="#canvas">View canvas ↑</a>
    <label htmlFor={metricId}>Metric</label>
    <select id={metricId} value={metric} onChange={event => setMetric(event.target.value as ChartMetric)}>
      {chartGroups.map(([group, options]) => <optgroup key={group} label={group}>
        {options.map(option => <option key={option} value={option}>{charts[option].label}</option>)}
      </optgroup>)}
    </select>
    <label htmlFor={nodeSelectId}>Metrics node</label>
    <select id={nodeSelectId} value={selectedNodeId ?? ''} disabled={!selectedNodeId} onChange={event => setNodeId(event.target.value)}>
      {!selectedNodeId && <option value="">No matching component</option>}
      {selectable.map(row => <option key={row.id}>{row.id}</option>)}
    </select>
    <label>Time window <select value={timeWindow} onChange={event => {
      setPlaying(false)
      setTimeWindow(event.target.value)
    }}>
      <option value="full">Full run</option>
      <option value="first">First 10 s</option>
      <option value="last">Last 10 s</option>
    </select></label>
    <label>Speed <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
      {[0.5, 1, 2, 4].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
    </select></label>
    </div>
    <div className="plot">
    <SampleChart samples={displayed} chart={chart} nodeId={selectedNodeId} cursorMs={sample.window.endMs}
      faults={scheduledFaults} onSeek={ms => {
        const index = displayed.findIndex(row => row.window.endMs >= ms)
        seek(index < 0 ? last : first + index)
      }} />
    <label><span className="sr-only">Simulation interval</span><input type="range" min={first} max={last} value={current}
      aria-valuetext={sampleLabel + ' simulated, ' + chart.label + ', ' + sampleReading + ', ' + chart.unit}
      onChange={event => seek(Number(event.target.value))} /></label>
    <p>Simulated time{scheduledFaults.length > 0 && ' · Shading marks scheduled faults'}</p>
    </div>
    <div className="transport">
      <button className="editor-action" onClick={() => {
        if (current === last) { setCursor(first); setPlaying(true) }
        else setPlaying(!playing)
      }}>{playing && current < last ? 'Pause playback' : 'Play timeline'}</button>
      <button className="editor-action" onClick={() => seek(first)}>Reset timeline</button>
    <p className="sample-reading">{sampleLabel} · {sampleReading}</p>
    {node && <p>{node.nodeId} · {format.format(node.utilization * 100)}% utilization · {format.format(node.backlogOps)} queued operations</p>}
    </div>
    {diagnosis && <p className="diagnosis">{diagnosis.nodeId} · {diagnosis.state} · {diagnosis.reasons.map(reason => reasons[reason] ?? reason).join(', ')}</p>}
    {result.bottlenecks.length > 0 && <button className="jump" onClick={() => {
      const first = result.bottlenecks.find(risk => risk.state === 'overloaded') ?? result.bottlenecks[0]
      setNodeId(first.nodeId)
      const index = result.samples.findIndex(row => row.window.endMs === first.window.endMs)
      if (index >= 0) seek(index)
    }}>Find bottleneck</button>}
    {faultEvents.length > 0 && <details className="fault-events">
      <summary>Fault events</summary>
      <ol>
        {faultEvents.map((event, index) => <li key={index}>
          <button className="editor-action" onClick={() => {
            const target = result.samples.findIndex(row => row.window.endMs > event.atMs)
            setNodeId(event.nodeId)
            seek(target === -1 ? result.samples.length - 1 : target)
          }}>{format.format(event.atMs / 1000)} s · {event.nodeId} · {event.kind}</button>
        </li>)}
      </ol>
    </details>}
  </section>
}
