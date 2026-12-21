import { Icon } from '@/components/icon'
import type { Experiment } from './experiments'

export const labs = {
  design: 'Design Studio', traffic: 'Simulation Lab', faults: 'Chaos Lab', pricing: 'Cost & Optimization',
}
export type Lab = keyof typeof labs

export const steps: readonly [Lab, string, string, string][] = [
  ['design', 'Open the storefront', 'Select Single API and Open starter. This replaces the draft. Save first if you want to keep it.', 'design'],
  ['design', 'Trace a read', 'Select API a. The balancer sends it reads, then the database answers. Leave its 600 ops/s limit unchanged.', 'inspector'],
  ['traffic', 'Set the spike', 'Keep 300 requests/s from 0 to 20000 ms, then 900 to 60000 ms. Choose Apply workload.', 'traffic'],
  ['traffic', 'Run the model', 'Choose Run simulation. The browser computes 60 simulated seconds in a worker.', 'results'],
  ['traffic', 'Find the bottleneck', 'Select Successful throughput and node a. Press End on the slider. The API serves 600/s and holds 300 operations.', 'playback'],
  ['faults', 'Break the API', 'Select API a. Enter start 40000 ms, duration 10000 ms and 0% remaining. Schedule once, then run again.', 'faults'],
  ['faults', 'Follow recovery', 'Select Successful throughput. Open Fault events. Jump to 40 s and 50 s. The only API stops and returns at 600/s.', 'playback'],
  ['pricing', 'Try a replica', 'Choose Compare with replica. A separate run uses identical traffic and faults. Your original design stays on the canvas.', 'comparison'],
  ['pricing', 'Read the bill', 'Find Monthly estimate. The second provisioned API adds $20 per month, including its idle time.', 'comparison'],
  ['pricing', 'Make a decision', 'Compare successes and failures. If the trade-off works, apply the replica and rerun. Save design replaces the browser’s one saved copy.', 'comparison'],
]

export function Walkthrough({ index, move }: { index: number; move: (index: number) => void }) {
  const [, title, copy, target] = steps[index]
  return <section id="walkthrough" tabIndex={-1} className="guide" aria-label="Storefront tour">
    <div aria-live="polite"><span className="eyebrow">Step {index + 1} / {steps.length}</span>
      <strong>{title}</strong><p>{copy}</p></div>
    <div className="actions">
      <button onClick={() => {
        const item = document.getElementById(target) ?? document.getElementById('results')
        item?.focus()
        item?.scrollIntoView({ block: 'nearest' })
      }}>Show me</button>
      <button disabled={!index} onClick={() => move(index - 1)}>Back</button>
      <button className="primary" onClick={() => move(index + 1)}>{index === steps.length - 1 ? 'Finish' : 'Next'}</button>
      <button aria-label="Skip tour" onClick={() => move(-1)}><Icon name="close" /></button>
    </div>
  </section>
}

export function Lesson({ lesson, close }: { lesson: Experiment; close: () => void }) {
  return <section className="guide" aria-label="Experiment">
    <div><span className="eyebrow">Experiment</span><strong>{lesson.title}</strong>
      <p>{lesson.task}</p><details><summary>Prediction and question</summary>
        <p>With the original settings, expect {lesson.expected}</p><p>{lesson.question}</p>
      </details>
    </div><button onClick={close}>End lesson</button>
  </section>
}
