// Run against a fresh, disposable PostgreSQL database using PGlite.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const { PGlite } = await import(process.env.PGLITE_MODULE
  ? pathToFileURL(process.env.PGLITE_MODULE).href : '@electric-sql/pglite')
const db = new PGlite()
const alice = '00000000-0000-4000-8000-000000000001'
const bob = '00000000-0000-4000-8000-000000000002'
const design = '00000000-0000-4000-8000-000000000003'
const run = '00000000-0000-4000-8000-000000000004'
const query = (sql, args = []) => db.query(sql, args)
const value = async (sql, args) => Object.values((await query(sql, args)).rows[0])[0]
const denied = (sql, args, code = '42501') => assert.rejects(query(sql, args), { code })
async function identity(id) {
  await db.exec('reset role; set role authenticated')
  await query("select set_config('request.jwt.claim.sub', $1, false)", [id])
  assert.equal(await value('select current_user'), 'authenticated')
}
await db.exec(`
  create role anon;
  create role authenticated;
  create schema auth;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    'select nullif(current_setting(''request.jwt.claim.sub'',true),'''')::uuid';
  grant usage on schema public, auth to authenticated, anon;
`)
await query('insert into auth.users values ($1), ($2)', [alice, bob])
await db.exec(await readFile(new URL('../migrations/202612090001_design_history.sql', import.meta.url), 'utf8'))
await db.exec(await readFile(new URL('../migrations/202612100001_create_design.sql', import.meta.url), 'utf8'))
await db.exec('set role anon')
assert.equal(await value('select count(*) from starter_templates'), 2)
for (const table of ['architectures','architecture_versions','simulation_runs']) {
  await denied('select * from ' + table)
}
await denied("insert into architectures(name) values ('anonymous')")
await denied("delete from starter_templates")
await denied("select public.create_design($1,'fixture','{}')",[design])
await identity(alice)
await query('insert into architectures(id,name) values ($1,$2)', [design, 'Shop'])
const graph = await value("select graph from starter_templates where slug='single-api'")
const traffic = { classes: [{id:'reads',operation:'read',fraction:1}], profile: {kind:'segments',segments:[{startMs:0,endMs:100,startRps:2.5,endRps:2.5}]} }
const settings = {maxSamples:1, measurementWindows:[], healthThresholds:{warningUtilization:0.8,saturationUtilization:0.99,warningOccupancy:0.8}}
const pricing = {catalogVersion:'sample-v1',rates:[],meters:[]}
const save = `insert into architecture_versions
  (architecture_id,revision,schema_version,engine_version,step_ms,duration_ms,seed,graph,traffic,failures,settings,pricing)
  values ($1,$2,1,'aggregate-flow-v1',$3,100,42,$4,$5,'[]',$6,$7)`
const args = [design,1,100,JSON.stringify(graph),JSON.stringify(traffic),JSON.stringify(settings),JSON.stringify(pricing)]
const atomicId=crypto.randomUUID()
await denied("select public.create_design($1,'fixture','{}')",[atomicId],'23502')
assert.equal(await value('select count(*) from architectures where id=$1',[atomicId]),0)
await query("select public.create_design($1,'fixture',$2)",[atomicId,JSON.stringify({schema_version:1,engine_version:'aggregate-flow-v1',step_ms:100,duration_ms:100,seed:42,graph,traffic,settings,pricing,failures:[]})])
assert.equal(await value('select count(*) from architecture_versions where architecture_id=$1',[atomicId]),1)
await query('delete from architectures where id=$1',[atomicId])
await query(save,args)
await denied(save,args,'23505')
await denied(save,[design,2,0,...args.slice(3)],'23514')
const summary = {offered:0.25,succeeded:0,failed:0.25,pendingAtEnd:0,acknowledged:0,asyncCompleted:0,asyncLost:0,asyncPendingAtEnd:0,successfulPerSecond:0,
  latency:{status:'noSuccesses',covered:0,meanMs:null,p95Ms:null}}
const cost = {currency:'USD',status:'complete',catalogVersion:'sample-v1',lines:[],missingRateKeys:[],horizonCents:'0',projectedHourlyCents:'0',projectedMonthlyCents:'0',costPerSuccessUsd:null,costPerSuccessStatus:'noSuccesses'}
const result = {summary,cost,bottlenecks:[],events:[],nodeSummaries:[],samples:[]}
const finish = 'insert into simulation_runs(id,architecture_id,revision,result) values ($1,$2,1,$3)'
await query(finish,[run,design,JSON.stringify(result)])
await denied(finish,[run,design,JSON.stringify(result)],'23505')
for (const invalid of [{}, {...result,samples:Array(601).fill({})}, {...result,summary:{...summary,failed:0}}]) {
  await denied(finish,[bob,design,JSON.stringify(invalid)],'23514')
}
await query("update architectures set name='Store' where id=$1",[design])
const revised = structuredClone(graph)
revised.nodes[0].service.capacityOpsPerSecond = 1500
await query(save,[design,2,100,JSON.stringify(revised),...args.slice(4)])
const replay = (await query('select graph,seed,traffic,settings,pricing,result from simulation_runs join architecture_versions using (owner_id,architecture_id,revision)')).rows[0]
assert.deepEqual(replay.graph,graph)
assert.deepEqual(replay.result,result)
assert.deepEqual([Number(replay.seed),replay.traffic,replay.settings,replay.pricing],[42,traffic,settings,pricing])
await denied('update architectures set owner_id=$1',[bob])
await denied('update architecture_versions set seed=1')
await denied('delete from architecture_versions')
await denied("update simulation_runs set result='{}'")
await denied('delete from simulation_runs')
await denied('update starter_templates set slug=slug')
await identity(bob)
for (const table of ['architectures','architecture_versions','simulation_runs']) {
  assert.equal(await value('select count(*) from ' + table),0)
}
assert.equal((await query("update architectures set name='Other' where id=$1",[design])).affectedRows,0)
assert.equal((await query('delete from architectures where id=$1',[design])).affectedRows,0)
await denied("insert into architectures(owner_id,name) values ($1,'other')",[alice])
await denied(save,args,'23503')
await denied(finish,[run,design,JSON.stringify(result)],'23503')
await query("insert into architectures(id,name) values ($1,'Independent')",[design])
await identity(alice)
await query('delete from architectures where id=$1',[design])
for (const table of ['architectures','architecture_versions','simulation_runs']) assert.equal(await value('select count(*) from ' + table),0)
await identity(bob)
assert.equal(await value('select count(*) from architectures'),1)
await query(save,args)
await query(finish,[run,design,JSON.stringify(result)])
await db.exec('reset role')
await query('delete from auth.users where id=$1',[bob])
await identity(bob)
for (const table of ['architectures','architecture_versions','simulation_runs']) assert.equal(await value('select count(*) from ' + table),0)
await db.close()
console.log('PASS migration, persistence, replay, constraints, role isolation, template access, terminal results and cascade deletion')
