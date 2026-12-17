# Storefront comparison and EOD walkthrough

The owner approved the Phase 4 merge and requested a reproducible M05 cost and reliability comparison. Codex implemented [provisioned pricing #46](https://github.com/Mahesh1325/scale_forge/issues/46), [replica evaluation #47](https://github.com/Mahesh1325/scale_forge/issues/47) and the browser walkthrough for [competition verification #48](https://github.com/Mahesh1325/scale_forge/issues/48).

## Reproduce the comparison

1. Open the single-API starter. Keep seed 1, a 60 s horizon, 100 ms steps, 300 requests/s until 20 s and 900 requests/s thereafter.
2. In **Fault schedule**, choose API server a. Set start to 40000 ms, duration to 10000 ms and remaining capacity to 0%. Schedule the fault and run the simulation.
3. Jump to the outage and recovery in **Fault events**. Review the API rejection and unavailable-route counts. Select **Compare with replica**. The second worker run uses the same workload, fault schedule, seed, time step, horizon and rate inputs. Only the proposed inventory and routing change.
4. Change the API rate to 25 USD/month. Apply prices and repeat the simulation and comparison. Confirm the original three nodes are still on the canvas. Select **Apply API replica** to use the four-node graph. Save, refresh and reopen to check the prices, fault and results.

## Expected modeled outcomes

| Metric | Single API | Two APIs |
| --- | ---: | ---: |
| Offered requests | 42,000 | 42,000 |
| Successful requests | 24,000 | 39,300 |
| Failed requests | 17,700 | 2,700 |
| Pending requests | 300 | 0 |
| Success rate | 57.14% | 93.57% |
| Mean successful throughput, requests/s | 400 | 655 |
| Throughput at 40–50 s, requests/s | 0 | 600 |
| Throughput at 50–51 s, requests/s | 600 | 1,050 |
| Modeled p95 of successful requests | 532 ms | 532 ms |
| Monthly estimate at USD 20 per API | USD 60 | USD 80 |
| Approximate USD per success at that rate | 0.00000005708 | 0.00000004648 |
| Monthly estimate at USD 25 per API | USD 65 | USD 90 |

The replicated path serves 15,300 additional requests. During recovery API A serves 450 new requests while API B serves 450 new and 150 previously queued requests in the first second. The total stays below the 1,200 operations/s database budget. Both designs have the same p95 in this scenario.

## Price assumptions

The illustrative-monthly-v1 catalog models one provisioned instance per node. Sample monthly rates are USD 10 for a load balancer, USD 20 for an API and USD 30 for a database. Enter a cache rate when using a cache. Missing rates make totals incomplete. Zero is an explicit free rate. The estimate covers provisioned time including outages. Usage, data transfer, taxes and provider discounts are excluded.

The [calculator](../../cost/provisioned.ts) converts monthly USD into integer cents. Each hourly charge divides by 730. A horizon charge multiplies by duration in milliseconds and divides by 2,628,000,000. Round each line half up to a cent before summing it. A short run can display USD 0.00 after rounding. Per-success USD uses the unrounded total horizon cost divided by successful requests and is unavailable for zero successes.

The [recommendation](../../optimization/replica.ts) requires observed capacity rejection or lack of a healthy route on a single API behind an equal-routing ingress. The second API duplicates its service settings and downstream route. Only the original API receives the scheduled outage. The comparison measures this particular workload and graph.

## Automated checks

On the local production build, `pnpm run lint`, `pnpm run typecheck`, `pnpm run test` (37 tests), `pnpm run build` and `SF_BROWSER_CHANNEL=msedge pnpm run test:e2e` (six browser tests) passed. The browser tests used Microsoft Edge 159.0.4402.55. The comparison ran at 390 CSS pixels, verified both prices and reopened the applied design. An initial test assumed that recovery immediately returned to the arrival rate. The corrected expectation includes the 150 retained requests completed by API B in the first second.

`node evidence/03-Plan/SF-PLAN-002-reference.mjs` verified all 27 independent vectors including the changed-price check V26. Hosted checks and deployment verification are tracked in the PR and issue #48.

## EOD review

Manual owner and assistive-technology verification are pending. Use keyboard navigation at desktop and narrow widths to inspect control labels, status announcements and comparison table headings. Review the difference between provisioned billing and utilization, the effect of pending requests on conservation, the effect of queue drainage on recovery throughput, and why lower unit cost can accompany higher monthly spending. The [Phase 4 production evidence](https://github.com/Mahesh1325/scale_forge/issues/44#issuecomment-7803321531) also covers the 50% capacity exercise.
