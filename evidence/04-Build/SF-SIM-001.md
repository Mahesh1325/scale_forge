# SF-SIM-001 and SF-CAN-010 | Execute the canvas graph

On 2026-12-16 the owner approved [canvas PR #35](https://github.com/Mahesh1325/scale_forge/pull/35) at `b2b6847` and deferred manual verification to EOD. The squash merge reached main at `e9a2c10`. Issues #22 through #30 showed Done on Project #6. The automated production walkthrough exercised both starters, keyboard and pointer edits, navigation, directed connections, save/reopen, failure recovery and the 390 px layout.

The owner requested the minimum M03 dependency for [canvas execution #31](https://github.com/Mahesh1325/scale_forge/issues/31) and [production acceptance #32](https://github.com/Mahesh1325/scale_forge/issues/32). Codex implemented [worker issue #36](https://github.com/Mahesh1325/scale_forge/issues/36) and its integration tests.

## How execution works

- The editor validates the graph and takes a snapshot of the scenario and seed. The controller sends it to a dedicated worker using structured cloning. The browser can continue to process input while the worker computes.
- The [engine](../../simulation/engine.ts) moves fractional requests through the graph in fixed simulated time steps. Stable processing order and deterministic splits give identical outputs for identical inputs. The supported aggregate model needs no random draws.
- The [controller](../../worker/controller.ts) validates replies, checks the run ID and terminates the worker after completion, cancellation, error or timeout. Edits invalidate the previous result. The [panel](../../features/editor/simulation-panel.tsx) displays counts, throughput and modeled p95 latency.
- Node summaries aggregate local work. System samples carry cumulative counts through each sample endpoint to preserve the version 1 request-balance contract. Subtract successive successful counts and divide by elapsed simulated seconds for interval throughput. Custom measurement windows, slot-specific faults and metered pricing are outside this dependency. The worker reports unsupported settings explicitly.

## Verification

- `node evidence/03-Plan/SF-PLAN-002-reference.mjs` verified all 27 independent numerical vectors. The [engine tests](../../simulation/engine.test.mjs) compare both starters against V25 under an API outage, including success, failure, pending requests and three measurement intervals.
- `pnpm run lint`, `pnpm run typecheck` and `pnpm run build` passed. `pnpm run test` passed 30 tests, including isolated worker execution, replay and rejection of an invalid message.
- `SF_BROWSER_CHANNEL=msedge pnpm run test:e2e` passed against the local production build. The [browser test](../../e2e/simulation.spec.ts) edits an API to 100 ops/s and reopens the saved design. Of 42,000 offered requests, 27,000 succeeded, 14,700 failed and 300 remained queued. It compares the complete real worker response with Node and checks replay, invalid graph handling and the narrow layout.
- Hosted CI and deployment results belong to the integration PR and issue #32. The post-merge production editor check above predates the worker.

## Owner EOD walkthrough

1. Open both starters on the deployed simulator. Use pointer drag, keyboard placement and the inspector at desktop and phone widths. Verify visible focus and status announcements with assistive technology.
2. Create a disconnected API, inspect the validation message, then connect or remove it. Change capacity, save, refresh and reopen. Check both layout and configuration.
3. On the replicated starter set API `a` to 100 ops/s. Run twice and compare the counts above. Discuss why reducing one replica's capacity changes throughput under equal routing.
4. Review worker message passing, cancellation, stale run IDs and how a fixed time step makes replay possible. Distinguish simulated latency from elapsed browser time. Record manual observations on issue #32.
