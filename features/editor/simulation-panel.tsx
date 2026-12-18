'use client'

import { useEffect, useMemo, useState } from 'react'
import type { RunInput, RunResult } from '@/domain/models'
import { RunController } from '@/worker/controller'
import { prepareRunInput } from './run-input'
import { SimulationTimeline, type CanvasHealth } from './simulation-timeline'
import { proposeReplica } from '@/optimization/replica'
import { Comparison, CostBreakdown } from './cost-results'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

export function SimulationPanel({ input, invalid, pending, onHealth, onApply }: {
  input: RunInput; invalid: boolean; pending: string; onHealth: (health: CanvasHealth | undefined) => void
  onApply: (input: RunInput) => void
}) {
  const [controller] = useState(() => new RunController())
  const [active, setActive] = useState<string | null>(null)
  const [result, setResult] = useState<RunResult | null>(null)
  const [candidate, setCandidate] = useState<RunResult | null>(null)
  const [playbackId, setPlaybackId] = useState(0)
  const proposal = useMemo(() => result && proposeReplica(input, result), [input, result])
  const [notice, setNotice] = useState('')
  useEffect(() => () => controller.dispose(), [controller])

  function start(comparing = false) {
    const scenario = comparing && proposal ? proposal.input : input
    try {
      const snapshot = prepareRunInput(scenario.graph, scenario)
      const runId = controller.start(snapshot, {
        onProgress(samples) { setNotice('Simulation running · ' + samples + ' samples completed.') },
        onResult(value) {
          setActive(null)
          if (comparing) setCandidate(value)
          else {
            setResult(value)
            setPlaybackId(id => id + 1)
            setCandidate(null)
          }
          setNotice(comparing ? 'Replica comparison completed.' : 'Simulation completed.')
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

  return <section id="results" className="simulation-results" aria-label="Simulation results">
    <h2>Simulation results</h2>
    {invalid && <p>Resolve the <a href="#pricing">graph validation errors</a> before running.</p>}
    {pending && <p>Apply your {pending} edits before running or saving. Results reflect the last applied settings.</p>}
    {!invalid && !pending && !result && !active && <p>Run the current design to inspect throughput, queues and estimated costs.</p>}
    <button className="editor-action run-button" disabled={invalid || !!pending || !!active} onClick={() => start()}>Run simulation</button>
    {active && <button className="editor-action" onClick={() => {
      controller.cancel(active)
      setActive(null)
      setNotice('Simulation cancelled.')
    }}>Cancel run</button>}
    <p role="status">{notice}</p>
    {result && <>
      <button className="editor-action" disabled={!!active} onClick={() => {
        setCandidate(null)
        setResult(null)
        setNotice('Simulation result cleared. Run simulation to replay the applied workload.')
      }}>Reset results</button>
      <p>Modeled over {input.durationMs / 1000} s · seed {input.seed} · {input.engineVersion}</p>
      <details className="model-note"><summary>How to read these estimates</summary>
        <p>Traffic moves through bounded queues in {input.stepMs} ms steps. Latency includes retained queue time and
          modeled service and link delays for successful requests. The model excludes within-step waiting and random network variation.
          Utilization is processed work divided by available capacity. Pending work is still queued when the run ends.</p>
      </details>
      <div className="result-columns">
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
        <CostBreakdown result={result} />
        <SimulationTimeline key={playbackId} result={result} onHealth={onHealth} scheduledFaults={input.failures} />
      </div>
      {proposal && <div className="replica-review">
        <h3>Evaluate a second API</h3>
        <p>API {proposal.sourceId} rejected {number.format(proposal.rejected)} operations at capacity.
          {' '}The load balancer had no healthy route for {number.format(proposal.unavailable)} requests.</p>
        <p>Try an identical replica with equal routing. Compare the simulated outcomes before applying the change.</p>
        {!candidate && <button className="editor-action run-button" disabled={!!active || !!pending} onClick={() => start(true)}>Compare with replica</button>}
        {candidate && <Comparison baseline={result} candidate={candidate} proposal={proposal} disabled={!!pending || !!active} onApply={onApply} />}
      </div>}
    </>}
  </section>
}
