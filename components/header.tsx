import Link from 'next/link'

export function Header() {
  return <header><div className="frame flex items-center justify-between gap-4">
    <Link href="/" className="brand"><span className="mark" aria-hidden="true">≋</span>ScaleForge</Link>
    <nav aria-label="Main navigation" className="flex items-center gap-5">
      <Link href="/">Overview</Link><Link className="nav-launch" href="/simulator">Workspace ↗</Link>
    </nav>
  </div></header>
}
