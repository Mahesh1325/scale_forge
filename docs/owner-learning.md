# ScaleForge owner workshop

Take one module at a time. Predict a value before pressing **Run simulation**. Explain any surprise by pointing to the input, a line of code and the matching output. Use the studio’s **Learn** link to open an article without leaving the current design.

## 1. Start with the question

Can one storefront API absorb a threefold spike and a ten-second outage? Would you pay for a second API? ScaleForge answers a controlled what-if question about a model. The browser sends no test traffic to a real storefront. The designer supplies the capacities, delays and prices.

Start at [the landing route](../app/page.tsx). The [topology illustration](../components/topology.tsx) explains redundancy. To calculate outcomes, open [Design Studio](../app/simulator/page.tsx). The [Learning Center](../app/learn/page.tsx) pairs six presets with predictions. The [guide](../features/editor/guide.tsx) walks through a single example inside the same editor. Try **Server saturation** first.

```mermaid
flowchart LR
  User[Designer] --> UI[Next.js and React]
  UI --> Editor[Workspace and forms]
  Editor <--> Canvas[React Flow and positions]
  Editor --> Check[Validated RunInput]
  Check --> Controller[RunController]
  Controller <--> Worker[Browser worker]
  Worker --> Core[Aggregate flow engine]
  Core --> Cost[Provisioned cost]
  Cost --> Result[RunResult]
  Result --> Worker
  Controller --> Replay[Metrics and playback]
  Replay --> Canvas
  Replay --> Proposal[Replica proposal]
  Proposal --> Check
  Editor <--> Local[Browser save]
  UI --> Templates[Template API]
  Templates --> DB[(Supabase)]
  UI --> Account[Account storage]
  Account --> DB
```

Read the center path left to right. A second trip through it compares a proposed replica. Storage is optional for a run.

## 2. Separate the drawing from the design

- [Layout](../app/layout.tsx) renders the skip link and [shared header](../components/header.tsx). Route components live in `app/`. Styles are in [global tokens](../app/globals.css), [studio rules](../features/editor/studio.css) and [learning rules](../app/learn/learn.css).
- [Workspace](../features/editor/workspace.tsx) owns the editable `RunInput`, selected item, active lab, positions, draft flags and revision in React state. The four lab buttons reveal one panel at a time. Switching labs keeps the forms mounted. Apply edits before running. A scenario change invalidates old results. Moving a node changes only its position.
- [Starter loading](../features/editor/starter-canvas.tsx) validates GET `/api/templates` responses and fills missing templates from the bundled JSON. [Experiments](../features/editor/experiments.ts) pin the bundled starter and [scenario defaults](../domain/starter.ts) so a future template edit on the server cannot silently invalidate the predictions.
- [Canvas conversion](../features/editor/canvas-model.ts) maps nodes and edges into React Flow objects and puts deeper nodes on later rows. [InfrastructureCanvas](../features/editor/infrastructure-canvas.tsx) handles drag coordinates, selection and keyboard changes. [NodeInspector](../features/editor/node-inspector.tsx) edits typed properties. The inspector list provides an alternative to pointing at a node or edge.

Open [domain models](../domain/models.ts). A `Graph` contains the ingress ID, nodes and directed edges. A node's `kind` narrows the TypeScript union, so a cache exposes a hit ratio while a balancer exposes routing. An edge's role explains its job. The [graph helpers](../features/editor/graph-edit.ts) check whether the target can already reach the source before connecting. If so, a new arrow would make a cycle. [Topology](../domain/topology.ts) and [runtime schemas](../domain/decode.ts) also validate complete designs. TypeScript alone cannot check incoming JSON.

**Try it.** Add an unconnected database. Explain why the editor allows a work in progress while Run refuses it. Remove it, run and drag API a. The result should survive the drag.

## 3. Trace one click across threads

Follow [SimulationPanel](../features/editor/simulation-panel.tsx), [prepareRunInput](../features/editor/run-input.ts), [RunController](../worker/controller.ts), [protocol](../worker/protocol.ts) and [simulation.worker](../worker/simulation.worker.ts).

```mermaid
sequenceDiagram
  actor Designer
  participant UI as Studio
  participant C as RunController
  participant W as Browser worker
  participant E as simulate
  Designer->>UI: Run simulation
  UI->>UI: Parse and freeze snapshot
  UI->>C: start(input, callbacks)
  C->>W: start with runId and input
  W->>W: Validate start message
  W->>E: simulate(input)
  loop As sample windows complete
    E-->>W: Completed sample count
    W-->>C: Throttled progress with runId
    C-->>UI: Update active progress
  end
  alt Successful run
    E-->>W: Result with cost
    W-->>C: completed with runId
    C->>C: Validate and retire active run
    C-->>UI: Show metrics and timeline
  else Cancellation or timeout
    C->>C: Retire ID and terminate worker
    C-->>UI: Cancelled or timed out
  end
```

1. Parsing creates a checked snapshot. Freezing protects it on the main thread. `postMessage` copies ordinary objects by structured clone. The worker validates its own copy.
2. The controller generates a UUID and creates a module worker. Heavy calculation runs on another thread. The UI can still accept input. Serialization, validation and rendering still cost main-thread time.
3. The worker reports sample counts at bounded intervals and validates its result. Invalid input or a failed calculation returns an error. The controller ignores replaced workers and mismatched IDs. A malformed active reply fails the run.
4. On completion, cancellation, replacement or the default 30-second timeout, the controller retires the run, clears the timer, detaches listeners and terminates the worker. A late reply cannot overwrite a newer result. Pausing **playback** only stops the display clock.

**Explain it back.** Why are the run ID and seed different? The ID changes on every launch to identify messages. The seed belongs to the replayable input. This engine uses deterministic arithmetic and no stochastic draws for these scenarios.

## 4. Calculate a spike on paper

Read [WorkloadForm](../features/editor/workload-form.tsx) and [engine.ts](../simulation/engine.ts) beside the [model specification](simulation-models.md). Look for `integral`, `offeredAt`, `topology`, `fifo` and `simulate`.

- The starter uses 100 ms steps. For a linear traffic segment, arrivals in an overlapping slice are `(start rate + end rate) / 2 × slice seconds` using rates at the slice boundaries. A repeating profile wraps at its period. Keep fractional request mass through splits.
- Visit nodes in stable dependency order. Work can traverse multiple stages in a step. Effective rate is nominal operations/s times the smallest active capacity factor, default 1. If a database has a connection cap, also take the minimum with `maxConnections / holdSeconds`.
- For an available node, `budget = effective rate × step seconds`. Serve queued work first. For waiting work Q and arrivals A, `processed = min(Q + A, budget)`. Of the remainder, keep at most the queue limit and reject overflow. Offline policies are in module 6.
- A balancer splits among positive-rate targets by equal share, configured weight or effective capacity. If no route is eligible, the processed mass fails. A terminal API or database completes work. A nonterminal forwards it. A cache with hit ratio 0.8 serves 80 of 100 processed reads locally and forwards 20 misses. Writes use the write or bypass route when provided. The lessons send reads.
- Count external outcomes once. Adding up processed operations across nodes would count one read multiple times. `offered = succeeded + failed + pending` at every accounting boundary.

The [single starter](../domain/single-api.json) offers `20 × 300 + 40 × 900 = 42,000` requests. During the spike, 90 arrive per step and API a serves 60. Its 300-operation queue fills in 10 steps. Without a fault it completes `6,000 + 40 × 600 = 30,000`. The remaining 12,000 split into 11,700 failures and 300 pending. In the [replicated starter](../domain/replicated-api.json), 450/s per API means 75% utilization. The shared 1,200/s database can accept all 900/s.

**Prediction.** At 750/s on a single API, the 300-operation queue lasts `300 / (900 − 750) = 2` seconds. Change the capacity, apply it and find the plateau.

## 5. Read a sample without misreading a chart

[SimulationTimeline](../features/editor/simulation-timeline.tsx) steps through the worker's stored windows. Playback speed divides the display delay. It never feeds the engine. The plot uses a step for each window, a gap for missing values and shaded scheduled fault periods. **Find bottleneck** prefers the first overloaded window, falling back to the first risk.

| Display | Calculation and interpretation |
| --- | --- |
| Summary throughput | Successful mass divided by total elapsed seconds. During an outage a whole-run average can hide a zero-service period. |
| Interval throughput | Window successes divided by window seconds. The failures chart instead shows a count in that window. |
| Utilization | Processed operations divided by available budget. Check availability separately when the budget is zero. |
| Queue | Operations held at the end of the window. A flat full buffer can still be rejecting work. Pending counts all remaining requests. |
| Cache hit percentage | Hits divided by processed lookups, multiplied by 100. No lookup means unavailable. |
| Estimated p95 | Sort successful mass by modeled delay. Return the first delay covering 95% of that mass. No success means no percentile. |

A starter read with no queue has 2 + 20 + 10 = 32 ms of service and zero link delay. Waiting five steps adds 500 ms. The model accumulates waiting across steps, service and network delays. It omits within-step waits and network jitter. The run histogram determines the run percentile. Averaging window percentiles gives the wrong statistic.

`diagnose` checks capacity, growth, rejection and configured thresholds. `compareRisk` orders offline, overloaded, saturated, warning and healthy. Ties consider losses and rejections, positive queue growth, utilization and finally ID. The highlighted risk is one priority for investigation. Other nodes still show their own availability, queue and utilization.

## 6. Break a service and trace recovery

Use [FaultSchedule](../features/editor/fault-schedule.tsx). Enter a, 40000 ms, 10000 ms and 0% remaining. The interval includes 40 s and excludes 50 s. A 50% factor instead limits a to 300/s. Two overlapping factors of 0.5 and 0.2 leave 0.2. When a fault ends, any other active limit still applies.

At zero capacity, **Drop** loses queued work and rejects incoming lookups. **Retain** preserves the queue but rejects new arrivals. **Retain and admit** allows arrivals up to the queue limit. A balancer excludes an offline target before sending new work. Existing queued work stays at its original node unless dropped.

| Window | One API | Two APIs |
| --- | ---: | ---: |
| 0–20 s | 6,000 successes | 6,000 successes |
| 20–40 s | 12,000 | 18,000 |
| 40–50 s | 0 | 6,000 |
| 50–60 s | 6,000 | 9,300 |
| Total | 24,000 | 39,300 |
| Failed and pending | 17,700 and 300 | 2,700 and 0 |

With two APIs, b receives 900/s during the outage and handles 600/s. Of the 3,000 excess requests, 300 queue and 2,700 fail. At recovery a handles 450/s and b handles 450/s plus 150/s from its queue for two seconds. The temporary 1,050/s comes from real backlog within the model. The 2,700 failures stay failed. A shared database outage would still affect both paths.

## 7. Price the decision

Trace [PricingForm](../features/editor/pricing-form.tsx), [estimateCost](../cost/provisioned.ts), [proposeReplica](../optimization/replica.ts) and [comparison](../features/editor/cost-results.tsx).

One node incurs one provisioned monthly charge even when idle or offline. Integer cents avoid adding binary floating-point prices. Monthly USD = 10 + 20 + 30 = 60, or 80 with a second API. A $25 API changes the pair to $65 and $90. An empty required rate yields incomplete totals. A zero rate is explicit.

The model uses 730 hours per month. Hourly and run totals sum independently rounded node charges. For unit cost, use the unrounded share, `60 × 60 / (730 × 3600) / 24000 ≈ 5.71 × 10⁻⁸ USD` per success in the single-API outage. With no successes the ratio is undefined. Rates are illustrative and exclude usage and transfer fees.

The proposal requires space in the graph, one positive-capacity API behind an equal-routing ingress balancer and evidence of rejected operations or unavailable routing. It copies that API and its routing, keeps faults on their original targets and runs the candidate separately with the same workload and seed. Inspect successes, outage throughput and cost before applying. This is one tested alternative. It cannot promise a global optimum.

## 8. Follow data to storage and production

- [Local design](../persistence/local-design.ts) stores one versioned document per browser origin. It includes the validated input and layout. Invalid JSON or an unsupported document fails on reopen. Use a disposable profile for acceptance because Save replaces that slot.
- [Template API](../app/api/templates/route.ts) uses [public configuration](../persistence/config.ts) and the [repository](../persistence/designs.ts) to read starter templates. An unavailable configuration or service returns 503. A five-second client timeout and bundled starters keep the editor usable.
- [Account storage](../app/designs/page.tsx) uses a separate authenticated workflow. [Design history](../supabase/migrations/202612090001_design_history.sql) and [create_design](../supabase/migrations/202612100001_create_design.sql) define storage and access boundaries. SQL row-level security enforces ownership. Browser validation improves feedback but cannot enforce ownership. Keep privileged keys outside browser code, logs, screenshots and Git.
- [GitHub Actions](../.github/workflows/ci.yml) installs from the frozen lockfile with Node 24, lints, checks types, tests, builds and runs Playwright Chromium. Run the independent reference script separately. Vercel builds previews and production. Check the exact commit and hostname before citing evidence. A protected preview may require sign-in. Owner approval is required to merge.

## 9. Demonstrate correctness to a judge

Read [the verification commands](../README.md#verify-a-production-build). Compare [independent reference arithmetic](../evidence/03-Plan/SF-PLAN-002-reference.mjs) with [engine](../simulation/engine.test.mjs), [fault](../simulation/faults.test.mjs), [cost](../simulation/cost.test.mjs) and [lesson tests](../features/editor/experiments.test.mjs). [Controller tests](../worker/controller.test.mjs) isolate lifecycle races. [Worker tests](../worker/simulation-worker.test.mjs) exercise the actual worker module. [The browser journey](../e2e/journey.spec.ts) checks a bundled worker, proposal and reopened replay. [Learning tests](../e2e/learning.spec.ts) exercise the teaching interface. Automated checks cannot certify human comprehension or screen-reader usability.

| Judge asks | Show and explain |
| --- | --- |
| Why aggregate work? | Compute 90 arrivals and 60 completions in a 100 ms step. Fractional routing is repeatable and efficient, with less detail than individual traces. |
| How do you know the output isn't a preset? | Change a to 750/s and predict the two-second fill. Point to `simulate` and the independent vectors. |
| What is the reliability gain? | Compare 0/s to 600/s during the fault and 15,300 extra successes across the run. Separate those time windows. |
| Why can latency look fine during failure? | Only completed requests enter the histogram. Show failures, coverage and pending counts alongside p95. |
| Can I trust the cost estimate? | Show the editable catalog and 730-hour conversion. Explain exactly which charges are missing. |
| Can two users read each other's designs? | Explain table policies and authenticated ownership. Distinguish local storage and public templates from private records. Refer to the [hosted isolation checks](../supabase/tests/hosted.mjs) before making an environment-specific claim. |
| What would invalidate this model? | Real retries, autoscaling, stochastic delays, correlated faults or pricing outside these assumptions require additional modeling and calibration. |

Finish by rehearsing the [revised manual checks](../evidence/04-Build/SF-UX-001.md#manual-acceptance-on-the-revised-interface). Record what you observed and any discrepancies before signing off.
