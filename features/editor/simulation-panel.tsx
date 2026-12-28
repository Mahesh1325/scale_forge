'use client'

import { Icon } from '@/components/icon'
import { Help } from '@/components/help'
import { useEffect, useMemo, useState } from 'react'
import type { RunInput, RunResult } from '@/domain/models'
import { RunController } from '@/worker/controller'
import { prepareRunInput } from './run-input'
import { SimulationTimeline, type CanvasHealth } from './simulation-timeline'
import { proposeReplica } from '@/optimization/replica'
import { Comparison, CostBreakdown } from './cost-results'
import { charts, formatSample, reading, SampleChart } from './sample-chart'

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
  const [liveSamples, setLiveSamples] = useState<RunResult['samples']>([])
  const proposal = useMemo(() => result && proposeReplica(input, result), [input, result])
  const [notice, setNotice] = useState('')
  const latest = liveSamples.at(-1)
  useEffect(() => () => controller.dispose(), [controller])

  function start(comparing = false) {
    const scenario = comparing && proposal ? proposal.input : input
    setLiveSamples([])
    try {
      const snapshot = prepareRunInput(scenario.graph, scenario)
      const runId = controller.start(snapshot, {
        onProgress(count, _runId, samples) {
          setNotice('Simulation running · ' + count + ' samples completed.')
          if (!comparing) setLiveSamples(current => [...current, ...samples])
        },
        onResult(value) {
          setActive(null)
          setLiveSamples([])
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
          setLiveSamples([])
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

  return <section id="results" tabIndex={-1} className="simulation-results" aria-label="Simulation results">
    <div className="run-bar">
      <h2><Icon name="traffic"/>Simulation results <Help topic="metrics" label="performance metrics" /></h2>
      <span><Icon name="clock" size={15}/>{input.durationMs / 1000} s · {input.stepMs} ms steps · seed {input.seed}</span>
      <button className="editor-action run-button" disabled={invalid || !!pending || !!active} onClick={() => start()}><Icon name="play" size={15} />Run simulation</button>
    {active && <button className="editor-action" onClick={() => {
      controller.cancel(active)
      setActive(null)
      setLiveSamples([])
      setNotice('Simulation cancelled.')
    }}>Cancel run</button>}
    </div>
    {invalid && <p>Resolve the <a href="#validation">graph validation errors</a> before running.</p>}
    {pending && <p>Apply your {pending} edits before running or saving. Results reflect the last applied settings.</p>}
    {!invalid && !pending && !result && !active && <p className="run-hint">Ready to simulate. Run the starter to see where traffic slows down, or set your own rates in Simulation Lab.</p>}
    <p role="status">{notice}</p>
    {active && latest && <section className="live-chart" aria-label="Live simulation samples">
      <h3>Live simulated traffic</h3>
      <SampleChart samples={liveSamples} chart={charts.traffic} faults={input.failures} />
      <p>{formatSample.format(latest.window.startMs / 1000)}–{formatSample.format(latest.window.endMs / 1000)} s ·
        {' '}{charts.traffic.series.map(series =>
          series.label + ' ' + reading(charts.traffic, series.read(latest, undefined)) + ' requests/s').join(' · ')}</p>
    </section>}
    {result && <>
      <div className="result-columns">
        <dl className="run-summary">
          {([
            ['Arrivals (full run)', result.summary.offered],
            ['Successful requests', result.summary.succeeded],
            ['Failed requests', result.summary.failed],
            ['Pending requests', result.summary.pendingAtEnd],
            ['Average successful throughput (requests/s)', result.summary.successfulPerSecond],
            ['Estimated p95 latency (ms)', result.summary.latency.p95Ms],
          ] as const).map(([label, value]) => <div key={label}>
            <dt>{label}</dt><dd>{value === null ? 'Unavailable' : number.format(value)}</dd>
          </div>)}
        </dl>
        <p className="result-scope">Over {number.format(input.durationMs / 1000)} s, the workload offered an average of {number.format(result.summary.offered * 1000 / input.durationMs)} requests/s. Arrivals equal successful, failed and pending requests combined. Pending work was still queued at the end.</p>
        <SimulationTimeline key={playbackId} result={result} nodes={input.graph.nodes} onHealth={onHealth} scheduledFaults={input.failures} />
      </div>
      <div className="result-details">
      <CostBreakdown result={result} />
      {proposal ? <div className="replica-review" id="comparison" tabIndex={-1}>
        <h3>Evaluate a second API <Help topic="cost" label="the replica recommendation" /></h3>
        <p>API {proposal.sourceId} rejected {number.format(proposal.rejected)} operations at capacity.
          {' '}The load balancer had no healthy route for {number.format(proposal.unavailable)} requests.</p>
        <p>Try an identical replica with equal routing. Compare the simulated outcomes before applying the change.</p>
        {!candidate && <button className="editor-action run-button" disabled={!!active || !!pending} onClick={() => start(true)}>Compare with replica</button>}
        {candidate && <Comparison baseline={result} candidate={candidate} proposal={proposal} disabled={!!pending || !!active} onApply={onApply} />}
      </div> : <div className="replica-review"><h3>Architecture review</h3>
        <p>Automatic comparison needs one active API behind an equal-routing balancer and evidence of capacity rejection or a lost route.</p>
        <a href="/learn#cost" target="_blank">How recommendations work ↗</a></div>}
      </div>
      <div className="model-meta"><button disabled={!!active} onClick={() => {
        setCandidate(null)
        setResult(null)
        setNotice('Simulation result cleared. Run simulation to replay the applied workload.')
      }}>Reset results</button>
      <details><summary>How to read these estimates</summary><p>{input.engineVersion} models aggregate work in {input.stepMs} ms steps.
      Latency includes queue time across steps, service and link delays. It excludes waiting inside a step and random variation.
      Pending requests remain in queues at the end. Playback speed affects only the display.</p></details></div>
    </>}
  </section>
}
