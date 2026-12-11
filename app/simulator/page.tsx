import { Workspace } from '@/features/editor/workspace'
import Link from 'next/link'

export const metadata = { title: 'Simulator workspace | ScaleForge' }
export default function SimulatorPage() {
  return <main id="main" className="frame work"><p className="eyebrow">Architecture studio</p>
    <h1>Simulator workspace</h1><Link href="/designs" className="underline">Saved designs</Link><Workspace /></main>
}
