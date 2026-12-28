# ScaleForge system architecture

Approved architecture for [SF-PLAN-001 (#5)](https://github.com/Mahesh1325/scale_forge/issues/5) against the [approved MVP requirements](requirements.md). Build one Next.js App Router application in TypeScript and deploy it to Vercel. The browser owns editing, simulation, comparison and MVP persistence. A dedicated Web Worker runs the compute-heavy work. Supabase stays on the production roadmap for account-backed persistence.

## Components and runtime boundaries

```mermaid
flowchart LR
    subgraph Vercel["Vercel"]
        Shell["Next.js page shell and assets"]
    end
    subgraph Browser["Browser"]
        subgraph UI["Main thread"]
            Editor["Canvas and inspector"]
            Store["Editor store and validation"]
            Run["Run controller"]
            Results["Timeline, diagnosis and comparison"]
            Repo["Design repository"]
        end
        subgraph Worker["Web Worker"]
            Sim["Deterministic simulator"]
            Analysis["Bottleneck and optimization analysis"]
            Costs["Cost estimator and rate catalog"]
        end
        Local[("Browser storage")]
    end
    Cloud[("Supabase Auth and Postgres, roadmap")]
    Shell --> Editor
    Editor <-->|"Graph edits and selection"| Store
    Store -->|"Validated snapshot"| Run
    Run -->|"Run ID and inputs"| Sim
    Run -->|"Graph and rate inputs"| Costs
    Sim -->|"Metrics and events"| Analysis
    Sim --> Run
    Costs --> Analysis
    Costs --> Run
    Analysis --> Run
    Run -->|"Completed run records"| Results
    Store <-->|"Save and open"| Repo
    Repo <--> Local
    Repo -. "Future authenticated adapter" .-> Cloud
```

| Boundary | Responsibilities |
| --- | --- |
| `app/` | Render a server page shell and metadata. Mount the interactive workbench as a Client Component. Ship fixtures and worker assets with the app. Keep simulation execution in the browser. |
| `features/editor` and `features/results` | Use React Flow as a controlled canvas. A Zustand store owns typed graph edits, uncommitted scenario inputs and selection. Keep viewport state and drag previews separate from simulation inputs. Adapt React Flow nodes and edges at the UI boundary. Templates create independent editable copies. The results view subscribes to completed run records and keeps the baseline stable during revisions. |
| `domain/` | Own graph and scenario types, runtime input schemas, graph validation and normalized snapshots. Return validation errors with a field, node or edge ID for recovery in the inspector. Use these contracts in the browser, worker and tests. |
| `simulation/`, `cost/`, `optimization/` | Expose pure TypeScript functions over shared domain contracts. Keep the simulation core independent of React, Zustand and browser APIs. The worker adapter validates messages, calls these modules and returns results. Unit tests call the same functions directly in Node.js. Simulation results drive diagnosis. Resource inventory and rate inputs drive cost. |
| `persistence/` | Expose asynchronous `list`, `load`, `save` and `delete` operations over versioned design documents. The browser adapter implements them with local storage. The future authenticated adapter uses the same document boundary. |

## Domain and execution contracts

| Contract | Shape and invariants |
| --- | --- |
| `ArchitectureGraph` | `ingressNodeId`, `nodes`, `edges`. Each node has a stable `id` and a discriminated `kind` for `loadBalancer`, `api`, `cache` or `database`. Typed config carries capacity in requests/s, delay in ms and queue limit in requests where supported, plus cache hit ratio for caches. A directed edge has `id`, `sourceId`, `targetId` and a routing role such as `next`, `balance` or `cacheMiss`. Load balancers split among healthy eligible targets. A cache hit completes the modeled read and a miss follows its downstream edge. |
| `Scenario` | Duration in simulated ms, ordered offered-load intervals in requests/s, and scheduled node outage intervals keyed by node ID. Validate IDs, finite values, compatible edges, one ingress, reachability, valid terminal behavior, cycles and configured resource limits before running. |
| `RunInput` | An immutable snapshot of the normalized graph and scenario, engine version, model settings, explicit random seed, and versioned rate inputs. Pass the simulation core only its graph, scenario, settings and seed. Keep transport metadata and rate inputs at the orchestration boundary. |
| `RunResult` | Versioned input and output metadata, bounded time-series samples, node and system summaries, and timestamped failure and bottleneck events. Metrics cover offered load, completed throughput, failed request counts, estimated p95 in ms for successful requests, utilization and queue depth. Represent p95 without successes as null with a status. Carry offered, completed, failed and in-flight counts for acceptance checks. |
| `CostEstimate` and `Recommendation` | Return per-resource rate keys, quantities, USD line items, total, catalog version and assumptions. Maintain monetary precision with integer minor units for sample monthly rates. Missing prices produce an incomplete estimate with named missing items. Return recommendations with affected node IDs, evidence from metrics or events, and a suggested graph edit for the user to review. |

### Deterministic replay and worker protocol

For a given engine version, identical normalized inputs, configuration and seed must produce identical numeric series, request counts and ordered events in Node.js and in the worker. Advance model time explicitly, break ties by stable identifiers, and use a versioned seeded PRNG for any stochastic behavior. Keep wall time, unseeded randomness, UI state and message timing outside the model. Preserve the exact settings and seed for replays. Acceptance must compare independently expected results and cross-runtime replay outputs.

Use discriminated unions for structured-cloneable messages, with one unique `runId` per attempt and runtime validation on receipt. The controller owns cancellation and timeout. The worker adapter owns message serialization.

| Direction | Proposed contract |
| --- | --- |
| Controller → worker | `start` with `runId` and `input: RunInput`. |
| Worker → controller | `progress` with `runId`, cumulative sample count and the newly completed sample batch, `completed` with `runId` and `RunResult` including the cost estimate, or `error` with `runId`, code and recoverable message. |
| UI → controller | `cancel` with `runId`. For the active run, revoke its ID before terminating the worker and mark it cancelled. A timeout follows the same cleanup path and reports a timeout. Termination also stops a synchronous calculation while the worker is busy. |

Accept progress and terminal messages only from the current worker instance for its active `runId`. Retire that ID on completion, error, cancellation or replacement. A late event cannot update the displayed comparison or replace a newer result. Start the next run with a fresh worker after cancellation or worker failure. Verify success, cancellation, worker failure and stale events in controller tests.

The worker sends up to 20 contiguous batches, each containing up to 30 completed windows. The controller validates the windows and cumulative count against the active input. Live charts consume these interim windows and clear them on completion, error or cancellation. The completed run remains the source for playback, comparisons and saved results.

The Cost Lab requests public on-demand VM prices through the server-side `GET /api/pricing` route. The server validates each provider's quote independently. When a user applies a quote, the editor converts it to a 730-hour monthly rate and records the provider and fetch time with the rates. The worker and saved designs consume that pricing snapshot so replay never depends on a provider request. The [README](../README.md#limits) describes coverage and configuration.

### Storefront walkthrough

```mermaid
sequenceDiagram
    actor User
    participant UI as Canvas and results
    participant Run as Run controller
    participant Engine as Worker modules
    participant Saved as Browser storage adapter
    User->>UI: Open starter and set spike and API A outage
    UI->>Run: Validate and snapshot graph and scenario
    Run->>Engine: Start baseline with rate inputs
    Engine-->>Run: Metrics, outage events, diagnosis, cost and suggestion
    Run-->>UI: Show recorded time series and replica recommendation
    User->>UI: Add API B and run the same scenario
    UI->>Run: Submit revised graph with original scenario and rates
    Run->>Engine: Start revised run
    Engine-->>Run: Return revised metrics and cost
    Run-->>UI: Compare original and revised runs
    User->>UI: Save and reopen the revised design
    UI->>Saved: Write and reload the versioned document
    Saved-->>UI: Restore graph, layout and scenario inputs
```

The storefront starter routes through a load balancer, API A and a database. The engine applies outages and recoveries on the simulation clock, routes new work across eligible healthy targets, and records a failure reason when no route can serve the request. Diagnostics distinguish unavailability events from sustained saturation in healthy nodes, use utilization with queue growth or overflow as evidence, and use a stable tie-break when several nodes qualify. Each diagnosis names the node, interval and contributing signals. The [simulation engine specification](simulation-models.md) defines the event order, handling of in-flight requests and diagnosis thresholds.

The proposed API B edit adds a healthy route during the fault. Replay uses the original workload, API A outage schedule and rate catalog. The comparison shows throughput, failures, p95, cost line items and the cost delta. The revised simulation quantifies the effect of the change.

The UI replays computed samples on a shared simulated timeline. Node health is available as text, and summary values and units are readable without relying on chart color. A run stays tied to its input snapshot when the canvas changes. Permit one active run and preserve the draft and last completed comparison when reporting a recoverable error.

## Persistence, security and deployment

- **MVP storage.** Use `localStorage` for small, versioned design documents with graph, canvas layout, scenario, model settings, seed, engine version, rate inputs and catalog version. Keep run output in memory. Validate saves and reads, migrate known versions before loading, and preserve the raw record on a read or migration failure. Surface an unsupported engine version before offering a replay. Label quota or access failures and retain the open draft. Preview and production use separate origins. [Browser storage behavior](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- **Production roadmap.** Add Supabase Auth and Postgres behind the design repository when account-backed persistence is scheduled. Use authenticated ownership checks and RLS, with a two-user isolation test. Keep any privileged keys server-side and make transfer of a local design explicit. Keep the demo path available without sign-in. [Access and schema planning issue](https://github.com/Mahesh1325/scale_forge/issues/7), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- **Trust boundaries.** Treat saved documents and worker messages as untrusted data. Bound graph size, workload duration, output sampling and message size. Render labels as text, constrain worker scripts to the app origin, and test production security headers with the canvas and worker assets. Infrastructure interactions stay inside the simulation model. [Next.js response headers](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers)
- **Vercel and performance.** Ship the app, worker and versioned catalog from one deployment. Use preview deployments for acceptance checks and smoke-test the production URL. Validate `next build` and the emitted worker early. Limit chart points and worker messages, subscribe the canvas to narrow state slices, and measure the storefront fixture on a documented desktop browser before increasing model limits. Keep preview and production credentials isolated when Supabase is introduced.

## Technology choices

| Recommendation | Reason and trade-off |
| --- | --- |
| Next.js App Router, strict TypeScript and Vercel | One deployment for the server shell and browser workbench. Typed contracts are shared across the worker and UI. Confirm browser worker bundling with the scaffold’s production build before committing to a bundler configuration. [Next.js client boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components), [Vercel Next.js support](https://vercel.com/docs/frameworks/full-stack/nextjs) |
| React Flow and Zustand | Reuse node editing, connection handles and canvas navigation. Selectors keep inspector, canvas and results updates scoped. Keep one canonical domain graph to avoid duplicate editor and runtime state. [React Flow state management](https://reactflow.dev/learn/advanced-use/state-management), [Zustand](https://github.com/pmndrs/zustand) |
| Zod | Parse saved designs and worker messages at runtime and infer shared TypeScript contracts. Keep graph-wide invariants in domain validation. [Zod](https://zod.dev/) |
| Recharts | Compose responsive timeline charts with React components. Bound chart samples and render text summaries alongside charts. [Recharts](https://recharts.github.io/en-US/api/ResponsiveContainer/) |
| Vitest and Playwright | Test pure graph validation, replay, accounting, outage diagnostics and cost with Vitest. Use Playwright for the bundled worker, comparison, save/reload and deployed smoke path. [Vitest](https://vitest.dev/guide/), [Playwright](https://playwright.dev/docs/browsers) |

## Decisions, risks and delivery order

| Decision | Trade-off and mitigation |
| --- | --- |
| Run in one browser worker | Keep the demo independent of a remote job service and preserve UI responsiveness. Browser compute varies. Bound scenarios and surface loading, cancellation and restart behavior. Verify the worker on a Vercel preview in the first slice. [Web Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker) |
| Freeze replay inputs and version the models | Makes comparisons and diagnostics reproducible. Canonical routing order, request accounting and same-input replay checks catch drift. [SF-PLAN-002 (#6)](https://github.com/Mahesh1325/scale_forge/issues/6) owns time steps, routing and in-flight semantics, formulas and expected acceptance values. |
| Ship local first with a narrow persistence interface | Gets save/reload into the demo without adding an authentication dependency. Browser storage has origin and quota limits. Validate versioned reads, surface save failures, and leave production schema and cloud migration to SF-PLAN-003. |
| Use a disclosed sample catalog and rules-based recommendations | Keeps estimated cost and proposed fixes explainable. Rates represent a comparison fixture. Test changed quantities and rates against independent calculations and show model assumptions with the results. |

For the remaining December schedule, build a vertical slice first: single-API starter, graph validation, worker startup, one chart and a Vercel preview. Then add the spike and fault timeline, node diagnostics, replica comparison, itemized cost and save/reopen. Use the complete storefront walkthrough for acceptance before expanding node types, pricing coverage or online persistence. The [account-backed schema](database-schema.md) defines optional persistence for design and run history.
