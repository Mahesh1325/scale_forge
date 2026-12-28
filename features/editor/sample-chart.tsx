import { useMemo } from 'react'
import type { Failure, NodeMetrics, RunResult } from '@/domain/models'

export type Sample = RunResult['samples'][number]
type ReadMetric = (sample: Sample, node: NodeMetrics | undefined) => number | null
type Series = Readonly<{ label: string; read: ReadMetric }>
type Chart = Readonly<{
  label: string
  unit: string
  series: readonly Series[]
  ceiling?: number
  stateLabels?: readonly string[]
}>

const inbound: Series = {
  label: 'Incoming',
  read: sample => sample.interval ? sample.interval.offered * 1000 / (sample.window.endMs - sample.window.startMs) : null,
}
const successfulRate: Series = {
  label: 'Successful',
  read: sample => sample.interval ? sample.interval.succeeded * 1000 / (sample.window.endMs - sample.window.startMs) : null,
}
const failed: Series = { label: 'Failed', read: sample => sample.interval?.failed ?? null }
const states = ['Outage', 'Zero capacity', 'Degraded', 'Available']
const serviceState = { outage: 0, zeroCapacity: 1, degraded: 2, available: 3 }

export const charts = {
  traffic: { label: 'Incoming vs successful traffic', unit: 'requests/s', series: [inbound, successfulRate] },
  offered: { label: 'Offered load', unit: 'requests/s', series: [inbound] },
  throughput: { label: 'Successful throughput', unit: 'requests/s', series: [successfulRate] },
  outcomes: { label: 'Successful vs failed requests', unit: 'requests/interval', series: [
    { label: 'Successful', read: sample => sample.interval?.succeeded ?? null }, failed,
  ] },
  failed: { label: 'Failed requests', unit: 'requests/interval', series: [failed] },
  pending: { label: 'Pending requests', unit: 'requests', series: [
    { label: 'Pending', read: sample => sample.system.pendingAtEnd },
  ] },
  latency: { label: 'Estimated p95 latency', unit: 'ms', series: [
    { label: 'Estimated p95', read: sample => sample.interval?.latency.p95Ms ?? null },
  ] },
  mean: { label: 'Mean modeled latency', unit: 'ms', series: [
    { label: 'Modeled mean', read: sample => sample.interval?.latency.meanMs ?? null },
  ] },
  utilization: { label: 'Node utilization', unit: '%', ceiling: 100, series: [
    { label: 'Utilization', read: (_, node) => node ? node.utilization * 100 : null },
  ] },
  backlog: { label: 'Node queue depth', unit: 'operations', series: [
    { label: 'Queued', read: (_, node) => node?.backlogOps ?? null },
  ] },
  rejected: { label: 'Node rejections', unit: 'operations/interval', series: [
    { label: 'Rejected', read: (_, node) => node?.rejectedOps ?? null },
  ] },
  database: { label: 'Database workload', unit: 'operations/interval', series: [
    { label: 'Offered to database', read: (_, node) => node?.offeredOps ?? null },
    { label: 'Processed by database', read: (_, node) => node?.processedOps ?? null },
  ] },
  cache: { label: 'Cache hits vs misses', unit: 'lookups/interval', series: [
    { label: 'Hits', read: (_, node) => node?.cacheHits ?? null },
    { label: 'Misses', read: (_, node) => node?.cacheHits === undefined ? null : Math.max(0, node.processedOps - node.cacheHits) },
  ] },
  hits: { label: 'Cache hit rate', unit: '%', ceiling: 100, series: [
    { label: 'Hits among processed lookups', read: (_, node) =>
      node?.cacheHits !== undefined && node.processedOps > 0 ? 100 * node.cacheHits / node.processedOps : null },
  ] },
  availability: { label: 'Node service state', unit: 'status', ceiling: 3, stateLabels: states, series: [
    { label: 'Service state', read: (_, node) => node ? serviceState[node.stageStatus] : null },
  ] },
} satisfies Record<string, Chart>

export type ChartMetric = keyof typeof charts
export const chartGroups: ReadonlyArray<readonly [string, readonly ChartMetric[]]> = [
  ['Traffic', ['traffic', 'offered', 'throughput', 'outcomes', 'failed', 'pending']],
  ['Performance', ['latency', 'mean']],
  ['Resources', ['utilization', 'backlog', 'rejected', 'database', 'cache', 'hits']],
  ['Reliability', ['availability']],
]
export const formatSample = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
export function reading(chart: Chart, value: number | null): string {
  if (value === null) return 'Unavailable'
  return chart.stateLabels?.[value] ?? formatSample.format(value)
}

export function SampleChart({ samples, chart, nodeId, cursorMs, faults = [], onSeek }: {
  samples: RunResult['samples']
  chart: Chart
  nodeId?: string
  cursorMs?: number
  faults?: readonly Failure[]
  onSeek?: (timeMs: number) => void
}) {
  const startMs = samples[0]?.window.startMs ?? 0
  const endMs = samples.at(-1)?.window.endMs ?? 1
  const durationMs = endMs - startMs
  const data = useMemo(() => {
    const values = chart.series.map(series => samples.map(sample =>
      series.read(sample, sample.nodes.find(node => node.nodeId === nodeId))))
    const ceiling = chart.ceiling ?? Math.max(1, ...values.flatMap(line => line.map(value => value ?? 0)))
    const x = (ms: number) => 300 * (ms - startMs) / durationMs
    const lines = values.map(line => line.map((value, index) => {
      if (value === null) return ''
      const y = 94 - 88 * value / ceiling
      const start = index === 0 || line[index - 1] === null ? 'M' + x(samples[index].window.startMs) + ',' + y : 'V' + y
      return start + 'H' + x(samples[index].window.endMs)
    }).filter(Boolean).join(' '))
    return { lines, x, ceiling }
  }, [chart, durationMs, nodeId, samples, startMs])
  const ticks = chart.stateLabels
    ? [...chart.stateLabels].reverse()
    : [data.ceiling, data.ceiling / 2, 0].map(value => formatSample.format(value))
  return <div className="sample-chart">
    <div className="chart-legend">
      {chart.series.map(({ label }, index) => <span key={label} className={'chart-key series-' + index}>{label}</span>)}
      <span className="chart-unit">{chart.unit}</span>
    </div>
    <div className="chart-grid">
      <div className="chart-y" aria-hidden="true">{ticks.map((tick, index) => <span key={index}>{tick}</span>)}</div>
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true" className="simulation-plot"
        onPointerDown={onSeek ? event => {
          const bounds = event.currentTarget.getBoundingClientRect()
          if (bounds.width > 0) onSeek(startMs + durationMs * (event.clientX - bounds.left) / bounds.width)
        } : undefined}>
        {ticks.map((_, index) => {
          const y = 6 + 88 * index / (ticks.length - 1)
          return <line key={index} x1="0" x2="300" y1={y} y2={y} stroke="var(--edge)" opacity=".35" />
        })}
        {faults.map(fault => {
          const from = Math.max(startMs, fault.startMs)
          const to = Math.min(endMs, fault.startMs + fault.durationMs)
          return to > from && <rect key={fault.id} x={data.x(from)} y="0" width={data.x(to) - data.x(from)}
            height="100" fill="var(--fail)" opacity=".18" />
        })}
        {data.lines.map((path, index) => <path key={index} d={path} className={'series-' + index}
          fill="none" stroke="currentColor" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />)}
        {cursorMs !== undefined && <line x1={data.x(cursorMs)} x2={data.x(cursorMs)} y1="0" y2="100"
          stroke="var(--ink)" vectorEffect="non-scaling-stroke" opacity=".8" />}
      </svg>
      <div className="ticks">{[0, 1, 2, 3, 4].map(index => <span key={index}>
        {formatSample.format((startMs + durationMs * index / 4) / 1000)} s
      </span>)}</div>
    </div>
    {data.lines.every(line => !line) && <p>No samples are available for this metric in the selected window.</p>}
  </div>
}
