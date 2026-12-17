'use client'

import { useState, type FormEvent } from 'react'
import type { RunInput, TrafficProfile } from '@/domain/models'

const fields = [
  ['startMs', 'Start (ms)'],
  ['endMs', 'End (ms)'],
  ['startRps', 'Start rate (requests/s)'],
  ['endRps', 'End rate (requests/s)'],
] as const

export function WorkloadForm({ input, onApply, onEdit }: { input: RunInput; onApply: (profile: TrafficProfile) => void; onEdit: () => void }) {
  const profile = input.traffic.profile
  const [ids, setIds] = useState(() => profile.segments.map((_, index) => index))
  const [nextId, setNextId] = useState(profile.segments.length)
  const [periodic, setPeriodic] = useState(profile.kind === 'periodic')
  const [message, setMessage] = useState('')

  function markEdited() {
    onEdit()
    setMessage('Apply workload to use these edits.')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const periodMs = Number(data.get('periodMs'))
    const horizon = periodic ? periodMs : input.durationMs
    const segments = ids.map(id => ({
      startMs: Number(data.get(id + '-startMs')),
      endMs: Number(data.get(id + '-endMs')),
      startRps: Number(data.get(id + '-startRps')),
      endRps: Number(data.get(id + '-endRps')),
    }))
    if (segments.some(({ startMs, endMs }, index) =>
      startMs >= endMs || endMs > horizon || (index > 0 && startMs < segments[index - 1].endMs))) {
      setMessage('Use ordered, non-overlapping intervals within the workload duration or repeat period. Each end must follow its start.')
      return
    }
    onApply(periodic ? { kind: 'periodic', periodMs, segments } : { kind: 'segments', segments })
    setMessage('Applied workload.')
  }

  return <form className="editor-fields" onChange={markEdited} onSubmit={submit} aria-label="Traffic workload">
    <p>Run duration {input.durationMs} ms. Equal rates produce steady traffic. Change the end rate for a ramp, or add a higher-rate interval for a spike.</p>
    <label><input type="checkbox" checked={periodic} onChange={event => setPeriodic(event.target.checked)} /> Repeat workload</label>
    {periodic && <label>Repeat period (ms)<input name="periodMs" type="number" required min={1}
      max={Number.MAX_SAFE_INTEGER} defaultValue={profile.kind === 'periodic' ? profile.periodMs : input.durationMs} /></label>}
    {ids.map((id, index) => <fieldset key={id} className="workload-interval">
      <legend>Interval {index + 1}</legend>
      {fields.map(([field, label]) => <label key={field}>{label}<input name={id + '-' + field}
        type="number" required min={0} max={field.endsWith('Rps') ? 1_000_000 : Number.MAX_SAFE_INTEGER}
        step={field.endsWith('Rps') ? 'any' : 1} defaultValue={profile.segments[id]?.[field] ?? 0} /></label>)}
      <button type="button" onClick={() => {
        markEdited()
        setIds(current => current.filter(item => item !== id))
      }}>Remove interval {index + 1}</button>
    </fieldset>)}
    <button type="button" disabled={ids.length >= 1024 - input.failures.length - input.traffic.classes.length} onClick={() => {
      markEdited()
      setIds(current => [...current, nextId])
      setNextId(nextId + 1)
    }}>Add traffic interval</button>
    <button type="submit">Apply workload</button>
    <p role="status">{message}</p>
  </form>
}
