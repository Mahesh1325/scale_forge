import type { Cost, RunInput, RunResult } from '@/domain/models'
import type { ReplicaProposal } from '@/optimization/replica'
import { cloudPlans } from '@/cost/cloud-quotes'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
function money(cents: string | null) {
  if (cents === null) return 'Incomplete'
  const digits = cents.padStart(3, '0')
  return '$' + digits.slice(0, -2) + '.' + digits.slice(-2)
}

function perRequest(cost: Cost) {
  if (cost.costPerSuccessUsd === null) return cost.costPerSuccessStatus === 'noSuccesses' ? 'No successes' : 'Incomplete'
  return '$' + cost.costPerSuccessUsd.replace(/0+$/, '').replace(/\.$/, '')
}

export function CostBreakdown({ result }: { result: RunResult }) {
  const { cost } = result
  const plan = cost.source && cloudPlans[cost.source.provider]
  const maximum = cost.lines.reduce((current, line) => {
    const monthly = BigInt(line.projectedMonthlyCents ?? '0')
    return monthly > current ? monthly : current
  }, 0n)
  return <div className="cost-breakdown">
    <h3>Estimated infrastructure cost</h3>
    <p>{plan ? `${plan.name} · ${plan.sku} · ${plan.region}` : 'Illustrative or manually entered rates'} · USD · 730 hours/month</p>
    {cost.source && <p>Price snapshot <time dateTime={cost.source.fetchedAt}>{cost.source.fetchedAt}</time></p>}
    <table>
      <caption>One provisioned instance per node</caption>
      <thead><tr><th>Node</th><th>Utilization</th><th>Monthly</th></tr></thead>
      <tbody>{cost.lines.map(line => {
        const metrics = result.nodeSummaries.find(node => node.nodeId === line.resourceId)
        return <tr key={line.resourceId}>
          <th scope="row">{line.resourceId} · {line.rateKey}</th>
          <td>{metrics ? number.format(metrics.utilization * 100) + '%' : '—'}</td>
          <td>{money(line.projectedMonthlyCents)}
            {maximum > 0n && line.projectedMonthlyCents !== null && <span className="cost-bar" aria-hidden="true"
              style={{ width: Number(BigInt(line.projectedMonthlyCents) * 1000n / maximum) / 10 + '%' }} />}
          </td>
        </tr>
      })}</tbody>
      <tfoot><tr><th colSpan={2}>Monthly total</th><td>{money(cost.projectedMonthlyCents)}</td></tr></tfoot>
    </table>
    {cost.missingRateKeys.length > 0 && <p>Missing monthly prices for {cost.missingRateKeys.join(', ')}. Apply prices and rerun.</p>}
    <p>Hourly {money(cost.projectedHourlyCents)} · Run {money(cost.horizonCents)}</p>
    <p>Cost per successful request {perRequest(cost)}</p>
    <p>Provisioned time includes simulated outages. {plan && 'Each node represents a self-managed VM. '}Storage, managed services, usage fees, and transfer charges are excluded. Totals sum rounded node charges.</p>
  </div>
}

function percent(result: RunResult) {
  const { offered, succeeded } = result.summary
  return offered ? number.format(100 * succeeded / offered) + '%' : 'No traffic'
}

function faultThroughput(result: RunResult, startMs: number, endMs: number) {
  const cumulative = (time: number) => time === 0 ? 0 :
    result.samples.find(sample => sample.window.endMs === time)?.system.succeeded
  const start = cumulative(startMs)
  const end = cumulative(endMs)
  return start === undefined || end === undefined ? 'Unavailable' : number.format((end - start) * 1000 / (endMs - startMs))
}

export function Comparison({ baseline, candidate, proposal, disabled, onApply }: {
  disabled: boolean
  baseline: RunResult; candidate: RunResult; proposal: ReplicaProposal; onApply: (input: RunInput) => void
}) {
  const before = baseline.cost.projectedMonthlyCents
  const after = candidate.cost.projectedMonthlyCents
  const delta = before !== null && after !== null ? BigInt(after) - BigInt(before) : null
  const compared = [{ label: 'Original', run: baseline }, { label: 'With API ' + proposal.replicaId, run: candidate }]
  const rows: [string, (result: RunResult) => string][] = [
    ['Arrivals (full run)', result => number.format(result.summary.offered)],
    ['Successful requests', result => number.format(result.summary.succeeded)],
    ['Failed requests', result => number.format(result.summary.failed)],
    ['Pending requests', result => number.format(result.summary.pendingAtEnd)],
    ['Success rate', percent],
    ['Throughput (requests/s)', result => number.format(result.summary.successfulPerSecond)],
    ['Estimated p95 (ms)', result => result.summary.latency.p95Ms === null ? 'Unavailable' : number.format(result.summary.latency.p95Ms)],
    ['Successes with modeled latency', result => number.format(result.summary.latency.covered)],
    ['Monthly estimate', result => money(result.cost.projectedMonthlyCents)],
    ['USD per success (approx.)', result => {
      const value = result.cost.costPerSuccessUsd
      return value === null ? perRequest(result.cost) : '$' + Number(value).toPrecision(3)
    }],
  ]
  for (const fault of proposal.input.failures.filter(item => item.nodeId === proposal.sourceId)) {
    const end = fault.startMs + fault.durationMs
    rows.push([`During fault ${fault.startMs}–${end} ms (requests/s)`, result => faultThroughput(result, fault.startMs, end)])
    if (end < proposal.input.durationMs) {
      const next = Math.min(end + 1000, proposal.input.durationMs)
      rows.push([`After fault ${end}–${next} ms (requests/s)`, result => faultThroughput(result, end, next)])
    }
  }
  return <div className="comparison">
    <p>Both designs receive the same {number.format(baseline.summary.offered)} arrivals over {number.format(proposal.input.durationMs / 1000)} s. Capacity and routing determine what each design completes.</p>
    {baseline.summary.offered > 0 && <figure className="comparison-chart">
      <figcaption>Share of arrivals completed</figcaption>
      {compared.map(({ label, run }) =>
        <div key={label}><span>{label}</span><span>{percent(run)}</span>
          <span className="comparison-track" aria-hidden="true"><i style={{
            width: 100 * run.summary.succeeded / run.summary.offered + '%',
          }} /></span>
        </div>
      )}
    </figure>}
    <table>
      <caption>Same workload, faults, prices and seed {proposal.input.seed}</caption>
      <thead><tr><th>Modeled result</th><th>Original</th><th>With API {proposal.replicaId}</th></tr></thead>
      <tbody>{rows.map(([label, read], index) => <tr key={index}>
        <th scope="row">{label}</th><td>{read(baseline)}</td><td>{read(candidate)}</td>
      </tr>)}</tbody>
    </table>
    <details><summary>Unit costs at model precision</summary>
      <p>Original {perRequest(baseline.cost)} · With replica {perRequest(candidate.cost)}</p>
    </details>
    <p>{delta === null ? 'Complete the pricing catalog to calculate the difference.' :
      `API ${proposal.replicaId} adds ${money(delta.toString())} per month.`}</p>
    <button className="editor-action run-button" disabled={disabled} onClick={() => onApply(proposal.input)}>Apply API replica</button>
  </div>
}
