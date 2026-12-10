import { createClient } from '@supabase/supabase-js'
import { publicConfig } from '@/persistence/config'
import { designRepository } from '@/persistence/designs'

export const dynamic='force-dynamic'
export async function GET() {
  try {
    const config=publicConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    if(!config) return Response.json({status:'unconfigured'},{status:503})
    const client=createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
    return Response.json(await designRepository(client).templates(),{headers:{'Cache-Control':'no-store'}})
  } catch {
    return Response.json({status:'unavailable'},{status:503})
  }
}
