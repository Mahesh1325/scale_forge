'use client'

import { createClient } from '@supabase/supabase-js'
import { publicConfig } from './config'

let client: ReturnType<typeof createClient> | undefined
export function browserClient() {
  if(typeof window==='undefined') return null
  const config=publicConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  if(!config) return null
  client ??= createClient(config.url,config.key,{auth:{detectSessionInUrl:false}})
  return client
}
