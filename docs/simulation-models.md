# ScaleForge simulation engine mathematical specification

[SF-PLAN-002 (#6)](https://github.com/Mahesh1325/scale_forge/issues/6) specifies the mathematical behavior of model version `aggregate-flow-v1`. The [requirements](requirements.md) define product scope and the [architecture](architecture.md) defines runtime boundaries. The [reference vectors](../evidence/03-Plan/SF-PLAN-002.md) contain acceptance expectations and the independent calculation command.

## Method and scope

| Method | What it calculates | Role in ScaleForge |
| --- | --- | --- |
| Deterministic fixed-step aggregate flow | Fractional work volumes, bounded queues and configured faults over successive time intervals. | MVP execution model. Work depends on graph size, ticks and cohort fragments, so traffic volume does not directly determine execution cost. |
| Discrete-event simulation | Advances to individual scheduled events, such as a request arrival or service completion. | An alternative when exact event timing, service distributions or individual request traces justify an event scheduler and additional state. |
| Analytical queueing theory | Derives statistical expectations under stated distribution and equilibrium assumptions. | Provides independent steady-state comparisons. |
| Infrastructure benchmarking | Measures the behavior of a deployed system under a defined load. | A separate empirical activity. ScaleForge produces model estimates without provisioning or sending traffic. |

The required graph kinds are `loadBalancer`, `api`, `cache` and `database`. API gateways and API servers share `api` behavior. Optional extensions specify rate limiting, message queues, workers, AI calls and structured fan-out without adding them to the approved MVP. A model version declares enabled kinds and edge roles, and validation rejects unsupported kinds and roles.

## Clock, state and numeric rules

- `durationMs` is a positive integer simulation horizon `H`. `stepMs` is a positive integer `Δms`, default **100 ms**. Tick `k` covers `[t, u)` with `t = k × Δms`, `u = min(t + Δms, H)` and `d = (u − t) / 1000` seconds. The final short tick uses its actual duration. State and flow outputs are timestamped at `u`. Event boundaries belong to the tick starting at their timestamp.
- At 100 ms the 60-second demo uses 600 ticks and outage transitions can be scheduled to a tenth of a second. Smaller steps reduce temporal batching, queue-delay quantization and phase error but increase traversal, cohort and output work. A larger step gives the service-first model more same-tick capacity to absorb a short burst. Use the same step and measurement windows for design comparisons and rerun at finer resolution when results are sensitive to the step.
- Initialize queues, edge counters, terminal counts and joins empty, and set configured token balances. Apply events active at `t = 0` before arrivals. Initial backlog in isolated vectors is an explicit precondition. A runnable scenario starts empty and never silently drains beyond `H`. Reset constructs fresh state from the normalized immutable run snapshot. Replay uses its engine version, graph, scenario, settings and unsigned 32-bit seed. This version draws no random variates. A stochastic extension must version its PRNG, stream derivation and draw order before use.
- External mass is measured in user requests. Node work is measured in local operations or messages, and edges carry typed parcels. MVP service is one local operation per visiting request. A parcel represents a contiguous interval of fractional mass within an ingress cohort, with operation class, location, local enqueue time and cumulative estimated latency. Identity is `(ingressTick, trafficClassId, lower, upper)` with half-open interval bounds. A fresh cohort starts at mass coordinate zero. Use interval differences for splits and widths for counts, never enumerate individual arrivals. Edges have ephemeral per-tick inboxes and tail-to-head counters. Queues and pending join entries persist across ticks.
- Use IEEE 754 binary64 with a specified evaluation order and locale-independent ID comparison (ascending UTF-16 code units). Normalize negative zero. Sum in canonical order, use compensated accumulation for long metric totals, and allocate residual mass to the final positive branch. Match a full-width cut by reusing the existing endpoint. Tiny negative subtraction artifacts within `ε(x) = 1e−12 × max(1, |x|)` may be snapped to zero at the affected calculation, with `x` the largest operand magnitude. Preserve positive mass, check conservation using that tolerance at the scale of the checked total, and return a deterministic numeric-limit error when a positive split cannot be represented or an intermediate escapes its valid range. Use unrounded values for comparisons except where a threshold explicitly uses `ε`. Display rounding is separate from model state and currency rounding.
- Normalize once and sort IDs, traversal ties, traffic classes, event lists and metric emission in a stable order. Never use wall time, unordered object iteration, `Math.random`, UI state, worker message timing or implementation-dependent transcendental functions in the replay contract. Equivalent normalized snapshots produce identical numeric results and ordered events on the same model version. A worker run ID belongs to transport and is excluded when comparing simulation output.

### Execution order

1. At `t`, apply all boundary failures and recoveries and record queue loss. Derive effective capacities and target eligibility. Build any asynchronous dispatch budgets from post-fault state.
2. Integrate the traffic profile over `[t, u)` and append ingress parcels in traffic-class ID order.
3. Traverse the DAG in topological order, choosing the lowest node ID among ready nodes. Each node services retained FIFO parcels first, then same-tick inputs ordered by edge ID and emission order. Route outputs before visiting downstream nodes. Process outgoing edges in edge ID order. The message-queue extension can dispatch only previously stored messages. An explicit fan-out join resolves branch outcomes after all of its predecessor nodes for that tick have run.
4. Record terminal outcomes, admissions, failures, queue and capacity counters. Assert invariants, update window accumulators and record end-of-tick snapshots and threshold transitions. Advance to `u`. At `H`, expose unresolved work as pending.

Same-tick synchronous propagation avoids imposing one timestep of artificial latency per graph hop. It approximates a fluid service interval and can let work visit multiple stages before a reported completion timestamp. Latency estimates use the model in [Latency](#latency), independently of the output timestamp.

### Validation

Validate untrusted data before normalization. Require unique, nonempty node, edge, class and event IDs within each namespace, one ingress without incoming edges, all nodes reachable from ingress and every legal branch able to reach a typed response terminal or acknowledgment. Reject cycles, self-loops, dangling edges, ambiguous roles, mismatched parcel classes, invalid joins and unreachable nodes. Validate all enums and interval shapes. Enforce nonnegative finite rates, limits and delays, `0 ≤ hitRatio ≤ 1`, `0 ≤ degradationFactor ≤ 1`, positive finite routing weights (including a finite sum), positive integer enabled replica counts, and `0 ≤ initialTokens ≤ burstTokens`. Zero capacity and zero queue size are valid. Require safe integer millisecond timestamps and token-count inputs for AI, and validate window boundaries, input size, cost units, exchange-free USD rates and supported model versions. Reject invalid values with a field, node or edge identifier. Treat a zero service rate as unavailable capacity without automatically declaring a scheduled outage.

## Traffic generation

Let `λ(s)` be the external arrival rate in requests/s at simulated time `s` in seconds. Compute `A = ∫[t/1000,u/1000) λ(s) ds` requests. Traffic classes apply validated fractions summing to one to this mass in stable order. Flows support fractional requests and never round each tick to whole numbers.

| Profile | Rate definition | Worked example |
| --- | --- | --- |
| Constant | `λ(s) = r`. | `r = 75`, `d = 0.1` gives `7.5` requests. |
| Ramp | Linear interpolation between endpoint rates. Hold or end explicitly via adjacent segments. | For `λ(s) = 100 + 50s` on `[0,2)`, the first second has `125` arrivals and the second has `175`. |
| Spike | Single half-open high-rate interval over a baseline. | With baseline `100` and rate `300` on `[0.25,0.75)`, `[0,1)` has `200` arrivals. |
| Periodic | Repeat a non-overlapping piecewise profile with integer `periodMs`, anchored at `0`. Gaps have zero rate. | A one-second cycle at `100` for the first `0.25 s` and `20` thereafter contributes `40` requests/cycle and `65` in `[0,1.25)`. |
| Burst | One or more short elevated pulse intervals. Normalize to disjoint constant segments. | At `400` on `[0,0.05)` and `[0.15,0.20)` with zero baseline, `[0,0.20)` has `40` arrivals. |
| Custom | Ordered half-open constant or linear segments with gaps at zero. Reject overlaps. | `80` on `[0,0.5)` and a linear ramp `0 → 80` on `[1,2)` yields `80` requests in `[0,2)`. |

Clip each segment to the tick, use the constant rectangle or the trapezoid of the two interpolated endpoint rates, and divide elapsed ms by 1000. For periodic workloads, calculate a partial initial cycle, whole cycles and a partial final cycle in chronological order via a prefix integral over the normalized segments. Integration captures total arrivals across a discontinuity, while service still sees the aggregate tick volume. New internal calls, replica routes and queue messages never increment external arrivals. Retries create no traffic in v1.

## Capacity and finite queues

For each independently serviced queue in a tick, define `A` as offered arrivals (operations), `B₀` as prior backlog (operations), `L` as explicitly lost prior work (operations), `B = B₀ − L`, `Q` as queue limit (operations) and `μeff` as effective service rate (operations/s). Let `C = μeff × d` be available service work in the tick. Under normal admission or when an offline queue is configured to accept new work, apply service first:

```text
available = B + A
processed = min(available, C)
remaining = available − processed
nextBacklog = min(remaining, Q)
overflow = remaining − nextBacklog
rejected = overflow
```

The processed mass is the FIFO prefix, the retained backlog the next prefix and overflow the suffix. Since `B ≤ Q`, overflow can only contain new arrivals. When offline admission is closed, `C = 0`, `processed = 0`, `nextBacklog = B`, `rejected = A` with reason `offline`. A capacity of zero outside a scheduled outage uses the ordinary queue formula. Every case satisfies `B₀ + A = processed + nextBacklog + rejected + L`. A queue that starts empty can accumulate to `Q`, reject excess when full, and drain when arrivals drop below service. `Q = 0` allows same-tick service and rejects all unprocessed work. Queued work is retained or attributed to loss explicitly. The aggregate permits service in the same tick as arrival and does not reproduce exact within-tick arrival order.

| Metric | Definition per tick |
| --- | --- |
| Offered load | `A/d` operations/s. The ratio `A/C` can exceed one. It is `null` when `C = 0`, with a separate capacity status. |
| Admission | `A − rejected` operations and `(A − rejected)/d` operations/s. Admission includes new arrivals retained for later. |
| Completion / throughput | `processed/d ≤ μeff` operations/s. Completed local operations can still fail at a downstream stage. |
| Actual utilization | `processed/C` for `C > 0`, otherwise `0` with separate unavailable/zero-capacity status. It measures use of available service budget. |
| Queue occupancy | `nextBacklog` operations with ratio `nextBacklog/Q` for `Q > 0`, otherwise `null`. |
| Queue growth and rejection | `nextBacklog − B` operations before attributing boundary loss, and `rejected/A` for `A > 0`, otherwise `null`. |
| End-to-end throughput | Newly successful external mass divided by `d`, in user requests/s. |

For an independently queued replica `i`, let `cᵢ` be its nominal operations/s and `gᵢ ∈ [0,1]` its active capacity factor. Effective capacity is `μᵢ = cᵢ × gᵢ`; the group's budget is the sum of individual budgets and its utilization is total processed divided by total budget. A pool with identical active slots and a shared queue may instead use `μeff = c × μslot`, where `c` is the active slot count and `μslot` is the common effective rate. Per-node configured caps (for example a connection cap) take the minimum with this budget. A shared downstream database adds its own bottleneck regardless of API replica count. Unequal routing can leave one replica saturated while another is idle. A path with one operation per request has a throughput upper bound given by its smallest active budget; for a shared resource with `v` visits per successful request in steady conditions, its bound is `μeff/v` before accounting for unsuccessful work.

## Latency

### Steady-state analytical comparison

M/M/1 assumes Poisson arrivals, independent exponential service times, a single FIFO server, an effectively unbounded waiting queue and steady state. With arrival rate `λ` and service rate `μ` (both operations/s), the stable region is `0 ≤ λ < μ` and `μ > 0`:

```text
ρ = λ / μ                      fraction
S = 1 / μ                      mean service, seconds
W = 1 / (μ − λ)                mean response, seconds
Wq = λ / (μ × (μ − λ))         mean queue wait, seconds
L = λ / (μ − λ)                mean work in system, operations
Lq = ρ² / (1 − ρ)              mean waiting work, operations
L = λ × W; Lq = λ × Wq         Little's Law for the stable system
```

For `λ = 0` and `μ > 0`, the hypothetical arrival sees `W = S`, `Wq = 0`, `L = Lq = 0`; display `idle` with no observed request sample. If `μ = 0`, return `unavailable` with nullable numeric predictions. For `λ = μ > 0`, return `saturated`; for `λ > μ > 0`, return `overloaded`. Both carry null steady-state predictions. If a valid denominator or rate is too small to produce finite predictions, return `numericLimit` with nulls. Analytical results describe that hypothetical model even when the fluid queue has zero observed backlog. Use this comparison only for an explicitly stationary single-server workload; time-varying rates, existing model backlog and fault intervals make a claim of stationarity inappropriate. See [MIT OpenCourseWare queueing notes](https://ocw.mit.edu/courses/1-203j-logistical-and-transportation-planning-methods-fall-2006/resources/lec5/).

M/M/c shares one effectively unbounded FIFO queue among `c` identical exponential servers, each with rate `μs` operations/s. Let `a = λ/μs` and `ρ = a/c`. For `c ≥ 1`, `μs > 0` and `ρ < 1`, Erlang C gives the probability of waiting. A recurrence avoids factorial overflow:

```text
b = 1
for j = 1..c: b = (a × b) / (j + a × b)
Pwait = b / (1 − ρ + ρ × b)
Wq = Pwait / (c × μs − λ)
W = Wq + 1/μs
Lq = λ × Wq; L = λ × W
```

Return the corresponding idle, unavailable, saturation and overload statuses using `c × μs` as the stability boundary. With two slots of `1000 operations/s` and `λ = 1000`, `Pwait = 1/3` and `W = 4/3 ms`. With two independent M/M/1 replicas and an even Poisson split, each sees `λᵢ = 500` and the route-weighted mean is `2 ms`. Independent replicas use their own `λᵢ` and `μᵢ`; the group analytical mean is `Σ λᵢWᵢ / Σ λᵢ` if every positive-rate branch is eligible and stable. MVP latency uses the fluid estimates below for either topology. Expose per-replica M/M/1 only as a comparison for suitable inputs and use Erlang C for an optional homogeneous shared-pool comparison. With unequal rates or another binding resource cap, the shared-pool analytical comparison is unavailable. See [Victoria University of Wellington M/M/1 and M/M/c notes](https://homepages.ecs.vuw.ac.nz/~schukova/SCIE201/Lectures/Lecture9_final2018.html).

### Transient estimates and modeled percentiles

- **Queue-tail estimate.** At a tick boundary, a hypothetical infinitesimal arrival behind `B` retained operations waits approximately `B/μeff` seconds if service stays available at that rate and FIFO holds. Use the current tick's end backlog and capacity for a post-tick diagnostic, with null if capacity is zero even when `B = 0`. Add the applicable service delay once if reporting the hypothetical stage response. The estimate ignores future faults, ongoing work within the preceding tick and job-size variability. A positive `B` can yield a finite delay even during sustained overload of a bounded queue.
- **Successful parcel delay.** For a parcel served at tick start `t` after first entering that stage at tick start `e`, add `(t − e) + serviceDelayMs` to its cumulative estimate. New work sees zero retained wait in that tick. Preserve `e` across retained ticks including outages. `serviceDelayMs` is the configured baseline operation time (default `1000/μslot` for a positive-rate service slot, or a separately configured value for routing/token nodes). A configured delay replaces the reciprocal; it does not stack with it. Require a finite time when service is possible. The rate limits flow, and the delay estimates elapsed time without postponing propagation. Add configured end-to-end network delay per edge traversal once, representing the link's required request/return delay. A serial path sums stages and links, while an all-required parallel join takes the maximum cumulative delay for the same mass interval. Async handoff includes only stages through enqueue acknowledgment.
- **Mean and percentiles.** For successful external parcel slices in a completion window with modeled delays `ℓᵢ` and mass `mᵢ`, the mean is `Σ mᵢℓᵢ / Σ mᵢ`. Sort by numeric delay then canonical slice order, coalesce equal delays, and take p95 as the smallest delay whose cumulative mass reaches `0.95 × Σ mᵢ`. This is the weighted quantile of modeled completions. If any successful slice has unavailable modeled delay, return `unavailable` and null estimates for that window, with coverage counts. For zero successes return `noSuccesses` with null latency. Do not average percentiles between windows or add analytical queue wait or queue-tail delay to these parcel estimates. The MVP p95 can miss real tail effects, particularly within-tick waits and service/network variance. Any later p99 must use a defensible distribution or sample set.

Completion counts, backlog and failure reasons are measured within the simulation. Parcel latency, tail delay and analytical means carry distinct methodology/status fields. All are estimates for infrastructure.

## Node behavior

| Kind | Mathematical behavior |
| --- | --- |
| API gateway / server (`api`) | Apply bounded FIFO service with configured capacity, queue and stage delay. Report admission, completion and explicit rejection. A successful local completion continues to a typed next stage or response terminal. Post-processing dependency failures are external failures even if the API already completed local work. |
| Load balancer (`loadBalancer`) | Apply its own bounded FIFO service, then split completed parcels over eligible `balance` edges. Equal routing uses weight 1 per healthy target. Weighted routing uses configured weights. Capacity-aware routing, where enabled, uses the target's pre-tick `μeff` as weight. Scheduled offline targets and destinations with zero capacity are ineligible. Redistribute new work over the eligible set and emit `noHealthyRoute` if it is empty. Partial throttling receives its configured weight in equal/weighted modes. Existing parcels stay at their assigned replica, and queue overflow never triggers implicit rerouting. |
| Redis cache (`cache`) | Apply lookup capacity and delay to read parcels. `hits = processedReads × h`, `misses = processedReads − hits`, where `h` is configured. Cache hits finish the modeled read. Each miss creates one downstream read via `cacheMiss`. A write passed through by the declared `cacheWrite` class role generates one downstream write. An explicitly configured bypass uses `cacheBypass`. Both pass-through cases skip lookup capacity and delay, including during outage. Otherwise lookup overflow/outage fails, with no implicit fail-open mode. TTL, eviction and warming are outside this model. At `1000` processed reads/s and `h = 0.8`, downstream sees `200` reads/s. For fully successful, stationary paths the mean is lookup delay plus `(1 − h) × mean downstream delay`; with failures or differing waits, compute from successful outcome parcels. |
| PostgreSQL (`database`) | Read and write classes default to one local operation of homogeneous cost each and share the bounded FIFO budget. Configure operations/s and service delay for the chosen mix. An optional homogeneous connection cap with `p` connections and configured mean hold time `s > 0` seconds limits `μeff` to `min(μeff, p/s)`. It approximates concurrency without locking or connection scheduling. Rates for storage, I/O or charged operations belong in the cost catalog. Query plans, transactions, locks, disks and replication lag are outside the model; performance inputs are design assumptions. |
| Message queue (extension) | Accept one message per producer parcel, with separate ingress enqueue rate `μenq`, dequeue rate `μdeq`, retained FIFO storage `Qmsg`, and a dedicated worker destination. At tick start dispatch a FIFO prefix of existing messages of size `D = min(B, μdeq × d, workerCredit)`. Then enqueue `E = min(A, μenq × d, Qmsg − (B − D))`; `Bnext = B − D + E`, and `A − E` fails with rate/storage reasons (apply the rate limit first). Offline dispatch and enqueue are zero and a configured loss policy may discard retained messages. A successful enqueue immediately acknowledges the synchronous request once. Store the message even if the worker is unavailable. |
| Worker (extension) | With `c` active slots of rate `μslot`, service FIFO at `c × μslot` operations/s and bounded `Qworker`; one operation per dispatched message. Worker credit is `max(0, Cworker + Qworker − Bworker)` after faults, or zero while offline. Each dedicated worker accepts only that queue as input. Dispatch consumes that credit so worker admission cannot overflow. A completion updates asynchronous counts without changing synchronous acknowledgment or p95. Run time starts at least one tick after enqueue. |
| Rate limiter (extension) | With tokens `T`, burst limit `K`, refill rate `r` tokens/s and initial `T₀ ∈ [0,K]` (default `K`), refill before admission: `R = min(K, T + r × d)`, `admitted = min(A,R)`, `Tnext = R − admitted`, `rejected = A − admitted`. One token per request-equivalent. Fractions stay in the bucket and there is no waiting queue. Rejected requests have reason `rateLimited`. Offline freezes tokens and rejects arrivals. Effective tick budget is `R` online; admission divided by `R` measures token use. Larger ticks can lose refill above the burst cap before serving arrivals. See [RFC 2697 for token-bucket metering](https://datatracker.ietf.org/doc/html/rfc2697). |
| AI API (extension) | Apply configured capacity, queue, service delay and model fault intervals. Per-call or token charges are based on the configured charge trigger, with input/output token counts per billed operation and independently configured price units. Calls and billed quantities are simulated locally; no provider requests or current-price assumptions are built in. |

## Graph routing and outcome accounting

`next` continues along a single synchronous edge; `balance` selects one eligible path by fraction; `cacheMiss`, `cacheWrite` and `cacheBypass` are class-specific continuations. Terminal roles expressly declare response, cache-hit completion or, for the extension, durable enqueue acknowledgment within the modeled queue. For ordinary weighted routing, a parcel of mass `m` and eligible weights `wᵢ` contributes `m × wᵢ/Σwᵢ` on edge `i`, through contiguous subintervals assigned in edge ID order. The final branch receives the residual. No route yields a failed path. Multiple independent incoming edges merge in deterministic FIFO arrival order without implying a join.

Explicit fan-out is an extension using a validated, non-nested fork and paired all-required join. Branches do not intersect before the join, and terminate at the join or with explicit failure. Branches cannot acknowledge async work. Fan-out copies the same identity interval to each required branch, charging one new internal operation on every branch visit. The join maintains disjoint intervals per cohort and branch status. Split those intervals at every branch success or failure boundary; for each resulting atomic slice, emit a single parent continuation when all branches succeed, or fail once on the first recorded failure. Break simultaneous failure ties by branch edge ID, then reason code. Already spawned branch work may still consume capacity after the parent fails. Keep terminal status for those intervals until outstanding branch references retire; subsequent arrivals at the join update branch accounting only. Unresolved parent slices stay pending at the horizon. A `join` is a virtual zero-delay synchronization role; it has no service limit, and its outgoing continuation sees the maximum cumulative delay of the participating slices.

At system level each ingress slice ends in exactly one synchronous category: `success` (including acknowledged enqueue), `failed` (including rejected, lost or unroutable), or `pending`. Record `acknowledged` as a subset of success. Successful request rate includes exactly one completion per successful parent mass. Admission and completion counters at stages measure local work, and fan-out can make their sum larger than external requests. Every acknowledged message is separately in exactly one async category: completed by the worker, lost after enqueue or pending in the message queue or worker. Enqueue rejection has no acknowledged message. Async loss never retroactively removes a prior acknowledgment. At the horizon:

```text
offeredExternal = success + failed + pending
acknowledged = asyncCompleted + asyncLost + asyncPending
```

## Faults and recovery

Each event specifies `id`, `nodeId`, integer `startMs` and positive `durationMs`, capacity factor (`0` for outage), and can target an individual shared-pool slot. Independently queued replicas have separate node IDs. Require `startMs` and `endMs = startMs + durationMs` to fall on tick boundaries (allow an end at the horizon). Reject misaligned events with the affected boundary. Intervals are half-open. At the same time expire ending events, activate starting events, and compare old and new effective health. Emit end events before start events, ordered by node, slot and event ID within each group. The active factor is the minimum of factors targeting the same resource, with default 1; apply node-wide and slot factors by minimum per slot before summing. A shared pool can degrade heterogeneously for flow, which makes Erlang C unavailable for that interval.

On entering a scheduled outage, the default `drop` policy loses all prior queued work and rejects new work. `retain` preserves prior work but rejects new arrivals; `retainAndAdmit` also accepts new work up to queue capacity for ordinary service nodes. Loss is recorded once at the boundary as `outageQueueLoss`. No carried in-service requests exist in the fluid model. In a shared pool, a failed slot reduces service capacity and the pool's queue policy applies only when the entire node enters an outage. Limiter and message-queue admission stays closed while offline. Recovery restores capacity according to remaining active factors, reopens admission and drains retained FIFO work. Load balancers redistribute only new routing decisions. An outage can fail synchronous descendants' parents through actual routed paths or overload surviving replicas or shared dependencies. There is no automatic transitive health override. Proactive dependency propagation, retries, circuit breakers and feedback loops require separate versioned policies and are outside v1.

## Metrics and bottleneck diagnosis

Count flows by tick before sampling. Report event counts and mass separately. For a window `[a,b)` aligned to tick boundaries (or ending at `H`), include all ticks whose start is in the window and use elapsed simulated seconds for rates. Use `Σprocessed/ΣC` for utilization (zero if `ΣC = 0`, with capacity status) and `ΣA/ΣC` for offered load (null if denominator is zero). Use duration-weighted end-of-tick queue depth for an approximate window mean, maximum observed endpoint depth for peak, and post-fault queue growth summed over ticks for net growth attributable to arrivals/service. Keep snapshots at boundaries for pending and use terminal tick windows for completion statistics. Output chart windows partition the run into deterministic groups of contiguous whole ticks. Acceptance windows are independent of chart downsampling. Preserve fault events and health transitions by timestamp; reports use snapshot or window scope explicitly.

Assign per-tick state by first matching rule below. Compare work counts, rather than dividing by zero, using `ε` for excess/growth. Collect all applicable reason codes in the listed order even where the state is already decided. Warnings use configurable thresholds, with default utilization `0.80`, occupancy `0.80`, saturation utilization `0.99`, and an optional stage queue-tail latency budget in ms. Validate `0 ≤ warningUtilization ≤ saturationUtilization ≤ 1` and finite budgets. Emit transition events when the state or reason set changes.

| State | Conditions and reason codes |
| --- | --- |
| Offline | Active outage leaves the node with no healthy execution capacity (`outage`). |
| Overloaded | Rejected mass due to exhausted capacity (`capacityRejected`), offered work exceeds budget (`offeredExceedsCapacity`) or post-fault backlog grows above tolerance (`queueGrowing`). Treat a configured zero rate plus demand as zero capacity under load (`noCapacity`). For token buckets use the token budget; for message queues use enqueue rate/storage and dequeue/worker credit with separate counters. |
| Saturated | Positive capacity and utilization reaches the saturation threshold (`nearCapacity`). |
| Warning | Dependency or route failure (`dependencyFailed`), nonzero partial degradation (`degraded`), high utilization (`highUtilization`), high occupancy (`highQueueOccupancy`) or the queue-tail estimate plus baseline service delay exceeds the configured stage latency budget (`latencyBudget`). |
| Healthy | None of the conditions above applies. Idle healthy nodes may report zero utilization. |

Record contributing node, interval, capacity, offered/processed work, backlog change, occupancy, rejected work, terminal reasons, unavailable dependencies and any relevant delay estimate. Attribute a dependency failure to the rejecting destination when known, and retain the caller reference for explanation. Rank flagged nodes by lexicographic tuple: offline, overloaded, saturated, warning; then descending local capacity-rejected plus outage-lost work; then descending positive queue growth; then descending utilization; finally ascending node ID. Only compare counts from the same window and operation unit. Where nodes use different work units, compare their rejected-plus-lost fraction of presented work (`A + B₀`) and growth relative to `Q`, using zero for an undefined ratio. Rank a window on the worst tick state within it and aggregate the contributing flows for tie-breaking. Include the constraining configured budget and demand when explaining a throughput restriction. Label this priority heuristic; the M/M/1 and M/M/c stability boundaries follow from different assumptions about unbounded queues.

## Cloud cost

Use a versioned USD catalog with units and a configured billable inventory. Separate recurring metered units from priced usage. For `h = H/3,600,000` hours:

```text
fixedHourly = Σ(provisionedInstances × USD/instance-hour)
            + Σ(fixedUnits × USD/unit-hour)
            + Σ(provisionedGiB × USD/GiB-hour)
usageUSD = Σ(quantity during horizon × USD/pricingUnit)
horizonUSD = fixedHourly × h + usageUSD
projectedHourlyUSD = fixedHourly + usageUSD/h
projectedMonthlyUSD = projectedHourlyUSD × 730
costPerSuccessUSD = horizonUSD / successfulExternalMass
```

Provisioned capacity remains billable during modeled outages. For transfer, quantity is traversals charged on configured edges times bytes per traversal divided by `2³⁰` bytes/GiB. Bill request counts at the explicit `admitted`, `processed` or `enqueued` meter defined by the rate key and normalize by the bundle size. AI token charge is `billedCalls × (inputTokens × USD/inputPricingUnitTokens + outputTokens × USD/outputPricingUnitTokens)`, with independent bundle denominators. Use configured quantities and label price assumptions; use no implicit bidirectional transfer or provider tiering. Monthly input rates (including the demo) are stored as integer cents per unit-month and converted exactly through 730 hours. Include catalog version, currency, window, quantities, units and assumptions in line items. A missing applicable price makes the total and dependent metrics null with an incomplete status and list of missing rates; known lines can still be shown. An explicit zero rate is valid. If successful external mass is zero, cost per success is null with reason `noSuccesses`.

Use exact rational decimal arithmetic at the cost boundary (integer rate amounts and `bigint` intermediates are sufficient), converting finite simulated quantities using their canonical decimal representation. Round each displayed currency line to nearest cent, ties up for nonnegative amounts, then sum displayed cents for the corresponding total. Compare totals by subtracting displayed integer cents. Compute ratios from unrounded values and format separately so small unit costs remain visible. Serialize minor-unit amounts as decimal strings and validate any converted chart value for finiteness. The horizon total is cost accrued **inside the model**. Projections assume the same inventory and recurring usage intensity over 730 hours, so a burst or outage-heavy run can skew the projected bill. Use the same traffic, horizon, fault and catalog for comparisons, and report throughput, success rate, p95 coverage and cost deltas together. Example E's rates and demo rates are illustrative USD values.

## Implementation contracts

The shapes below are TypeScript-oriented pseudocode. Aliases document units; `domain/` validates runtime input as `unknown` and creates readonly normalized values. Config extensions use discriminated variants and fail validation unless enabled in the model version. The architecture's `Scenario`, `RunInput` and `RunResult` retain their worker and persistence boundaries.

```ts
type Ms = number
type Mass = number
type WorkPerSecond = number
type Id = string
type Segment = { startMs: Ms; endMs: Ms; startRps: number; endRps: number }
type TrafficProfile =
  | { kind: 'segments'; segments: readonly Segment[] }
  | { kind: 'periodic'; periodMs: Ms; segments: readonly Segment[] }
type FailureEvent = {
  id: Id; nodeId: Id; slotId?: Id; startMs: Ms; durationMs: Ms; factor: number
}
type Scenario = {
  durationMs: Ms; profile: TrafficProfile; classes: readonly TrafficClass[]
  failures: readonly FailureEvent[]
}
type SimulationConfig = {
  engineVersion: string; stepMs: Ms; seed: number; maxSamples: number
  measurementWindows: readonly TimeWindow[]; healthThresholds: HealthThresholds
}
type ServiceConfig = {
  capacityOpsPerSecond: WorkPerSecond; queueLimitOps: Mass; serviceDelayMs?: Ms
  outageQueuePolicy: 'drop' | 'retain' | 'retainAndAdmit'
}
type NodeConfig = { id: Id } & (
  | { kind: 'api'; service: ServiceConfig; responseTerminal: boolean }
  | { kind: 'loadBalancer'; service: ServiceConfig; routing: 'equal' | 'weighted' | 'capacityAware' }
  | { kind: 'cache'; service: ServiceConfig; hitRatio: number }
  | { kind: 'database'; service: ServiceConfig; responseTerminal: boolean; connections?: ConnectionCap }
  | ExtendedNodeConfig
)
type EdgeConfig = { id: Id; sourceId: Id; targetId: Id; networkDelayMs: Ms } & (
  | { role: 'next' | 'cacheMiss' | 'cacheWrite' | 'cacheBypass' }
  | { role: 'balance'; weight?: number }
  | ExtendedEdgeRole
)
type ArchitectureGraph = { ingressNodeId: Id; nodes: readonly NodeConfig[]; edges: readonly EdgeConfig[] }
type SimulationState = {
  tick: number; nodeQueues: ReadonlyMap<Id, readonly Parcel[]>; balances: ReadonlyMap<Id, Mass>
  activeFaultIds: readonly Id[]; joins: readonly PendingJoin[]; totals: Counters
}
type TickInput = {
  time: TimeWindow; state: SimulationState; graph: CompiledGraph
  scenario: Scenario; config: SimulationConfig
}
type TickOutput = {
  nextState: SimulationState; nodes: readonly NodeMetrics[]; system: SystemMetrics
  events: readonly SimulationEvent[]; successfulDelays: readonly WeightedDelay[]
}
type NodeMetrics = {
  nodeId: Id; offeredOps: Mass; admittedOps: Mass; processedOps: Mass; rejectedOps: Mass
  lostOps: Mass; backlogOps: Mass; queueGrowthOps: Mass; serviceBudgetOps: Mass
  utilization: number; offeredRatio: number | null; queueTailMs: number | null
  stageStatus: 'available' | 'degraded' | 'outage' | 'zeroCapacity'; reasonCounts: ReasonCounts
}
type SystemMetrics = {
  offered: Mass; succeeded: Mass; failed: Mass; pendingAtEnd: Mass; acknowledged: Mass
  asyncCompleted: Mass; asyncLost: Mass; asyncPendingAtEnd: Mass; successfulPerSecond: number
  latency: { status: 'modeled' | 'noSuccesses' | 'unavailable'; meanMs: Ms | null; p95Ms: Ms | null; covered: Mass }
}
type BottleneckReport = { nodeId: Id; window: TimeWindow; state: HealthState; reasons: readonly ReasonCode[]; signals: NodeMetrics }
type CostReport = {
  catalogVersion: string; currency: 'USD'; lines: readonly CostLine[]; missingRateKeys: readonly Id[]
  status: 'complete' | 'incomplete'; horizonCents: string | null
  projectedHourlyCents: string | null; projectedMonthlyCents: string | null
  costPerSuccessUsd: string | null; costPerSuccessStatus: 'available' | 'noSuccesses' | 'incomplete'
}
type SimulationResult = {
  engineVersion: string; snapshot: NormalizedSimulationInput; samples: readonly WindowMetrics[]
  summary: SystemMetrics; nodeSummaries: readonly NodeMetrics[]; events: readonly SimulationEvent[]
  bottlenecks: readonly BottleneckReport[]; cost: CostReport
}
```

`TimeWindow` is `{startMs,endMs}`. `TrafficClass` identifies a read/write class, ingress fraction and its validated path roles. `Parcel` carries the interval identity, class, enqueue time, delay and optional join/async context. `ExtendedNodeConfig` contains the message queue (`enqueueOpsPerSecond`, `dequeueOpsPerSecond`, `queueLimitMessages`, `workerId`, delay, outage policy), worker (slots plus service configuration), limiter (refill, burst, initial balance, delay), AI service (service plus token meters) or virtual join role. `ExtendedEdgeRole` declares async dispatch, fan-out branches with join ID, or join continuation. `ConnectionCap` is `{maxConnections, holdSeconds}`. `WeightedDelay` carries `{delayMs,mass}`. `ReasonCounts` maps stable reason codes to work mass. Health thresholds, states and reasons follow [Metrics and bottleneck diagnosis](#metrics-and-bottleneck-diagnosis). `CostLine` has a rate key, rate quantity, unit, line totals in cents and rate provenance.

```text
compileGraph(graph, scenario, config): validate -> canonical order, indexed edges, windows, fault boundaries
initialize(compiled): empty state and configured balances
for each tick window:
    applyFaultBoundary -> capacity and queue-loss records
    integrateTraffic -> ingress parcels
    for each node in compiled order:
        advanceNode -> FIFO state, reasons and completed parcels
        route / split / join -> typed downstream inboxes or outcomes
    foldTick -> window metrics, diagnosis and successful delay mass
    enforce accounting and deterministic resource budgets
finalize -> bounded series and run summary
orchestrate -> estimateCost, recommendations, transport metadata
```

`integrateTraffic`, `advanceNode`, `route`, `join`, `diagnose` and `estimateCost` are input/output computations; local scratch mutation may implement the state transition without mutating the run snapshot. `simulation/` owns graph execution and accounting, `cost/` owns decimal rates and charges, `optimization/` consumes reported evidence, and the worker adapter and UI handle transport and rendering. The worker result wrapper can supply cost after the core completes. Runtime cancellation and versioning follow [the worker protocol](architecture.md#deterministic-replay-and-worker-protocol).

With `V` nodes, `E` edges and `T` ticks, compile stable topological order in `O((V + E) log V)` with a ready heap and sorted adjacency (or `O((V + E) log(V + E))` including arbitrary edge sorting). Base traversal costs `O(T × (V + E))`. Add traffic breakpoints visited, fault transitions and work over actual parcel fragments, with ordered join split/merge and quantiles bounded by `O(F log F)` for `F` total fragment/latency updates using indexed intervals and sorted weighted delays. Working memory is `O(V + E + liveFragments + distinctDelayValues + retainedMetrics + retainedEvents)`. Summarize queues and quantiles as windows close; do not retain every parcel ever generated. An explicitly configured measurement window can keep a separate accumulator.

Initial implementation budgets for browser verification are 64 nodes, 128 edges, 600,000 ms horizon, step 10–1000 ms, at most 12,000 ticks, 1,024 total profile segments/classes/events, 16 additional measurement windows, 600 chart samples, 16,384 live parcels or join fragments, 1,000,000 cumulative fragment and metric-accumulator updates, and 10,000 ordered fault or health events. Bound individual service/arrival rates to `10⁶/s` and queue limits to `10⁷` work units for v1. Cap optional parallel groups at four fan-out branches and 64 service slots. Exceeding a predictable input limit is a validation error; exceeding a dynamic budget terminates with a deterministic resource-limit error and no successful partial result. These are proposed guardrails pending browser measurement. Preserve all accounting totals before downsampling. The reference vectors establish mathematical expectations; actual Node-to-worker replay, browser timing, persistence and the deployed demonstration require implementation checks.

## References

- For event lists, simulated clock advancement and discrete-event semantics. [TU Wien Modelling and Simulation Cookbook](https://modelling-and-simulation-cookbook-5355d2.git-pages.tuwien.ac.at/notebooks/discrete-event-simulation/discrete-event-simulation-basics/)
- For Markovian queues, M/M/1 and Little's Law. [MIT OpenCourseWare lecture 5](https://ocw.mit.edu/courses/1-203j-logistical-and-transportation-planning-methods-fall-2006/resources/lec5/)
- For the common queue, identical servers and M/M/c stability. [Victoria University of Wellington lecture 9](https://homepages.ecs.vuw.ac.nz/~schukova/SCIE201/Lectures/Lecture9_final2018.html)
- For token refill, burst limits and metering terminology. [RFC 2697](https://datatracker.ietf.org/doc/html/rfc2697)
