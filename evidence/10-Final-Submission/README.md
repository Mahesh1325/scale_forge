# ScaleForge demo and release checks

[Live simulator](https://scale-forge-xi.vercel.app/simulator) · [Requirements](../../docs/requirements.md) · [Numerical model](../../docs/simulation-models.md) · [Codex evidence](../CODEX_EVIDENCE.md)

## Four-minute storefront script

Use a fresh browser profile to protect any existing local save. No account or cloud provisioning is needed. Start the timer before opening the site. These are speaking cues and target times. Record the actual owner rehearsal separately.

| Target | Action and talking point |
| --- | --- |
| 0:00–0:35 · Design | Launch the simulator and open **Single API**. Follow the load balancer, API a and database. Their capacities are 1,200, 600 and 1,200 operations/s. The API can queue 300 operations. |
| 0:35–1:15 · Simulate | Apply the two default traffic intervals. Run and select successful throughput and node a. Scrub from 10 to 35 seconds. Traffic triples from 300 to 900 requests/s. The API serves 600/s, the queue fills in one second and further excess fails. |
| 1:15–2:00 · Break | Schedule a on 0% remaining capacity starting at 40000 ms for 10000 ms. Run again. Select successful throughput. Open **Fault events** and jump to 40 s and 50 s. Watch the unavailable label and recovery. A full queue can still serve traffic. An outage removes this route entirely. |
| 2:00–3:05 · Optimize | Read the rejected work and unavailable route counts. Choose **Compare with replica**. Only the proposed graph changes. With two healthy APIs, each receives 450/s during the spike. When a fails, b handles up to 600/s. Compare failures, pending work, latency and monthly USD before accepting. |
| 3:05–3:50 · Scale | Apply the replica. Save, reload, reopen and run. Point out 15,300 more successes for $20/month extra. The survivor still cannot handle 900/s alone. Whole-run p95 stays at 532 ms. Stop the timer after verifying replay. |

### Reproducible inputs and results

Use [the single starter](../../domain/single-api.json) and [the workload](../../domain/starter.ts). Schema 1, engine `aggregate-flow-v1`, seed 1, 100 ms steps, 60 seconds, read fraction 1. Each request takes one database path. Delays are 2, 20 and 10 ms with zero link delay. The load balancer and database have no queue. Use equal routing, drop queued work on outage and add an identical API b for the comparison. Intervals include the start and exclude the end.

| Observed modeled result | Single | Replica |
| --- | ---: | ---: |
| Offered over 60 s | 42,000 | 42,000 |
| Successful / failed / pending | 24,000 / 17,700 / 300 | 39,300 / 2,700 / 0 |
| Success rate | 57.14% | 93.57% |
| Successful requests/s over 30–40 s | 600 | 900 |
| Successful requests/s over 42–48 s | 0 | 600 |
| Successful requests/s over 50–51 s | 600 | 1,050 |
| Estimated monthly USD at $20 per API | $60 | $80 |
| Estimated monthly USD at $25 per API | $65 | $90 |

**Check the arithmetic.** 20 × 300 + 40 × 900 = 42,000. Each column accounts for all arrivals. At recovery, b can serve its 450 new arrivals plus 150 queued operations per second, while a serves 450. The temporary 1,050/s comes from draining the queue. It falls back to 900/s. A second API adds one provisioned instance to $10 for the balancer and $30 for the database. The [pricing model](../../cost/provisioned.ts) uses `illustrative-monthly-v1`, 730 hours and rounded cent line items even during downtime. A short run can round to $0.00. Per-success cost uses unrounded charges.

![Single API during the outage](outage.png)

![Worker results with successful throughput and the shaded outage interval](results.png)

![Actual worker comparison for the two architectures](comparison.png)

## Scope and gaps

| Approved scope | Evidence and remaining gap |
| --- | --- |
| SF-FR-01, SF-NFR-01 | Four node types, directed connections, validation and editable service limits. [Editor tests](../../features/editor/graph-edit.test.mjs) cover invalid paths. [Readiness tests](../../e2e/readiness.spec.ts) cover rebuilding a path, keyboard routing, corrupt storage and starter service failure. Manual pointer and keyboard acceptance is open. |
| SF-FR-02–04, SF-NFR-02, SF-SC-01–03 | [Replay](../../e2e/simulation.spec.ts), [timeline](../../e2e/timeline.spec.ts), [faults](../../e2e/faults.spec.ts) and [journey](../../e2e/journey.spec.ts) check actual workers, counts, bottlenecks and recovery. Repeating the 30–40 s spike with a at 750 operations/s gives 750/s alone and 900/s with b. |
| SF-FR-05, SF-NFR-04, SF-SC-04 | [Price changes](../../e2e/cost.spec.ts) verify the provisioned cost delta. Recommendations require an eligible equal-routing single API with observed rejection or route loss. Unpriced components make the total incomplete. |
| SF-FR-06, SF-SC-05 | Both editable starters and one browser save. The journey compares the complete applied input and worker result after reload. Site data clearing loses the local copy. |
| SF-NFR-03/05, SF-SC-06 | Anonymous desktop workflow, responsive tests and programmatic keyboard checks. Manual timing, focus order and assistive-technology review are open under [#32](https://github.com/Mahesh1325/scale_forge/issues/32) and [#53](https://github.com/Mahesh1325/scale_forge/issues/53). No Safari or physical mobile device sign-off. |
| SF-FR-07 (desirable) | Bounded node queues and segmented, ramped or repeating traffic exist. Separate async queues, worker pools, configurable rate limiting and provider presets are deferred. |
| SF-FR-08 (stretch) | Supabase account storage is separate from the simulator. Automatic cross-device canvas sync, sharing, multi-region and autoscaling scenarios are deferred. |

## End-of-day owner acceptance and learning

Record the deployed commit, date, device, browser, assistive tool and version, elapsed time, observed result and any defects for each applicable check. Unchecked items remain pending.

- [ ] **M01 foundation.** Open the live site signed out. Inspect the two starter slugs at `/api/templates`. Explain how GitHub CI verifies the branch and Vercel builds a preview or production release. Review the [database boundaries](../../docs/database-schema.md) and why credentials and privileged operations stay off the canvas.
- [ ] **M02 canvas, #32.** With pointer and keyboard separately, open both starters. Add, move, connect, configure and remove components and routes. Zoom, pan and fit. Reject a cycle and a disconnected node, correct them, then save and reopen. Confirm positions, topology and limits survive. Try desktop and narrow layouts. Compare [React Flow presentation](../../features/editor/infrastructure-canvas.tsx) with [domain data](../../domain/models.ts).
- [ ] **M02 accessibility, #32.** Tab and Shift+Tab from the skip link. Check focus visibility, order and escape from the canvas. Select a node with Enter and move it with arrow keys. Use the inspector without a mouse. With a screen reader such as NVDA, verify node and edge names, field units, validation and save feedback, slider value, fault state, completion and comparison headers. Check 200% zoom, contrast and text alternatives to color. Record actual findings on #32 before closing M02.
- [ ] **M03 simulation.** Apply a spike, pause and scrub playback, reset and rerun. Explain the [worker controller](../../worker/controller.ts). A validated snapshot goes to a background thread. Run IDs associate replies with the active job. Cancellation retires that ID before termination. The main thread stays available for input. Fixed simulated steps, stable ordering and identical versioned inputs allow replay. Derive the queue fill time from 300 ÷ (900 − 600).
- [ ] **M04 failure.** Compare 50% remaining capacity with a full outage. Check both transition boundaries, the empty latency reading with zero successes and rerouting to the healthy API. Explain why an upstream path can fail while the database remains healthy.
- [ ] **M05 pricing.** Repeat both API prices, then clear one rate. Explain incomplete totals, the [replica proposal](../../optimization/replica.ts), unchanged p95 and the extra spend. Confirm comparison preserves the original until applied.
- [ ] **M06–M08 release.** Verify the approved revision, main CI and production deployment. Time a fresh signed-out run of the script within four minutes. Review [Evidence PR #21](https://github.com/Mahesh1325/scale_forge/pull/21) separately. Verify the current challenge rules, repository visibility, license, required evidence, deadline and video format against the organizer's instructions. Record and review the final video, check links signed out, obtain submission authorization and retain the receipt. No final submission is recorded here.

## Verification record

**2026-12-17, M05 production.** Owner-approved [PR #49](https://github.com/Mahesh1325/scale_forge/pull/49) merged at [865e314](https://github.com/Mahesh1325/scale_forge/commit/865e3148d24bfb5240d37f292f8f747e55d17896). [Main CI](https://github.com/Mahesh1325/scale_forge/actions/runs/50039353967) and deployment passed. Set `SF_E2E_URL=https://scale-forge-xi.vercel.app` and `SF_BROWSER_CHANNEL=msedge`. Two initial concurrent checks exceeded a five-second wait. With remote startup allowances and one worker, `pnpm run test:e2e e2e/cost.spec.ts e2e/faults.spec.ts --workers=1` passed 3/3. The journey and changed-capacity checks passed 2/2 with `pnpm run test:e2e e2e/journey.spec.ts e2e/readiness.spec.ts --grep "rehearse|changing API capacity" --workers=1`. The new inspector and draft guards require a separate release.

**Timing.** Automated Playwright on Edge 159.0.4402.55, Windows x64 build 26300, Intel Core i7-13620H, 16 GiB, 1440 × 1000 viewport. Two production rehearsals took 33.373 s and 12.195 s from navigation through reopened replay, including 17.680 s and 6.152 s to show the starter. These observations include network and browser startup work after navigation. They establish neither human timing nor a general performance guarantee.

**Integration branch.** Local Next.js production build on `feat/SF-INT-001-competition-workflow` based on 865e314. `pnpm run lint`, `pnpm run typecheck`, `pnpm run test` (38/38), `node evidence/03-Plan/SF-PLAN-002-reference.mjs` (27 vectors) and `pnpm run build` passed. With `SF_E2E_URL` unset, `pnpm run test:e2e --workers=1` passed 10/10 on each of Edge 159.0.4402.55 and Playwright Firefox 162.0. The suites took 18.6 s and 26.9 s. Tests cover 320, 390 and 1440 CSS pixel widths. Edge captured the three local screenshots with `SF_CAPTURE_DEMO=1`. Early runs caught retained playback controls on rerun and a focus race before the node became visible. Successful reruns now reset the timeline. The keyboard test waits for visibility and verifies focus before pressing Enter.

**Security review.** `pnpm audit --prod --json` and `pnpm audit --json` returned zero known advisories. Browser saves and worker payloads pass runtime schemas. A failed reopen leaves the current graph intact. The controller invalidates retired IDs, clears timers, disconnects handlers and terminates workers. No credential, migration or production configuration changes. Hosted account isolation was outside this UI change and was not retested. This review does not certify security.
