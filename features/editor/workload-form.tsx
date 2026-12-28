'use client'

import { useState, type FormEvent } from 'react'
import { trafficProfileSchema } from '@/domain/decode'
import type { RunInput, TrafficProfile } from '@/domain/models'
import { offeredInWindow } from '@/simulation/traffic'

const fields = [
  ['startMs', 'Start (ms)'],
  ['endMs', 'End (ms)'],
  ['startRps', 'Start rate (requests/s)'],
  ['endRps', 'End rate (requests/s)'],
] as const
type Field = typeof fields[number][0]
type Interval = { id: number; values: Record<Field, string> }
const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })

function numeric(value: string) {
  return value.trim() === '' ? NaN : Number(value)
}

function readProfile(intervals: Interval[], period: string | null, durationMs: number): TrafficProfile | null {
  const segments = intervals.map(({ values }) => ({
    startMs: numeric(values.startMs),
    endMs: numeric(values.endMs),
    startRps: numeric(values.startRps),
    endRps: numeric(values.endRps),
  }))
  const parsed = trafficProfileSchema.safeParse(period === null
    ? { kind: 'segments', segments }
    : { kind: 'periodic', periodMs: numeric(period), segments })
  if (!parsed.success) return null
  const horizon = parsed.data.kind === 'periodic' ? parsed.data.periodMs : durationMs
  return parsed.data.segments.some(segment => segment.endMs > horizon) ? null : parsed.data
}

export function WorkloadForm({ input, onApply, onEdit }: { input: RunInput; onApply: (profile: TrafficProfile) => void; onEdit: () => void }) {
  const profile = input.traffic.profile
  const [intervals, setIntervals] = useState<Interval[]>(() => profile.segments.map((segment, id) => ({
    id,
    values: {
      startMs: String(segment.startMs), endMs: String(segment.endMs),
      startRps: String(segment.startRps), endRps: String(segment.endRps),
    },
  })))
  const [nextId, setNextId] = useState(profile.segments.length)
  const [periodic, setPeriodic] = useState(profile.kind === 'periodic')
  const [periodMs, setPeriodMs] = useState(String(profile.kind === 'periodic' ? profile.periodMs : input.durationMs))
  const [message, setMessage] = useState('')
  const preview = readProfile(intervals, periodic ? periodMs : null, input.durationMs)
  const appliedArrivals = offeredInWindow(profile, 0, input.durationMs)
  const previewArrivals = preview && offeredInWindow(preview, 0, input.durationMs)

  function markEdited() {
    onEdit()
    setMessage('Apply workload to use these edits.')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!preview) {
      setMessage('Use ordered, non-overlapping intervals within the workload duration or repeat period. Each end must follow its start.')
      return
    }
    onApply(preview)
    setMessage('Applied workload.')
  }

  return <form className="editor-fields" onChange={markEdited} onSubmit={submit} aria-label="Traffic workload">
    <p>Run duration {format.format(input.durationMs / 1000)} s. Equal rates produce steady traffic. Different rates make a ramp. Gaps send zero requests.</p>
    <dl className="workload-preview" aria-label="Workload arrival totals">
      <div><dt>Applied arrivals</dt><dd>{format.format(appliedArrivals)} requests</dd></div>
      <div><dt>Draft arrivals</dt><dd>{previewArrivals === null ? 'Check intervals' : format.format(previewArrivals) + ' requests'}</dd></div>
    </dl>
    <label><input type="checkbox" checked={periodic} onChange={event => setPeriodic(event.target.checked)} /> Repeat workload</label>
    {periodic && <label>Repeat period (ms)<input name="periodMs" type="number" required min={1}
      max={Number.MAX_SAFE_INTEGER} value={periodMs} onChange={event => setPeriodMs(event.target.value)} /></label>}
    {intervals.map(({ id, values }, index) => <fieldset key={id} className="workload-interval">
      <legend>Interval {index + 1}</legend>
      {fields.map(([field, label]) => <label key={field}>{label}<input name={id + '-' + field}
        type="number" required min={0} max={field.endsWith('Rps') ? 1_000_000 : Number.MAX_SAFE_INTEGER}
        step={field.endsWith('Rps') ? 'any' : 1} value={values[field]} onChange={event => {
          const value = event.target.value
          setIntervals(current => current.map(row => row.id === id
            ? { ...row, values: { ...row.values, [field]: value } }
            : row))
        }} /></label>)}
      {preview && <p className="interval-arrivals">{format.format(offeredInWindow(
        { kind: 'segments', segments: [preview.segments[index]] },
        preview.segments[index].startMs, preview.segments[index].endMs,
      ))} requests in this interval{periodic ? ' per repeat' : ''}</p>}
      <button type="button" onClick={() => {
        markEdited()
        setIntervals(current => current.filter(row => row.id !== id))
      }}>Remove interval {index + 1}</button>
    </fieldset>)}
    <button type="button" disabled={intervals.length >= 1024 - input.failures.length - input.traffic.classes.length} onClick={() => {
      markEdited()
      setIntervals(current => [...current, {
        id: nextId, values: { startMs: '0', endMs: '0', startRps: '0', endRps: '0' },
      }])
      setNextId(current => current + 1)
    }}>Add traffic interval</button>
    <button type="submit">Apply workload</button>
    <p role="status">{message}</p>
  </form>
}
