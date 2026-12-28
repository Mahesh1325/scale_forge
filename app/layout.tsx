import type { Metadata } from 'next'
import { Header } from '@/components/header'
import './globals.css'

export const metadata: Metadata = { title: 'ScaleForge — Live System Design Load & Cloud-Cost Simulator', description: 'Explore backend architecture, capacity, outages and cloud cost before provisioning infrastructure.' }
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning>
    <head>
      {/* eslint-disable-next-line @next/next/no-sync-scripts -- Apply the saved theme before the first paint. */}
      <script src="/theme-init.js" />
    </head>
    <body><a className="skip" href="#main">Skip to content</a><Header />{children}</body>
  </html>
}
