import '@/features/editor/studio.css'
import { Suspense } from 'react'
import { Workspace } from '@/features/editor/workspace'

export const metadata = { title: 'Design Studio | ScaleForge' }
export default function SimulatorPage() {
  return <main id="main" className="work">
    <h1 className="sr-only">Simulator workspace</h1>
    <Suspense fallback={<p role="status">Opening studio…</p>}><Workspace /></Suspense>
  </main>
}
