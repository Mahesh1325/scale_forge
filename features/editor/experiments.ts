import { defaultPrices, monthlyPricing } from '../../cost/provisioned.ts'
import type { RunInput } from '../../domain/models.ts'
import single from '../../domain/single-api.json' with { type: 'json' }
import replicated from '../../domain/replicated-api.json' with { type: 'json' }
import { templateSchema } from '../../domain/decode.ts'
import { starterInput } from '../../domain/starter.ts'

export const experiments = [
  { id: 'saturation', title: 'Server saturation', replicated: false, outage: false,
    task: 'Find the first bottleneck. Run, choose Successful throughput and scrub to 30 s.',
    expected: '600/s and 300 queued at a. The spike adds 300 excess operations every second, filling the buffer in one second.',
    question: 'If capacity rises to 750/s, how long will the same buffer last?' },
  { id: 'balance', title: 'Load balancing', replicated: true, outage: false,
    task: 'Check whether the balancer splits work evenly. Run and inspect both APIs at 35 s.',
    expected: 'Each processes 450/s at 75% utilization. Together they complete all 42,000 requests because the shared database also has room.',
    question: 'What if the shared database could serve only 700/s?' },
  { id: 'outage', title: 'Infrastructure outage', replicated: false, outage: true,
    task: 'Locate lost service. Run, select Successful throughput and jump between the two fault events.',
    expected: '0/s at 40 s, then 600/s from 50 s. The balancer loses its only route. Recovery accepts new work without replaying failures.',
    question: 'How would 50% remaining capacity change the outage window?' },
  { id: 'replica', title: 'Single API versus replica', replicated: false, outage: true,
    task: 'Measure restored service. Run, then choose Compare with replica. Inspect the fault rows before applying.',
    expected: '24,000 vs 39,300 successes. The surviving API serves 600/s during the outage, but cannot absorb all 900/s.',
    question: 'Why does throughput briefly reach 1,050/s when a returns?' },
  { id: 'tradeoff', title: 'Cost versus reliability', replicated: false, outage: true,
    task: 'Price the extra capacity. Run and compare with the API price set to $25 per month.',
    expected: '$65 vs $90 per month. A provisioned replica adds $25, even when idle. Its effect on successful requests is independent of price.',
    question: 'Would a second API help during a shared database outage?' },
  { id: 'replay', title: 'Deterministic replay', replicated: true, outage: true,
    task: 'Check repeatability. Run, note counts and event times, reset results and run again without editing.',
    expected: 'Both runs give 39,300 successful, 2,700 failed and zero pending. The same route rules and fault boundaries apply at each step.',
    question: 'Would dragging API b change the counts? Which inputs would?' },
] as const
export type Experiment = typeof experiments[number]

// Pin lessons to their tested fixtures even if the public starters change.
export function experimentInput(lesson: Experiment): RunInput {
  const graph = templateSchema.parse(lesson.replicated ? replicated : single).graph
  const draft = starterInput(graph)
  return {
    ...draft,
    failures: lesson.outage ? [{ id: 'lesson-outage', nodeId: 'a', startMs: 40000, durationMs: 10000, factor: 0 }] : [],
    pricing: lesson.id === 'tradeoff' ? monthlyPricing(graph, { ...defaultPrices, api: '25.00' }) : draft.pricing,
  }
}
