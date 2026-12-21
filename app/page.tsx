import Link from 'next/link'
import { Topology } from '@/components/topology'
import { Icon } from '@/components/icon'

export default function Home() {
  return <main id="main" className="frame home">
    <section className="hero">
      <div><p className="eyebrow"><Icon name="traffic" />System design simulator</p>
        <h1>Design for load.<br/><em>Find the limit.</em></h1>
        <p className="lead">Build a backend, triple its traffic and take a server offline. See what breaks and what a second API would cost.</p>
        <div className="actions"><Link className="primary" href="/simulator">Launch Simulator <Icon name="arrow" /></Link>
          <Link href="/learn"><Icon name="learn" />Learning Center</Link></div>
        <p className="launch-note">No sign-in required. Runs in your browser.</p>
      </div><Topology/>
    </section>
    <section className="pathway" aria-labelledby="path-title">
      <h2 id="path-title">Explore the storefront</h2>
      <div>{[
        ['design', 'Design Studio', 'Trace a request from ingress to database.', 'components'],
        ['traffic', 'Simulation Lab', 'See a 300-operation queue fill in one second.', 'engine'],
        ['faults', 'Chaos Lab', 'Take an API offline and watch traffic reroute.', 'faults'],
        ['pricing', 'Cost & Optimization', 'Compare the price of keeping service available.', 'cost'],
      ].map(([icon, title, copy, topic]) =>
        <Link key={topic} href={'/learn#' + topic}><Icon name={icon as 'design' | 'traffic' | 'faults' | 'pricing'} size={22} />
          <h3>{title} <Icon name="arrow" size={15} /></h3><p>{copy}</p></Link>)}</div>
    </section><footer>ScaleForge <span>Design. Simulate. Break. Optimize. Scale.</span></footer>
  </main>
}
