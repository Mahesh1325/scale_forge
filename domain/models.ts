// Serializable normalized contracts for aggregate-flow-v1.
export type TimeWindow = Readonly<{ startMs: number; endMs: number }>
export type Service = Readonly<{
  capacityOpsPerSecond: number
  queueLimitOps: number
  serviceDelayMs?: number
  outageQueuePolicy: 'drop' | 'retain' | 'retainAndAdmit'
}>
export type Node = Readonly<{ id: string; service: Service } & (
  | { kind: 'api'; responseTerminal: boolean }
  | { kind: 'loadBalancer'; routing: 'equal' | 'weighted' | 'capacityAware' }
  | { kind: 'cache'; hitRatio: number }
  | { kind: 'database'; responseTerminal: boolean; connections?: Readonly<{ maxConnections: number; holdSeconds: number }> }
)>
export type Edge = Readonly<{ id: string; sourceId: string; targetId: string; networkDelayMs: number } & (
  | { role: 'next' | 'cacheMiss' | 'cacheWrite' | 'cacheBypass' }
  | { role: 'balance'; weight?: number }
)>
export type Graph = Readonly<{ ingressNodeId: string; nodes: readonly Node[]; edges: readonly Edge[] }>
type Segment = TimeWindow & Readonly<{ startRps: number; endRps: number }>
export type TrafficProfile = Readonly<{ segments: readonly Segment[] } & (
  | { kind: 'segments' } | { kind: 'periodic'; periodMs: number }
)>
export type Failure = Readonly<{ id: string; nodeId: string; slotId?: string; startMs: number; durationMs: number; factor: number }>
export type Traffic = Readonly<{
  profile: TrafficProfile
  classes: readonly Readonly<{ id: string; operation: 'read' | 'write'; fraction: number }>[]
}>
export const cloudProviders = ['aws', 'azure', 'google'] as const
export type CloudSource = Readonly<{ provider: typeof cloudProviders[number]; fetchedAt: string }>
export type Pricing = Readonly<{
  catalogVersion: string
  source?: CloudSource
  rates: readonly Readonly<{ key: string; usdPerBundle: string; bundleSize: string; unit: string }>[]
  meters: readonly Readonly<{ resourceId: string; rateKey: string; quantityPerUnit: string
    trigger: 'provisionedHour' | 'provisionedMonth' | 'traversal' | 'admitted' | 'processed' | 'enqueued' }>[]
}>
export type RunInput = Readonly<{
  schemaVersion: 1; engineVersion: string; stepMs: number; durationMs: number; seed: number
  graph: Graph; traffic: Traffic; failures: readonly Failure[]; pricing: Pricing
  settings: Readonly<{ maxSamples: number; measurementWindows: readonly TimeWindow[]
    healthThresholds: Readonly<{ warningUtilization: number; saturationUtilization: number; warningOccupancy: number; latencyBudgetMs?: number }> }>
}>
export type NodeMetrics = Readonly<{
  nodeId: string; offeredOps: number; admittedOps: number; processedOps: number; rejectedOps: number
  lostOps: number; backlogOps: number; queueGrowthOps: number; serviceBudgetOps: number
  utilization: number; offeredRatio: number | null; queueTailMs: number | null
  stageStatus: 'available' | 'degraded' | 'outage' | 'zeroCapacity'; reasonCounts: Readonly<Record<string, number>>
  cacheHits?: number
}>
type Latency = Readonly<{ covered: number } & (
  | { status: 'modeled'; meanMs: number; p95Ms: number }
  | { status: 'noSuccesses' | 'unavailable'; meanMs: null; p95Ms: null }
)>
export type SystemMetrics = Readonly<{
  offered: number; succeeded: number; failed: number; pendingAtEnd: number; acknowledged: number
  asyncCompleted: number; asyncLost: number; asyncPendingAtEnd: number; successfulPerSecond: number; latency: Latency
}>
export type Cost = Readonly<{
  source?: CloudSource
  status: 'complete' | 'incomplete'; catalogVersion: string; currency: 'USD'; missingRateKeys: readonly string[]
  lines: readonly Readonly<{ resourceId?: string; rateKey: string; quantity: string; unit: string; horizonCents: string | null; projectedMonthlyCents: string | null }>[]
  horizonCents: string | null; projectedHourlyCents: string | null; projectedMonthlyCents: string | null
  costPerSuccessUsd: string | null; costPerSuccessStatus: 'available' | 'noSuccesses' | 'incomplete'
}>
export type RunResult = Readonly<{
  summary: SystemMetrics; nodeSummaries: readonly NodeMetrics[]; cost: Cost
  samples: readonly Readonly<{
    window: TimeWindow; system: SystemMetrics; nodes: readonly NodeMetrics[]
    interval?: Readonly<{ offered: number; succeeded: number; failed: number; latency: Latency }>
  }>[]
  events: readonly Readonly<{ atMs: number; nodeId: string; kind: 'outage' | 'degradation' | 'recovery' | 'health'; reason: string }>[]
  bottlenecks: readonly Readonly<{ nodeId: string; window: TimeWindow; state: 'healthy' | 'warning' | 'saturated' | 'overloaded' | 'offline'
    reasons: readonly string[]; signals: NodeMetrics }>[]
}>
