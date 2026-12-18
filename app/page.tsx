import Link from 'next/link'
import { Topology } from '@/components/topology'

const capabilities = [
  ['⌘', 'Architecture design', 'Trace request paths through load balancers, APIs, caches and databases.'],
  ['∿', 'Load simulation', 'Explore how bursts, queues and outages affect successful throughput.'],
  ['◫', 'Cloud-cost intelligence', 'Compare the cost of adding capacity against the service it restores.'],
  ['↗', 'Replica comparison', 'Replay the same outage with a second API and see how many more requests succeed.'],
]
export default function Home() {
  return <main id="main" className="frame">
    <section className="hero">
      <div><p className="eyebrow">System design workbench</p>
        <h1>Design for load.<br/><em>Before you deploy.</em></h1>
        <p className="lead">Build a backend, spike the traffic and take a server offline. Compare the requests a replica restores with its estimated monthly cost.</p>
        <Link className="primary" href="/simulator">Launch Simulator <span aria-hidden="true">↗</span></Link>
        <p className="launch-note">Start with an editable storefront. No sign-in required.</p>
      </div><Topology/>
    </section>
    <section className="capabilities" aria-labelledby="cap-title"><h2 id="cap-title">Inside the simulator</h2>
      <div className="cards">{capabilities.map(([icon,title,copy]) => <article key={title}>
        <span className="glyph" aria-hidden="true">{icon}</span><h3>{title}</h3><p>{copy}</p>
      </article>)}</div>
    </section><footer>ScaleForge <span>Design. Simulate. Break. Optimize. Scale.</span></footer>
  </main>
}
