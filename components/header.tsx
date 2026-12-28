'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon } from './icon'
import { ThemeControl } from './theme-control'

export function Header() {
  const current = usePathname()
  return <header><div className="header-inner">
    <Link href="/" className="brand"><span className="mark"><Icon name="brand" size={25} /></span>ScaleForge</Link>
    <nav aria-label="Main navigation">
      <Link href="/learn" target={current === '/simulator' ? '_blank' : undefined}
        aria-current={current === '/learn' ? 'page' : undefined}>
        <Icon name="learn" />Learn{current === '/simulator' && <span className="sr-only"> (new tab)</span>}
      </Link>
      {current === '/simulator' ? <Link href="/designs" target="_blank">Account storage<span className="sr-only"> (new tab)</span></Link>
        : <Link className="nav-launch" href="/simulator">Workspace <Icon name="arrow" size={15} /></Link>}
      <ThemeControl />
    </nav>
  </div></header>
}
