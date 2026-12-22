'use client'

import { Help } from '@/components/help'
import { useState, type FormEvent } from 'react'
import type { Failure, RunInput } from '@/domain/models'
import { nodeLabels } from './canvas-model'

export function FaultSchedule({ input, onChange }: {
  input: RunInput
  onChange: (failures: readonly Failure[]) => void
}) {
  const [message, setMessage] = useState('')
  const available = 1024 - input.traffic.classes.length - input.traffic.profile.segments.length

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const nodeId = data.get('faultNode')
    const startMs = Number(data.get('faultStart'))
    const durationMs = Number(data.get('faultDuration'))
    const factor = Number(data.get('faultCapacity')) / 100
    const endMs = startMs + durationMs
    if (typeof nodeId !== 'string' || !input.graph.nodes.some(node => node.id === nodeId)) {
      setMessage('Select a node on the canvas.')
      return
    }
    if (!Number.isSafeInteger(startMs) || !Number.isSafeInteger(durationMs) ||
      startMs < 0 || durationMs <= 0 || endMs > input.durationMs ||
      startMs % input.stepMs !== 0 || (endMs !== input.durationMs && endMs % input.stepMs !== 0)) {
      setMessage('Start and end must be within the run and line up with simulation steps. A fault may end at the run horizon.')
      return
    }
    if (!Number.isFinite(factor) || factor < 0 || factor >= 1 || input.failures.length >= available) {
      setMessage('Enter capacity below 100% and stay within the combined workload and fault limit.')
      return
    }
    onChange([...input.failures, { id: crypto.randomUUID(), nodeId, startMs, durationMs, factor }])
    setMessage('Scheduled fault for ' + nodeId + '.')
  }

  return <section tabIndex={-1} id="faults" aria-label="Fault schedule">
    <h2>Fault schedule <Help topic="faults" label="outages and recovery" /></h2>
    <form className="editor-fields" onSubmit={add}>
      <p>Use 0% capacity for an outage. The run lasts {input.durationMs} ms with {input.stepMs} ms steps.</p>
      <label>Affected node<select name="faultNode" required>
        {input.graph.nodes.map(node => <option key={node.id} value={node.id}>{nodeLabels[node.kind]} · {node.id}</option>)}
      </select></label>
      <label>Fault start (ms)<input name="faultStart" type="number" min={0} max={input.durationMs - 1}
        defaultValue={Math.floor(input.durationMs / 2 / input.stepMs) * input.stepMs} required /></label>
      <label>Fault duration (ms)<input name="faultDuration" type="number" min={1} max={input.durationMs}
        defaultValue={input.stepMs} required /></label>
      <label>Remaining capacity (%)<input name="faultCapacity" type="number" min={0} max={100} step="any"
        defaultValue={0} required /></label>
      <button type="submit" disabled={!input.graph.nodes.length || input.failures.length >= available}>Schedule fault</button>
    </form>
    <p role="status">{message}</p>
    {!input.failures.length && <p>No faults scheduled. For the storefront demo, take API a offline at 40000 ms for 10000 ms.</p>}
    {input.failures.length > 0 && <ol className="fault-list">
      {[...input.failures].sort((left, right) => left.startMs - right.startMs).map((fault, index) => <li key={fault.id}>
        <span>{fault.nodeId} · {fault.startMs}–{fault.startMs + fault.durationMs} ms · {fault.factor === 0
          ? 'Outage' : `${new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 4 }).format(fault.factor)} capacity`}</span>
        <button className="editor-action" onClick={() => {
          onChange(input.failures.filter(item => item.id !== fault.id))
          setMessage('Removed fault for ' + fault.nodeId + '.')
        }}>Remove fault {index + 1}</button>
      </li>)}
    </ol>}
  </section>
}
