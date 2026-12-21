'use client'

import { type FormEvent, useState } from 'react'
import { nodeSchema } from '@/domain/decode'
import type { Node } from '@/domain/models'

const inputStyle = 'block w-full rounded border border-[var(--line)] bg-[var(--panel)] px-2 py-1'

const labels: Record<string, string> = {
  capacityOpsPerSecond: 'Capacity (ops/s)',
  queueLimitOps: 'Queue limit (ops)',
  serviceDelayMs: 'Service delay (ms)',
  outageQueuePolicy: 'Outage queue policy',
  hitRatio: 'Cache hit ratio',
  routing: 'Routing policy',
  maxConnections: 'Maximum connections',
  holdSeconds: 'Connection hold time (s)',
}

function NumberField({ name, defaultValue, min = 0, max, step = 'any' }: {
  name: keyof typeof labels; defaultValue?: number; min?: number; max?: number; step?: number | 'any'
}) {
  return <label className="block">
    {labels[name]}
    <input className={inputStyle} type="number" name={name} min={min} max={max} step={step} defaultValue={defaultValue} />
  </label>
}

export function NodeInspector({ node, onChange }: { node: Node; onChange: (node: Node) => void }) {
  return <NodeInspectorForm key={JSON.stringify(node)} node={node} onChange={onChange} />
}

function NodeInspectorForm({ node, onChange }: { node: Node; onChange: (node: Node) => void }) {
  const [errors, setErrors] = useState<string[]>([])
  const service = node.service
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const numeric = (name: string) => {
      const value = form.get(name)
      return typeof value === 'string' && value !== '' ? Number(value) : undefined
    }
    const properties = {
      capacityOpsPerSecond: numeric('capacityOpsPerSecond'),
      queueLimitOps: numeric('queueLimitOps'),
      serviceDelayMs: numeric('serviceDelayMs'),
      outageQueuePolicy: form.get('outageQueuePolicy'),
    }
    const maxConnections = numeric('maxConnections')
    const holdSeconds = numeric('holdSeconds')
    const connections = maxConnections === undefined && holdSeconds === undefined ? undefined : { maxConnections, holdSeconds }
    const fields = {
      id: node.id,
      kind: node.kind,
      service: properties,
      responseTerminal: form.has('responseTerminal'),
      routing: form.get('routing'),
      hitRatio: numeric('hitRatio'),
      connections,
    }
    const parsed = nodeSchema.safeParse(fields)
    if (!parsed.success) {
      setErrors(parsed.error.issues.map(issue => {
        const field = String(issue.path.at(-1))
        return `${labels[field] ?? field}. ${issue.message}`
      }))
      return
    }
    setErrors([])
    onChange(parsed.data)
  }
  return <form className="grid gap-2 text-sm" onSubmit={submit} noValidate>
      <NumberField name="capacityOpsPerSecond" defaultValue={service.capacityOpsPerSecond} max={1e6} />
      <NumberField name="queueLimitOps" defaultValue={service.queueLimitOps} max={1e7} />
      <NumberField name="serviceDelayMs" defaultValue={service.serviceDelayMs} />
      <label>
        {labels.outageQueuePolicy}
        <select className={inputStyle} name="outageQueuePolicy" defaultValue={service.outageQueuePolicy}>
          <option value="drop">Drop queued work</option>
          <option value="retain">Retain queued work</option>
          <option value="retainAndAdmit">Retain and admit</option>
        </select>
      </label>
      {node.kind === 'loadBalancer' && <label>
        {labels.routing}
        <select className={inputStyle} name="routing" defaultValue={node.routing}>
          <option value="equal">Equal</option>
          <option value="weighted">Weighted</option>
          <option value="capacityAware">Capacity aware</option>
        </select>
      </label>}
      {node.kind === 'cache' && <NumberField name="hitRatio" defaultValue={node.hitRatio} max={1} />}
      {(node.kind === 'api' || node.kind === 'database') && <label className="flex items-center gap-2">
        <input type="checkbox" name="responseTerminal" defaultChecked={node.responseTerminal} />
        Response terminal
      </label>}
      {node.kind === 'database' && <>
        <NumberField name="maxConnections" defaultValue={node.connections?.maxConnections} min={1} step={1} />
        <NumberField name="holdSeconds" defaultValue={node.connections?.holdSeconds} />
      </>}
      {errors.length > 0 && <ul role="alert" className="list-disc pl-4">
        {errors.map(error => <li key={error}>{error}</li>)}
      </ul>}
      <button className="nav-launch justify-self-start" type="submit">Apply changes</button>
  </form>
}
