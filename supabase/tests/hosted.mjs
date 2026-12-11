// Opt-in: real JWT/PostgREST checks on the explicitly selected development project.
import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
import {designRepository} from '../../persistence/designs.ts'
import {publicConfig} from '../../persistence/config.ts'
import {starterInput} from '../../domain/starter.ts'

async function verify() {
  const env=process.env
  const config=publicConfig(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  if(!config || new URL(config.url).hostname!==env.SF_TEST_PROJECT_REF+'.supabase.co') throw Error('target')
  for(const key of ['SF_TEST_A_EMAIL','SF_TEST_A_PASSWORD','SF_TEST_B_EMAIL','SF_TEST_B_PASSWORD']) if(!env[key])throw Error('setup')
  const client=()=>createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const anon=client(),a=client(),b=client()
  const owner=designRepository(a),other=designRepository(b)
  const id=crypto.randomUUID(),run=crypto.randomUUID()
  let created=false
  try {
    const templates=await designRepository(anon).templates()
    assert.ok(templates.some(t=>t.slug==='single-api'))
    await assert.rejects(designRepository(anon).list(),{code:'42501'})
    assert.ok((await anon.auth.signInWithPassword({email:env.SF_TEST_A_EMAIL,password:crypto.randomUUID()})).error)
    for(const [session,prefix] of [[a,'SF_TEST_A'],[b,'SF_TEST_B']]) {
      const login=await session.auth.signInWithPassword({email:env[prefix+'_EMAIL'],password:env[prefix+'_PASSWORD']})
      assert.ok(login.data.session && !login.error)
    }
    assert.notEqual((await a.auth.getUser()).data.user.id,(await b.auth.getUser()).data.user.id)
    const input=starterInput((await owner.template('single-api')).graph)
    await owner.create('Task 11 integration fixture',input,id)
    created=true
    assert.ok((await owner.list()).some(r=>r.id===id))
    assert.ok(!(await other.list()).some(r=>r.id===id))
    await assert.rejects(other.load(id),{code:'PGRST116'})
    await assert.rejects(other.append(id,1,input),{code:'23503'})
    const immutable=await a.from('architecture_versions').update({seed:7}).eq('architecture_id',id)
    assert.equal(immutable.error?.code,'42501')
    await owner.append(id,1,{...input,seed:2})
    assert.deepEqual((await owner.load(id,1)).input,input)
    assert.equal((await owner.load(id)).input.seed,2)
    const result={summary:{offered:0,succeeded:0,failed:0,pendingAtEnd:0,acknowledged:0,asyncCompleted:0,asyncLost:0,asyncPendingAtEnd:0,successfulPerSecond:0,
      latency:{status:'noSuccesses',covered:0,meanMs:null,p95Ms:null}},samples:[],nodeSummaries:[],events:[],bottlenecks:[],
      cost:{currency:'USD',status:'incomplete',catalogVersion:'unpriced-v1',lines:[],missingRateKeys:['fixture'],horizonCents:null,projectedHourlyCents:null,projectedMonthlyCents:null,costPerSuccessUsd:null,costPerSuccessStatus:'incomplete'}}
    result.nodeSummaries.push({nodeId:input.graph.ingressNodeId,offeredOps:0,admittedOps:0,processedOps:0,
      rejectedOps:0,lostOps:0,backlogOps:0,queueGrowthOps:0,serviceBudgetOps:1,utilization:0,
      offeredRatio:0,queueTailMs:0,stageStatus:'available',reasonCounts:{overloaded:0,idle:0}})
    await owner.saveRun(run,id,1,result)
    await owner.saveRun(run,id,1,result)
    assert.deepEqual((await owner.loadRun(run)).result,result)
    await assert.rejects(owner.saveRun(run,id,1,{...result,nodeSummaries:[]}),{code:'23505'})
    await assert.rejects(other.loadRun(run),{code:'PGRST116'})
  } finally {
    try {if(created) await a.from('architectures').delete().eq('id',id).throwOnError()}
    finally {await Promise.all([a,b].map(c=>c.auth.signOut({scope:'local'})))}
  }
}
verify().then(()=>console.log('PASS hosted Auth, RLS, PostgREST, adapter replay and cleanup')).catch(error=>{
  console.error('Hosted check failed. Verify target, credentials, migrations and policy results.',error.code??error.name)
  process.exitCode=1
})
