# SF-PLAN-002 simulation model verification

The [mathematical specification](../../docs/simulation-models.md) addresses [issue #6](https://github.com/Mahesh1325/scale_forge/issues/6). The [evidence register](../CODEX_EVIDENCE.md#sf-plan-002--design-simulation-engine-and-mathematical-models) records the Phase 8 prompt reference and verification. The [standalone reference](SF-PLAN-002-reference.mjs) uses Node's built-in assertions, direct birth–death weights and a small FIFO storefront oracle. Run `node --check evidence/03-Plan/SF-PLAN-002-reference.mjs` followed by `node evidence/03-Plan/SF-PLAN-002-reference.mjs`. These are independently checked model targets for future TypeScript tests.

## Numerical vectors

Times are seconds unless shown otherwise. Queue rows use `(processed, next backlog, rejected, lost)` in operations, zero starting backlog, one-second ticks and queue capacity 2000 unless specified. All rates are per second. Fixed-point sample costs are in USD.

| ID | Inputs | Expected result |
| --- | --- | --- |
| V01 | `λ=0`, `μ=1000`. | Queue `(0,0,0,0)`, utilization 0. Analytical idle hypothetical service response 1 ms, wait and queue length 0. |
| V02 / A | `λ=800`, `μ=1000`. | Queue `(800,0,0,0)`; `ρ=0.8`, service 1 ms, response 5 ms, wait 4 ms, mean system length 4, mean queue length 3.2. |
| V03 | `λ=990`, `μ=1000`. | Queue `(990,0,0,0)`; utilization 0.99, steady-state mean response 100 ms. |
| V04 | `λ=μ=1000`. | Queue `(1000,0,0,0)`; utilization 1, saturated analytical status and null steady-state latency. |
| V05 | `λ=1500`, `μ=1000`. | Queue `(1000,500,0,0)`; offered ratio 1.5, utilization 1, overloaded and null steady-state latency. |
| V06 / B | Continue V05 for ticks 1–4 from empty. | Each tick processes 1000 with no rejection or loss. Backlogs are 500, 1000, 1500 and 2000. |
| V07 / B | V06 tick 5. | `(1000,2000,500,0)`. |
| V08 / C | Starts at backlog 2000, `λ=500`, `μ=1000`, four ticks. | Processes 1000 each tick with no rejections or loss. Backlogs are 1500, 1000, 500 and 0. |
| V09 | `λ=9`, `μ=0`, `Q=4`, ordinary service node. | `(0,4,5,0)`; offered ratio and analytical latency null. |
| V10 | `λ=12`, `μ=10`, `Q=0`. | `(10,0,2,0)`. |
| V11 | Two healthy servers of 1000 each, offered 1000 total. | Both independent replicas complete 500 each. Their separate M/M/1 mean response is 2 ms. Shared M/M/2 has `P(wait)=1/3`, mean response `4/3 ms`. |
| V12 | One of two 600-capacity replicas offline, 900 new operations routed to survivor, downstream `μ=500`, `Q=0`. | Survivor processes 600 and retains 300. Database processes 500 and rejects 100. |
| V13 / D | 1000 processed reads, cache hit ratios 0, 0.5, 0.8 and 1 with one downstream operation per miss. | Hits/misses are `0/1000`, `500/500`, `800/200`, `1000/0` per second. |
| V14 | Token bucket `K=4`, initial 4, refill 1.5/tick, arrivals 6, 1 and 3. | `(admitted,rejected,tokens)` is `(4,2,0)`, `(1,0,0.5)`, `(2,1,0)`. |
| V15 | Message arrivals and enqueue budget 5/tick, dequeue limit 4/tick, queue capacity 7, dedicated worker capacity 3/tick with no worker queue. | Dispatch 0, 3, 3; enqueue 5, 5, 3; reject 0, 0, 2; storage 5, 7, 7. At horizon 13 acknowledged = 6 completed + 7 pending. |
| V16 | Outage begins with 7 queued, 5 arrivals and queue limit 10. Then recover the retain case at rate 9 with 2 arrivals. | Drop `(0,0,5,7)`; retain `(0,7,5,0)`; retain-and-admit `(0,10,2,0)`; recovery `(9,0,0,0)`. |
| V17 | Rate −1, `NaN`, positive/negative infinity, or ratio 1.01. | Runtime validation rejects each value, accepts a zero rate. |
| V18 | Ordinary branch split of 11 requests with weights `1:2:3`. | `11/6`, `22/6`, `5.5`; sum 11. |
| V19 | Six paired parent units fan out. A fails unit 5, B fails unit 0 and B's unit 4 is pending (zero-based). | 12 spawned operations, three successes (1, 2 and 3), two failures (0 and 5), one pending (4). |
| V20 / E | Three instances at $0.10 per instance-hour, 730 hours, zero successful requests. | $0.30 hourly, $219.00 projected monthly, cost per success null. |
| V21 | Run the same storefront reference input and seed 123 three times. | Exact JSON equality. Seed 456 changes the recorded seed and leaves the deterministic flow series unchanged. |
| V22 | 400/s for `[0,0.25)`, 0 afterward, `μ=100`, `Q=0`, horizon 1. Compare steps 1 and 0.25. Also check a shortened 0.05 s tick at `λ=μ=75`. | Both runs integrate 100 arrivals. Coarse processes 100 and rejects 0. Fine processes 25 and rejects 75. The short tick processes 3.75. |
| V23 | Integrate the six cases in the [traffic model](../../docs/simulation-models.md#traffic-generation). | Constant 7.5, ramp 125 then 175, spike 200, periodic 40 per cycle and 65 in 1.25 s, burst 40 and custom 80. |
| V24 | Successful mass 19.25 at 32 ms and 0.75 at 132 ms. Zero-capacity statuses. | Mean 35.75 ms, weighted p95 32 ms, unavailable estimates survive JSON as null. |
| V25 | Original and replicated storefront at its approved rates, then original with API capacity 750/s. | See [storefront targets](#storefront-targets) for window and horizon expectations. |
| V26 | Storefront monthly rate fixture, then API rate $25 instead of $20. | $60 → $80, delta $20; changed rate $65 → $90, delta $25. |
| V27 | 125 combinations of fractional input, rate and queue limit with a 0.1 s tick. | Work balances within the reference tolerance, counters stay nonnegative, queue and throughput stay within capacity and utilization stays in `[0,1]`. |

## Storefront targets

Use the [approved fixture](../../docs/requirements.md#demonstration-and-success-criteria), 100 ms steps, zero edge delays and the default outage policy `drop`. Baseline and revised runs both offer 42,000 external requests. Window rates below use half-open completion ticks. The revised case adds API B with the same settings. The 750/s perturbation changes API A in the original only.

| Window or output | Original | API B added | Original with API A at 750/s |
| --- | ---: | ---: | ---: |
| Mean success rate in `[5,20)` (req/s) | 300 | 300 | 300 |
| Mean success rate in `[30,40)` (req/s) | 600 | 900 | 750 |
| Mean success rate in `[42,48)` (req/s) | 0 | 600 | 0 |
| Modeled p95 in `[5,20)` (ms) | 32 | 32 | — |
| Modeled p95 in `[30,40)` (ms) | 532 | 32 | — |
| Modeled p95 in `[42,48)` (ms) | null | 532 | — |
| Horizon successful requests | 24,000 | 39,300 | — |
| Horizon failed requests | 17,700 | 2,700 | — |
| Horizon pending requests | 300 | 0 | — |
| Monthly compute projection | $60.00 | $80.00 | — |

For the original, the spike sends 90 requests per tick, API A serves 60 and the queue gains 30 until it reaches 300 after 10 ticks. New traffic at steady overflow retains 60 requests per tick behind five ticks of other work, yielding `500 + 2 + 20 + 10 = 532 ms`. Before outage, 5700 requests overflow. At 40 s, API A loses 300 queued requests and the balancer has no healthy route for 9000 new requests during the fault. After recovery, 2700 more overflow and 300 remain pending. The replica splits the spike into 45 requests per API per tick. During the fault API B serves 60 per tick, buffering 300 and rejecting 2700. Its post-recovery spare rate `600 − 450 = 150 requests/s` drains that backlog in two seconds, adding 300 completions above new post-recovery arrivals. Once the survivor alone limits the fault window, the shared database budget of 1200/s still exceeds its 600/s input.

When implemented, compare the fixture's unrounded output for SF-SC-02 and SF-SC-03 with absolute tolerance `10⁻⁶ requests/s` for mean rates and `10⁻⁶ requests` for work balances. Aligned fixtures have integer per-tick work and analytically exact targets. Compare the cost outputs for SF-SC-04 in exact cents. During the original saturated window, expect API A to rank first with 300 queued, full utilization, offered ratio 1.5 and 30 rejections/tick. Check the unavailable transition at 40 s and recovery at 50 s. Compare three same-snapshot run exports for SF-SC-01 and cross-check identical replay between Node and the browser worker. SF-SC-05 and SF-SC-06 require the implemented UI and deployment.

## Design trade-offs and limitations

- Use service-first aggregate flow over per-request scheduling for predictable browser work. Align failures to tick boundaries while integrating variable arrivals within each tick. Compare short bursts at more than one step when temporal batching matters.
- Use actual replica routing and per-queue capacity. Keep M/M/1 and Erlang C separate from transient estimates. Weight modeled latency by successful cohort mass to implement the approved p95 without inferring tails from a mean.
- Use deterministic path accounting with explicit rejection, loss and pending counts. The optional join and asynchronous models have numerical vectors. Full graph execution, schema validation and worker replay still need implementation tests.
- Use a versioned illustrative catalog, fixed monthly convention and disclosed meters. The calculations establish modeled targets and pricing arithmetic. Production benchmarks, browser performance and provider billing are outside this verification.
