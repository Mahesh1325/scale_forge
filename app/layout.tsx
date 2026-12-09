import type { Metadata } from 'next'
import { Header } from '@/components/header'
import './globals.css'

export const metadata: Metadata = { title: 'ScaleForge — Live System Design Load & Cloud-Cost Simulator', description: 'Explore backend architecture, capacity, outages and cloud cost before provisioning infrastructure.' }
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Header />{children}</body></html>
}
