# SF-ENH-001 · Local enhancement progress

The owner accepted Phase 0 and authorized the sequential local implementation on 2026-12-23. Scope comes from “ScaleForge — Production Enhancement & Competition Readiness” (IDE attachment 7ee87ae6-6e65-4635-8759-9765d83669c3) and the owner's execution-order follow-up. The review branch starts at [1883356](https://github.com/Mahesh1325/scale_forge/commit/1883356550cefc4f3bdd505d4643747ef35ab622). Model and session identifiers are unavailable.

## Requirements checklist

A checked box identifies a verified requirement. Existing capabilities retain their baseline scope. Open items cover the remaining enhancement work and acceptance.

| Order | Stage | Baseline and remaining requirements |
| --- | --- | --- |
| 1 | Baseline | [x] Read-only app, model, field, roadmap, deployment, and browser audit. [x] Pin the verified upstream main in the review workspace and preserve the previous local main. |
| 2 | Keyboard failure | [x] Reproduce the guided-tour selection failure, correct the test's focus timing, and run repeated keyboard checks. |
| 3 | Themes | [x] Light, Dark, and System options, saved preference, pre-hydration paint and OS changes, all routes, canvas, charts, sampled contrast, focus, and narrow layouts. |
| 4 | Workload and metric explanations | [x] Start and end rates, segmented workload, repeat period, applied-load validation, interval units, draft versus applied arrivals, full-run totals, average successful throughput, pending work, and why comparable runs share arrival counts. |
| 5 | Graph visualization | [x] Bounded worker playback, eight metrics, fault jumps, speed, scrub, pause and reset. [ ] Incoming versus successful rate, split failed and rejected data where modeled, latency and supported percentiles, resource utilization, backlog, cache hits/misses, database activity, availability/recovery, cost, scaling, before/after, units, legends, time windows, accessible interaction and empty states. |
| 6 | Onboarding | [x] Guided tour, six runnable experiments, starter action and help links. [ ] Clear design-to-compare workflow, 30-second orientation and two-minute first-run checks, beginner and advanced views, field meaning/unit/increase/decrease/affected outputs, accessible contextual help, summaries and responsive validation. |
| 7 | Canvas | [x] Palette placement, editing, validation, directional edges, zoom/pan/fit, selection, remove, node health, utilization, backlog, faults and one browser save. [ ] Search/categories, measured edge traffic, keyboard shortcuts, duplicate, undo/redo, import/export, accessible touch/keyboard paths and backward-compatible round trips. |
| 8 | Component library | [x] Load balancer, API server, Redis cache, generic database. [ ] Client, DNS, gateway, rate limiter, CDN, container, worker, serverless, AI API, autoscaling, PostgreSQL semantics, NoSQL, object storage, read replica, search, message queue, event stream, circuit breaker and health check. Validate every new type's distinct service, connections, failures, pricing, labels and tests. Target 22 meaningful types with the existing database represented by PostgreSQL. |
| 9 | Simulation mathematics | [x] Deterministic offered and successful load, bounded FIFO, failure, pending work, utilization, cache, modeled estimated p95, service/link delays, replay, provisioned costing. [ ] Audit rejection versus timeout, p50/p99, branching/fan-out, retries, async accounting, DB/network behavior, scaling, availability and recovery. Verify zero and invalid inputs, finite values, explicit units and independent numeric expectations. |
| 10 | Scenarios | [x] Constant/ramp/spike/bursts/custom and periodic segments, degraded or unavailable node schedules, events and replay. [ ] Preset UX, seeded random load, expanded fault and recovery semantics, stop/reset controls and event timeline. Cover resource exhaustion, latency, packet loss, downstream errors, timeouts and scaling only under a supported model. |
| 11 | Diagnosis and optimization | [x] Queue/utilization diagnosis and evidence-backed API replica compare/apply. [ ] More deterministic rules for caches, DB, queues, redundancy, rate limits, latency, allocation, costs, and supported cascading failures. Include severity, evidence, root cause or hypothesis, trade-offs, costs and explicit apply. AI explanation remains optional. |
| 12 | Cloud costs | [x] Provisioned compute/cache/DB/LB line items, configurable illustrative USD rates, hourly/monthly/run and per-success estimates. [ ] Daily estimates, sourced region/provider/date/assumptions, fixed/usage split, storage, network, serverless, messaging, AI, scaling, and cost-efficiency charts. |
| 13 | Comparison and reports | [x] Matched replica comparison, rates, success/failure/pending, throughput, p95, unit cost and fault windows. [ ] Arbitrary snapshots, side-by-side architectures, metric deltas including utilization/queue/recovery, unavailable and zero handling, readable summaries, JSON/CSV and appropriate printable reporting. |
| 14 | Templates and challenges | [x] Single and replicated API starters and six explanatory exercises. [ ] E-commerce, URL shortener, streaming, chat, food delivery, AI, event-driven and high availability. Add assumptions, workloads, bottlenecks and measured pass criteria for scale, latency, outage, budget and queue challenges. |
| 15 | Quality and security | [ ] Full lint, TypeScript, build, unit, integration, API, worker, browser, persistence, failure/recovery, cost, responsive and accessibility checks. Review dependency advisories, validation, headers, loading/errors, Supabase policies, environment boundaries, runtime and memory. Record hosted checks as historical or separately authorized. |
| 16 | Competition | [ ] README, architecture and mathematics, component reference, user guide, demo script, limitations, innovation and Codex evidence, test/deployment evidence and submission checklist. Verify the signed-out design/run/break/analyze/optimize/compare demonstration and record open release and submission approvals. |

## Stage results

### 1 · Review baseline

Read-only GitHub inspection showed current main at `1883356550cefc4f3bdd505d4643747ef35ab622`. The workspace was clean at `f77a986`. Codex fetched the existing revision by SHA, verified that the previous HEAD is an ancestor, and checked out the local-only branch `feat/SF-ENH-001-local-enhancements` in the open workspace. The local `main` still points to `f77a986`. Checkout used `--no-overwrite-ignore` to protect ignored local inputs. The initial review branch had an empty working and staged diff.

Phase 0 verified lint, TypeScript, build, 39 unit/integration tests, 27 numerical vectors, and 12 browser tests on an isolated copy of the same SHA. The historical main CI run failed one tour test. It remains the first implementation target. [Historical CI](https://github.com/Mahesh1325/scale_forge/actions/runs/50985123416)

`pnpm.cmd install --offline --frozen-lockfile --ignore-scripts --store-dir <audit-cache>` completed in the review workspace with 388 reused packages and an unchanged lockfile.

### 2 · Guided-tour keyboard test

Opening a starter rebuilds the React Flow provider. A local Chrome 159.0.8154.110 timing probe delayed measurement of the replacement node. The node was attached with `visibility: hidden`, and the original locator press left the inspector empty. After releasing measurement, focusing the visible node and pressing Enter selected `node:a`. This reproduces the CI symptom under a controlled schedule.

[`e2e/learning.spec.ts`](../../e2e/learning.spec.ts) now waits for the replacement node to be visible, focuses it, checks focus, presses Enter through the keyboard, and still asserts the inspector value. Lint, typecheck, production build, eight repeated Chrome tests with two workers, and the full 12-test Edge suite passed on the isolated local production build. Supabase was disabled in the build and test processes. `git diff --check` passed. GitHub Actions was only read during the audit.

### 3 · Light, Dark, and System

The shared header offers the three preferences. System follows the OS in real time. A small same-origin script applies the saved override before hydration, including on a direct route load. Global color tokens cover native controls, focus, learning content, the landing illustration, React Flow, chart markers, and account forms. The branch adds no theme dependency.

Lint, typecheck, build, `node --check public/theme-init.js`, and `git diff --check` passed. Two targeted Edge tests covered OS changes, saved overrides with app hydration blocked, a 320 px viewport, canvas and chart colors, and navigation across the supported routes. The full Edge suite passed 14/14. Contrast calculations for sampled light and dark text, focus and chart pairs ranged from 5.64:1 to 17.74:1. A full assistive-technology review remains open.

### 4 · Workload and metric explanations

The workload form shows separately computed draft and applied arrivals and individual interval totals. Invalid or overlapping drafts get a validation message and cannot change the applied totals. The results distinguish full-run arrivals from average successful throughput and describe request accounting. Replica comparisons explain the shared arrivals and run duration.

The preview shares the engine's existing interval integral in [`simulation/traffic.ts`](../../simulation/traffic.ts). Extraction preserves the calculation and saved schema. Lint, typecheck, production build, 41 unit/integration tests, 27 reference vectors, and 14 Edge browser tests passed. The browser verified 42,000 applied arrivals while a 750 requests/s spike was previewed at 36,000, then applied, saved and deterministically replayed three times. The fixture completed 30,000 requests each time because the single API's service capacity was binding. `git diff --check` passed.

### 2026-12-28 branch handoff

The owner asked Codex to finish and push today's work and specifically requested live AWS, Azure, and other major-cloud prices. This branch collects the reviewed keyboard, theme, workload and playback changes and adds a provider quote workflow. The remaining enhancements in the checklist are tracked as follow-on scope.

The Cost Lab fetches USD on-demand Linux rates on request. The comparison uses one 2-vCPU, 8-GiB VM per design node. The user applies a provider's rate before running. The worker receives the 730-hour monthly estimate and its provider and fetch timestamp as part of the run input. Saved designs retain that snapshot. Google Cloud's public Cloud Billing API requires a server-side key.

On 2026-12-28 the pricing adapter returned $0.1008/hour for AWS EC2 m7i.large in us-east-1 and $0.096/hour for Azure Standard_D2s_v5 in eastus. Google Cloud was unconfigured and its authenticated upstream integration remains unverified. The Playwright cost test uses a controlled provider response to check the estimate, replica delta, failed refresh and saved replay. These are modeled compute estimates.

`pnpm.cmd run lint`, `pnpm.cmd run typecheck`, `pnpm.cmd run build`, and `pnpm.cmd run test` passed locally on Node 24.19.0. The test run passed 42 tests. `node --check public/theme-init.js` and the [reference calculations](../03-Plan/SF-PLAN-002-reference.mjs) passed, including all 27 numerical vectors.

The first browser run found two assertions with a five-second limit that coincided with the starter template request's five-second fallback. The local Playwright assertion timeout now allows ten seconds. Against a separately started local production server on port 4322, `pnpm.cmd run test:e2e --workers=2 --output=test-results/verified` passed all 16 tests with `SF_E2E_URL` set to that server and `SF_BROWSER_CHANNEL=msedge` (Edge 159.0.4402.72). The full storefront journey used the bundled starter fallback and completed in 15.2 seconds on this machine. This is one local observation.

Marked rendered the four changed Markdown files. Affected relative links and anchors were checked. No Mermaid blocks changed.
