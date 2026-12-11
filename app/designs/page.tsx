import { SavedDesigns } from '@/features/persistence/saved-designs'
import { publicConfig } from '@/persistence/config'
export default function DesignsPage() {
  const enabled=publicConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  return <main className="frame work" id="main"><h1>Saved designs</h1>
    {enabled ? <SavedDesigns/> : <p>Account storage is not configured for this environment.</p>}</main>
}
