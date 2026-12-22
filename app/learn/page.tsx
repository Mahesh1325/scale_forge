import Link from 'next/link'
import { Icon } from '@/components/icon'
import { experiments } from '@/features/editor/experiments'
import './learn.css'

export const metadata = { title: 'Learning Center | ScaleForge' }

const topics = [
  ['start', 'First simulation'], ['experiments', 'Guided experiments'], ['components', 'Components'],
  ['engine', 'Simulation engine'], ['metrics', 'Reading metrics'], ['faults', 'Failure & recovery'],
  ['cost', 'Cost & optimization'], ['architecture', 'Inside ScaleForge'], ['faq', 'Limits & FAQ'],
]
const metrics = [
  ['Offered', 'External requests entering the graph. Add the areas under the traffic curve. The rate chart divides arrivals by seconds in that interval.'],
  ['Successful', 'Requests completed at a response terminal or by a cache hit. Count each response once, even when it visits several nodes.'],
  ['Failed', 'Requests lost or rejected, including queue overflow, dropped work and missing routes. The chart counts failures per interval, not per second.'],
  ['Pending', 'Requests left in all queues at the end of the selected interval. They have not yet failed or completed.'],
  ['Throughput', 'Successful requests ÷ elapsed seconds. Compare the run average with the interval chart to see dips hidden by the average.'],
  ['Utilization', '100 × processed operations ÷ available service budget. Zero budget displays 0%, so check availability too. An idle API and a failed API can both show zero.'],
  ['Estimated p95', 'Sort successful modeled delays by length. The first delay covering 95% of successful request mass is p95 in ms. Failed requests are excluded. No successes means no percentile.'],
  ['Queue depth', 'Operations still waiting at this node after service, capped by its queue limit. A full queue can stay flat while requests fail.'],
  ['Cache hit rate', '100 × hits ÷ processed lookups. Select a cache under Metrics node. Without a lookup, or on other node types, the ratio is unavailable.'],
]

export default function Learn() {
  return <main className="frame learn" id="main">
    <nav aria-label="Learning topics"><div className="eyebrow"><Icon name="learn" />Learning Center</div>
      {topics.map(([id,title], index) => <a key={id} href={'#' + id}><span>0{index + 1}</span>{title}</a>)}
    </nav>
    <article>
      <section id="start">
        <p className="eyebrow">01 / Getting started</p>
        <h1>Where do requests go?</h1>
        <p className="lead">ScaleForge helps developers and students predict where a backend slows down, then compare fixes before paying for infrastructure.</p>
        <ol>
          <li>Open the studio. Choose Single API and Open starter. Follow the arrows from the load balancer to API a to the database.</li>
          <li>In Simulation Lab, keep the two intervals. The rate jumps from 300 to 900 requests/s at 20 s. Apply workload and run.</li>
          <li>Select Successful throughput. Scrub to 30 s. Why is the answer only 600/s? Check the API queue. Use Start tour in the studio for the outage and comparison.</li>
        </ol>
        <Link className="primary" href="/simulator">Open Design Studio <Icon name="arrow" /></Link>
      </section>
      <section id="experiments"><p className="eyebrow">02 / Practice</p><h2>Six guided experiments</h2>
        <p>Each link opens a fresh, editable scenario. Run it to collect measurements. Opening a lesson leaves the browser save untouched. Saving replaces it.</p>
        <p>All six use read traffic, seed 1, 100 ms steps and a 60 s run. Use 300/s for the first 20 s, then 900/s. The balancer and database each handle 1,200/s. Each API handles 600/s with a 300-operation queue. Service delays are 2, 20 and 10 ms in path order. Routes split equally. Monthly rates are $10 for the balancer and $30 for the database.</p>
        <div className="lesson-grid">{experiments.map((lesson,i) => <section key={lesson.id}>
          <span className="eyebrow">Experiment 0{i+1}</span><h3>{lesson.title}</h3>
          <p>{lesson.replicated ? 'Replicated API' : 'Single API'} · {lesson.outage ? 'a offline 40–50 s' : 'No faults'} ·
            {' '}{lesson.id === 'tradeoff' ? '$25' : '$20'}/API</p><p>{lesson.task}</p>
          <details><summary>Expected result and question</summary><p>{lesson.expected}</p><p>{lesson.question}</p></details>
          <Link href={'/simulator?experiment=' + lesson.id}>Try {lesson.title} <Icon name="arrow" size={15}/></Link>
        </section>)}</div>
      </section>
      <section id="components"><p className="eyebrow">03 / Design Studio</p><h2>Follow a single read</h2>
        <p>Each node has a service capacity in operations/s, service delay in ms, queue limit and outage policy. Select one to change these values, then Apply changes. Use Connect to, or drag between handles. Choose one ingress and keep paths acyclic.</p>
        <h3><Icon name="loadBalancer"/>Load balancer</h3>
        <p>Use it at the entrance to split reads between replicas. Choose equal shares, positive route weights or shares proportional to effective capacity. Zero-capacity targets receive no share. With no eligible route, processed requests fail. A balancer outage can block both replicas.</p>
        <h3><Icon name="api"/>API server</h3>
        <p>Model an endpoint that returns a response itself (Response terminal) or calls one downstream component. A busy API queues work. An offline API cannot process requests. A healthy replica helps only when the upstream path can route to it.</p>
        <h3><Icon name="cache"/>Redis cache</h3>
        <p>Use a cache to reduce repeated database reads. With hit ratio 0.8 and 100 processed reads, 80 succeed locally and 20 take the cache miss edge. Offline lookups follow the queue policy. Write and bypass routes support write classes in the model. The studio starters send reads only.</p>
        <h3><Icon name="database"/>Database</h3>
        <p>Use a terminal database for shared reads, or turn off Response terminal to forward work. Optional maximum connections divided by hold seconds caps its rate. With 20 connections held for 0.05 s, the ceiling is 400/s. A database outage affects all paths that depend on it.</p>
      </section>
      <section id="engine"><p className="eyebrow">04 / Simulation Lab</p><h2>Think in 100 ms steps</h2>
        <p>The engine moves quantities of work, including fractional shares. It integrates each traffic segment, then processes nodes upstream first. A fixed rate is a flat line. Different endpoints create a ramp. Repeat workload cycles the profile.</p>
        <code>arrivals = (start rate + end rate) × interval seconds ÷ 2</code>
        <p>Use the rates at the boundaries of each overlapping segment. At 900/s the API sees 90 operations in 0.1 s. Its budget is 600 × 0.1 = 60. Earlier work goes first.</p>
        <code>served = min(waiting + incoming, capacity × seconds)<br/>queued = min(unserved, queue limit)<br/>overflow = unserved − queued</code>
        <p>With no fault, 30 extra operations wait each step. After ten steps the 300 places are full. Increasing capacity to 750/s halves the excess, so the same queue takes two seconds to fill.</p>
        <code>offered = successful + failed + pending</code>
        <p>20 × 300 + 40 × 900 = 42,000 offered. With the single API outage, 24,000 + 17,700 + 300 = 42,000. Work waiting at the horizon stays pending.</p>
        <p>The same input, settings, seed and engine version replay identically. These traffic profiles use fixed arithmetic without random sampling. Timeline playback reads recorded windows. Changing its speed never changes the model.</p>
      </section>
      <section id="metrics"><p className="eyebrow">05 / Results</p><h2>Read a result</h2>
        <p>The summary covers the full run. The cursor selects one window. Node readings describe that window, while the highlighted bottleneck is the highest-ranked risk. Other nodes can also be busy.</p>
        <dl>{metrics.map(([title,copy]) => <div key={title}><dt>{title}</dt><dd>{copy}</dd></div>)}</dl>
        <p>Latency includes service, link delays and waiting across steps. A read waiting five steps adds 500 ms to the 32 ms path. Within-step waiting and random network variation are excluded. Never average window percentiles to get a run percentile.</p>
      </section>
      <section id="faults"><p className="eyebrow">06 / Chaos Lab</p><h2>Take an API offline</h2>
        <p>Schedule a at 40000 ms for 10000 ms. Set remaining capacity to 0% for an outage or 50% for a degraded 300/s API. Faults include the start and exclude the end. The lowest overlapping capacity factor wins.</p>
        <p>At zero, Drop loses existing queued work. Retain holds it and rejects new arrivals. Retain and admit also accepts new work up to the queue limit. The balancer reroutes new traffic to eligible targets. Queued work stays with its node.</p>
        <p>At 50 s the recovered API accepts 450/s. Its sibling can serve another 450/s plus 150/s from its queue. That explains the temporary 1,050/s after recovery. Redundancy restores partial service during this fault, but shared dependencies can still fail.</p>
      </section>
      <section id="cost"><p className="eyebrow">07 / Cost &amp; Optimization</p><h2>Is a replica worth it?</h2>
        <p>Use monthly USD per provisioned instance. A blank rate means unknown. Zero means free. Offline time still counts.</p>
        <code>monthly = sum of node rates<br/>run share = monthly × seconds ÷ (730 × 3600)</code>
        <p>A $10 balancer, $20 API and $30 database cost $60/month. A second API makes $80. Line items round separately to cents. Cost per success uses the unrounded run share, so even a displayed $0.00 run can have a unit cost.</p>
        <p>Comparison requires a single positive-capacity API behind an equal-routing ingress balancer, room in the graph and recorded capacity rejections or no healthy route. Compare replays an identical replica alongside the original API with the same workload, seed and fault schedule. Only Apply API replica edits the design.</p>
        <p>In the outage experiment the extra $20 buys 15,300 additional modeled successes in this run. That trade-off depends on demand. Provider rates, usage charges and data transfer are excluded.</p>
      </section>
      <section id="architecture"><p className="eyebrow">08 / Technical architecture</p><h2>Inside ScaleForge</h2>
        <p>Next.js serves the React interface. React Flow draws nodes and routes. React state holds the draft separately from positions and playback. TypeScript specifies the graph and Zod validates data at runtime.</p>
        <p>Run sends a validated snapshot to a browser worker. A unique ID connects progress and results to the current run. Cancel retires that ID and terminates the worker. The deterministic engine and cost calculations also run in Node.js tests.</p>
        <p>Save design stores one validated design per browser and origin. Supabase supplies templates with a bundled fallback and separate authenticated account storage. GitHub Actions checks types, tests, build and Chromium workers. Vercel serves deployment previews and production.</p>
      </section>
      <section id="faq"><p className="eyebrow">09 / Limits &amp; FAQ</p><h2>What can I conclude?</h2>
        <h3>Did I benchmark a server?</h3><p>No. Everything runs as simulated work. No requests are sent to a backend under test. Timing the browser measures the rehearsal, not production latency.</p>
        <h3>Will my cloud bill match?</h3><p>These rates are illustrative. Use provider estimates separately before buying infrastructure.</p>
        <h3>What should I leave out?</h3><p>Cycles, retries, automatic scaling, multi-region failover, async worker pools and production telemetry are outside this editor. Model a supported path and state your assumptions.</p>
      </section>
    </article>
  </main>
}
