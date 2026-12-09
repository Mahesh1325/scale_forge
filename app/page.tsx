import Link from 'next/link'
import { Topology } from '@/components/topology'

const capabilities = [
  ['⌘', 'Architecture design', 'Trace request paths through load balancers, APIs, caches and databases.'],
  ['∿', 'Load simulation', 'Explore how bursts, queues and outages affect successful throughput.'],
  ['◫', 'Cloud-cost intelligence', 'Compare the cost of adding capacity against the service it restores.'],
  ['✧', 'AI-assisted optimization', 'Planned assistance for explaining bottlenecks and evaluating design changes.'],
]
export default function Home() {
  return <main id="main" className="frame">
    <section className="hero">
      <div><p className="eyebrow">System design workbench</p>
        <h1>Design for load.<br/><em>Before you deploy.</em></h1>
        <p className="lead">Explore how your backend handles traffic, outages and cloud costs before you provision a single server.</p>
        <Link className="primary" href="/simulator">Launch Simulator <span aria-hidden="true">↗</span></Link>
      </div><Topology/>
    </section>
    <section className="capabilities" aria-labelledby="cap-title"><h2 id="cap-title">Inside the simulator</h2>
      <div className="cards">{capabilities.map(([icon,title,copy]) => <article key={title}>
        <span className="glyph" aria-hidden="true">{icon}</span><h3>{title}</h3><p>{copy}</p>
      </article>)}</div>
    </section><footer>ScaleForge <span>Design. Simulate. Break. Optimize. Scale.</span></footer>
  </main>
}
