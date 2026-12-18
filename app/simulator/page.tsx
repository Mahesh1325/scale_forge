import { Workspace } from '@/features/editor/workspace'
import Link from 'next/link'

export const metadata = { title: 'Simulator workspace | ScaleForge' }
export default function SimulatorPage() {
  return <main id="main" className="frame work">
    <div className="workspace-title">
      <h1>Simulator workspace</h1>
      <Link href="/designs" className="underline">Account storage</Link>
    </div>
    <Workspace />
  </main>
}
