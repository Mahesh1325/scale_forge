import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inputSchema, resultSchema } from '../../domain/decode.ts'
import { publicConfig } from '../../persistence/config.ts'
import { starterInput } from '../../domain/starter.ts'
const input=starterInput({ingressNodeId:'api',nodes:[{id:'api',kind:'api',responseTerminal:true,service:{capacityOpsPerSecond:100,queueLimitOps:10,outageQueuePolicy:'retain'}}],edges:[]})
test('normalized input round trip',()=>assert.deepEqual(inputSchema.parse(input),input))
for(const invalid of [{schemaVersion:2},{engineVersion:'future'},{seed:-1},{durationMs:Infinity},{traffic:{}},{graph:{...input.graph,ingressNodeId:'missing'}},{failures:[{id:'fault',nodeId:'absent',startMs:0,durationMs:100,factor:0}]}]) {
  test('reject invalid '+Object.keys(invalid)[0],()=>assert.equal(inputSchema.safeParse({...input,...invalid}).success,false))
}
test('malformed results fail closed',()=>assert.equal(resultSchema.safeParse({summary:{offered:1}}).success,false))
test('missing public configuration and incorrect key type',()=>{
  assert.equal(publicConfig(undefined,undefined),null)
  assert.throws(()=>publicConfig('https://example.supabase.co',undefined))
  assert.throws(()=>publicConfig('https://example.supabase.co','sb_secret_example'))
})
