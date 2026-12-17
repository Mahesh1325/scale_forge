'use client'

import { useEffect, useState } from 'react'
import type { RunInput, RunResult } from '@/domain/models'
import { RunController } from '@/worker/controller'
import { prepareRunInput } from './run-input'
import { SimulationTimeline, type CanvasHealth } from './simulation-timeline'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

export function SimulationPanel({ input, invalid, onHealth }: {
  input: RunInput; invalid: boolean; onHealth: (health: CanvasHealth | undefined) => void
}) {
  const [controller] = useState(() => new RunController())
  const [active, setActive] = useState<string | null>(null)
  const [result, setResult] = useState<RunResult | null>(null)
  const [notice, setNotice] = useState('')
  useEffect(() => () => controller.dispose(), [controller])

  function start() {
    onHealth(undefined)
    setResult(null)
    try {
      const snapshot = prepareRunInput(input.graph, input)
      const runId = controller.start(snapshot, {
        onProgress(samples) { setNotice('Simulation running · ' + samples + ' samples completed.') },
        onResult(value) {
          setActive(null)
          setResult(value)
          setNotice('Simulation completed.')
        },
        onError(error) {
          setActive(null)
          setNotice(error.message)
        },
      })
      setActive(runId)
      setNotice('Simulation running…')
    } catch (error) {
      setActive(null)
      setNotice(error instanceof Error ? error.message : 'Could not start simulation.')
    }
  }

  return <section aria-label="Simulation results">
    <h2>Simulation results</h2>
    <button className="editor-action" disabled={invalid || !!active} onClick={start}>Run simulation</button>
    {active && <button className="editor-action" onClick={() => {
      controller.cancel(active)
      setActive(null)
      setNotice('Simulation cancelled.')
    }}>Cancel run</button>}
    <p role="status">{notice}</p>
    {result && <>
      <button className="editor-action" onClick={() => {
        setResult(null)
        setNotice('Simulation result cleared. Run simulation to replay the applied workload.')
      }}>Reset results</button>
      <p>Modeled over {input.durationMs / 1000} s · seed {input.seed}</p>
      <dl className="run-summary">
        {([
          ['Offered requests', result.summary.offered],
          ['Successful requests', result.summary.succeeded],
          ['Failed requests', result.summary.failed],
          ['Pending requests', result.summary.pendingAtEnd],
          ['Throughput (requests/s)', result.summary.successfulPerSecond],
          ['Estimated p95 latency (ms)', result.summary.latency.p95Ms],
        ] as const).map(([label, value]) => <div key={label}>
          <dt>{label}</dt><dd>{value === null ? 'Unavailable' : number.format(value)}</dd>
        </div>)}
      </dl>
      <SimulationTimeline result={result} onHealth={onHealth} scheduledFaults={input.failures} />
    </>}
  </section>
}
