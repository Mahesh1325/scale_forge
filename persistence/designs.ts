import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { graphSchema, inputSchema, resultSchema } from '../domain/decode.ts'
import type { RunInput, RunResult } from '../domain/models.ts'

const template=z.object({slug:z.string(),schema_version:z.literal(1),graph:graphSchema})
const design=z.object({id:z.uuid(),name:z.string(),created_at:z.string()})
function columns(input:RunInput) {
  const v=inputSchema.parse(input)
  return {schema_version:v.schemaVersion,engine_version:v.engineVersion,step_ms:v.stepMs,
    duration_ms:v.durationMs,seed:v.seed,graph:v.graph,traffic:v.traffic,failures:v.failures,settings:v.settings,pricing:v.pricing}
}

export function designRepository(client:SupabaseClient) {
  return {
    async templates() {
      const {data}=await client.from('starter_templates').select('slug,schema_version,graph').order('slug').throwOnError()
      return template.array().parse(data)
    },
    async template(slug:string) {
      const {data}=await client.from('starter_templates').select('slug,schema_version,graph').eq('slug',slug).single().throwOnError()
      return template.parse(data)
    },
    async list() {
      const {data}=await client.from('architectures').select('id,name,created_at').order('created_at',{ascending:false}).throwOnError()
      return design.array().parse(data)
    },
    async create(name:string,input:RunInput,id=crypto.randomUUID()) {
      await client.rpc('create_design',{design_id:id,design_name:name,first_version:columns(input)}).throwOnError()
      return id
    },
    async append(id:string,previousRevision:number,input:RunInput) {
      const revision=z.int().positive().parse(previousRevision)+1
      await client.from('architecture_versions').insert({architecture_id:id,revision,...columns(input)}).throwOnError()
      return revision
    },
    async load(id:string,revision?:number) {
      let query=client.from('architecture_versions').select('*').eq('architecture_id',id)
      if(revision!==undefined) query=query.eq('revision',revision)
      const {data:v}=await query.order('revision',{ascending:false}).limit(1).single().throwOnError()
      return {revision:z.int().positive().parse(v.revision),input:inputSchema.parse({
        schemaVersion:v.schema_version,engineVersion:v.engine_version,stepMs:v.step_ms,durationMs:v.duration_ms,seed:v.seed,
        graph:v.graph,traffic:v.traffic,failures:v.failures,settings:v.settings,pricing:v.pricing})}
    },
    async saveRun(id:string,architectureId:string,revision:number,result:RunResult) {
      const payload=resultSchema.parse(result)
      const {error}=await client.from('simulation_runs').insert({id,architecture_id:architectureId,revision,result:payload})
      if(!error) return
      if(error.code==='23505') {
        const {data}=await client.from('simulation_runs').select('architecture_id,revision,result').eq('id',id).single().throwOnError()
        if(data.architecture_id===architectureId && data.revision===revision &&
          JSON.stringify(resultSchema.parse(data.result))===JSON.stringify(payload)) return
      }
      throw error
    },
    async loadRun(id:string) {
      const {data}=await client.from('simulation_runs').select('architecture_id,revision,result').eq('id',id).single().throwOnError()
      return {architectureId:z.uuid().parse(data.architecture_id),revision:z.int().positive().parse(data.revision),result:resultSchema.parse(data.result)}
    }
  }
}
