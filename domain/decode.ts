import { z } from 'zod'
import type { Graph, RunInput, RunResult } from './models'

const id = z.string().min(1).max(256)
const positive = z.number().positive()
const mass = z.number().nonnegative()
const ratio = mass.max(1)
const ms = z.int().nonnegative()
const window = z.object({ startMs: ms, endMs: ms }).refine(w => w.endMs > w.startMs)
const service = z.object({capacityOpsPerSecond: mass.max(1e6), queueLimitOps: mass.max(1e7),
  serviceDelayMs: mass.optional(), outageQueuePolicy: z.enum(['drop','retain','retainAndAdmit'])})
const base = z.object({id, service})
const node = z.discriminatedUnion('kind', [
  base.extend({kind:z.literal('api'),responseTerminal:z.boolean()}),
  base.extend({kind:z.literal('database'),responseTerminal:z.boolean(),connections:z.object({maxConnections:z.int().positive(),holdSeconds:positive}).optional()}),
  base.extend({kind:z.literal('cache'),hitRatio:ratio}),
  base.extend({kind:z.literal('loadBalancer'),routing:z.enum(['equal','weighted','capacityAware'])}),
])
const edge = z.object({id,sourceId:id,targetId:id,networkDelayMs:mass})
export const graphSchema = z.object({ingressNodeId:id,nodes:z.array(node).min(1).max(64),
  edges:z.array(z.union([edge.extend({role:z.literal('balance'),weight:positive.optional()}),
    edge.extend({role:z.enum(['next','cacheMiss','cacheBypass','cacheWrite'])})])).max(128)
}).refine(g => {
  const nodes = new Map(g.nodes.map(n => [n.id,n]))
  if (nodes.size !== g.nodes.length || !nodes.has(g.ingressNodeId) || new Set(g.edges.map(e=>e.id)).size !== g.edges.length) return false
  if (g.edges.some(e=>!nodes.has(e.sourceId)||!nodes.has(e.targetId))) return false
  const done = new Set<string>(), visiting = new Set<string>()
  function visit(key:string):boolean {
    if (visiting.has(key)) return false
    if (done.has(key)) return true
    visiting.add(key)
    const n = nodes.get(key)!
    const edges = g.edges.filter(e=>e.sourceId===key)
    if (n.kind==='loadBalancer' && (!edges.length || edges.some(e=>e.role!=='balance'))) return false
    if (n.kind==='cache' && (edges.filter(e=>e.role==='cacheMiss').length!==1 || edges.some(e=>!e.role.startsWith('cache')) || new Set(edges.map(e=>e.role)).size !== edges.length)) return false
    if ((n.kind==='api'||n.kind==='database') && (n.responseTerminal ? edges.length>0 : edges.length!==1 || edges[0].role!=='next')) return false
    if (!edges.every(e=>visit(e.targetId))) return false
    visiting.delete(key)
    done.add(key)
    return true
  }
  return visit(g.ingressNodeId) && done.size===nodes.size
}, 'Invalid topology') satisfies z.ZodType<Graph>
export const templateSchema = z.object({slug: z.string(), schema_version: z.literal(1), graph: graphSchema})
const segment = z.object({startMs:ms,endMs:ms,startRps:mass.max(1e6),endRps:mass.max(1e6)}).refine(s=>s.endMs>s.startMs)
const segments = z.array(segment).max(1024).refine(a=>a.every((s,i)=>i===0 || a[i-1].endMs<=s.startMs))
const decimal = z.string().regex(/^\d+(\.\d+)?$/)
const cents = z.string().regex(/^\d+$/).nullable()
const settings = z.object({maxSamples:z.int().min(1).max(600),measurementWindows:z.array(window).max(16),
  healthThresholds:z.object({warningUtilization:ratio,saturationUtilization:ratio,warningOccupancy:ratio,latencyBudgetMs:mass.optional()})
    .refine(t=>t.warningUtilization<=t.saturationUtilization)})
export const inputSchema = z.object({schemaVersion:z.literal(1),engineVersion:z.literal('aggregate-flow-v1'),stepMs:z.int().min(10).max(1000),
  durationMs:z.int().min(1).max(600000),seed:z.int().min(0).max(4294967295), graph:graphSchema,
  traffic:z.object({profile:z.discriminatedUnion('kind',[z.object({kind:z.literal('segments'),segments}),z.object({kind:z.literal('periodic'),segments,periodMs:z.int().positive()})]),
    classes:z.array(z.object({id,operation:z.enum(['read','write']),fraction:ratio})).min(1).max(1024)}),
  failures:z.array(z.object({id,nodeId:id,slotId:id.optional(),startMs:ms,durationMs:z.int().positive(),factor:ratio})).max(1024),settings,
  pricing:z.object({catalogVersion:id,rates:z.array(z.object({key:id,usdPerBundle:decimal,bundleSize:decimal.refine(s=>/[1-9]/.test(s)),unit:id})),
    meters:z.array(z.object({resourceId:id,rateKey:id,quantityPerUnit:decimal,trigger:z.enum(['provisionedHour','provisionedMonth','traversal','admitted','processed','enqueued'])}))})
}).refine(v=>{
  const aligned=(t:number)=>t===v.durationMs || t%v.stepMs===0
  const {classes,profile}=v.traffic
  return v.durationMs<=12000*v.stepMs && Math.abs(classes.reduce((s,c)=>s+c.fraction,0)-1)<1e-12 &&
    new Set(classes.map(c=>c.id)).size===classes.length && new Set(v.failures.map(f=>f.id)).size===v.failures.length &&
    profile.segments.every(s=>s.endMs<=(profile.kind==='periodic'?profile.periodMs:v.durationMs)) &&
    v.settings.measurementWindows.every(w=>aligned(w.startMs)&&aligned(w.endMs)&&w.endMs<=v.durationMs) &&
    v.failures.every(f=>v.graph.nodes.some(n=>n.id===f.nodeId)&&aligned(f.startMs)&&aligned(f.startMs+f.durationMs)&&f.startMs+f.durationMs<=v.durationMs)
},'Invalid simulation settings') satisfies z.ZodType<RunInput>

const metrics=z.object({nodeId:id,offeredOps:mass,admittedOps:mass,processedOps:mass,rejectedOps:mass,lostOps:mass,backlogOps:mass,
  queueGrowthOps:z.number(),serviceBudgetOps:mass,utilization:ratio,offeredRatio:mass.nullable(),queueTailMs:mass.nullable(),
  stageStatus:z.enum(['available','degraded','outage','zeroCapacity']),
  // JSONB can reorder map keys. Normalize this open-ended map on both sides of run replay.
  reasonCounts:z.record(id,mass).transform(counts =>
    Object.fromEntries(Object.keys(counts).sort().map(reason => [reason, counts[reason]])))})
const system=z.object({offered:mass,succeeded:mass,failed:mass,pendingAtEnd:mass,acknowledged:mass,asyncCompleted:mass,asyncLost:mass,
  asyncPendingAtEnd:mass,successfulPerSecond:mass,latency:z.discriminatedUnion('status',[
    z.object({status:z.literal('modeled'),covered:mass,meanMs:mass,p95Ms:mass}),
    z.object({status:z.enum(['noSuccesses','unavailable']),covered:mass,meanMs:z.null(),p95Ms:z.null()})])
}).refine(s=>Math.abs(s.offered-s.succeeded-s.failed-s.pendingAtEnd)<=1e-12*Math.max(1,s.offered) &&
  (s.succeeded===0)===(s.latency.status==='noSuccesses'))
export const resultSchema=z.object({summary:system,nodeSummaries:z.array(metrics).max(64),
  samples:z.array(z.object({window,system,nodes:z.array(metrics).max(64)})).max(600),
  events:z.array(z.object({atMs:ms,nodeId:id,kind:z.enum(['outage','degradation','recovery','health']),reason:id})).max(10000),
  bottlenecks:z.array(z.object({nodeId:id,window,state:z.enum(['healthy','warning','saturated','overloaded','offline']),reasons:z.array(id),signals:metrics})),
  cost:z.object({status:z.enum(['complete','incomplete']),catalogVersion:id,currency:z.literal('USD'),missingRateKeys:z.array(id),
    lines:z.array(z.object({rateKey:id,quantity:decimal,unit:id,horizonCents:cents,projectedMonthlyCents:cents})),
    horizonCents:cents,projectedHourlyCents:cents,projectedMonthlyCents:cents,costPerSuccessUsd:decimal.nullable(),
    costPerSuccessStatus:z.enum(['available','noSuccesses','incomplete'])})
}) satisfies z.ZodType<RunResult>
