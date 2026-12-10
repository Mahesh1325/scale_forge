export function publicConfig(url:string|undefined,key:string|undefined) {
  if (!url && !key) return null
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) || !key || !/^sb_publishable_[\w-]+$/.test(key))
    throw new Error('Check the public Supabase project URL and publishable key.')
  return {url,key}
}
