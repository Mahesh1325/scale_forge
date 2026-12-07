# ScaleForge product requirements

[SF-UND-001 (#4)](https://github.com/Mahesh1325/scale_forge/issues/4) defines the owner-approved Phase 5 scope. The success criteria are proposed acceptance targets. Throughput and cost expectations require Plan-stage model justification. Implementation verification is pending.

## Problem and target users

Static architecture diagrams show how components connect. Developers still need to reason about when traffic overwhelms a shared dependency, what a component outage does to throughput, and what a proposed fix costs. Testing those questions on provisioned infrastructure takes time and money. ScaleForge gives users an interactive model they can run, change and compare before provisioning.

| Target user | Job to accomplish |
| --- | --- |
| Backend and cloud engineers, including small startup teams | Compare capacity and resilience choices for a proposed service and explain the cost trade-off to teammates. |
| Computer science students and system design interview candidates | Practice following request flow, predicting a bottleneck and explaining the effect of a design change using repeatable results. |

**End-to-end MVP workflow.** Open a starter architecture or draw a request path, configure node limits and traffic, and run a baseline. Apply a spike and a node outage, inspect the metrics and bottleneck, then implement a suggested change. Replay the same workload and fault schedule, compare outcomes and monthly estimates, then save and reopen the design and scenario.

## Functional requirements

| ID | Priority | Requirement and acceptance condition |
| --- | --- | --- |
| SF-FR-01 | MVP | Drag a load balancer, API server, cache and database onto a canvas. Move and remove nodes, create and remove directed connections, and edit capacity, service delay and queue limits for modeled nodes. Provide latency and cache-hit inputs where applicable. A runnable graph identifies one ingress and a path to a response. |
| SF-FR-02 | MVP | Run a deterministic TypeScript simulation for configurable baseline and spike traffic in requests per second. Allow the user to reset and replay an identical run, including its fault schedule. Meet SF-SC-01. |
| SF-FR-03 | MVP | Plot offered load, successful throughput, failed requests and estimated p95 response latency for successful requests. Show per-node utilization and queue depth with units on a shared timeline. Use a clear empty state for percentile windows with no successes. |
| SF-FR-04 | MVP | Schedule a node outage and recovery. Identify the limiting node during sustained overload and explain it with a metric such as rising queue depth or capacity utilization. Distinguish capacity saturation from a component outage. Meet SF-SC-02 and SF-SC-03. |
| SF-FR-05 | MVP | Itemize an illustrative monthly USD estimate from configured node quantities and documented example rates. Recommend one concrete change linked to the observed bottleneck or outage, then compare the baseline and revised runs and display the cost delta. Meet SF-SC-04. |
| SF-FR-06 | MVP | Save and reopen an architecture with workload and fault settings in the same browser across reloads. Offer two editable starter templates for a single-API path and a replicated API path. Starting a template creates an independent copy. Meet SF-SC-05. |
| SF-FR-07 | Desirable | Model queues and worker pools, offer configurable rate limiting, and add separate traffic patterns or a few documented provider price presets. |
| SF-FR-08 | Stretch | Add account-backed cross-device storage, shareable designs, and multi-region or autoscaling scenarios. |

## Non-functional requirements

| ID | Priority | Requirement and acceptance condition |
| --- | --- | --- |
| SF-NFR-01 | MVP | Validate unsupported cycles, disconnected request paths, invalid numeric values and incompatible connections. Identify the problem before running and preserve the current design for correction. |
| SF-NFR-02 | MVP | Keep simulation and cost calculations testable independently of the UI. Record the scenario, engine and cost model versions, and price inputs needed to replay the acceptance run. For the demo fixture, successful requests, failed requests and remaining in-flight requests account for all offered requests. |
| SF-NFR-03 | MVP | Make the deployed demo usable on a desktop without sign-in. Give controls readable labels and visible keyboard focus, and identify failures in text as well as by color. Meet SF-SC-06. |
| SF-NFR-04 | MVP | Label performance and cost figures as estimates. Expose model limits, units and rate assumptions near the results or through a direct link. |
| SF-NFR-05 | Desirable | Support keyboard-only canvas editing and a small-screen results view. |

## Demonstration and success criteria

**Demo fixture.** Open the single-API starter for a read-heavy storefront. Start with a load balancer rated for 1,200 requests/s, one API server rated for 600 requests/s with a 300-request queue, and a database rated for 1,200 requests/s. Each admitted request makes one database read. Use fixed service-delay inputs of 2 ms at the balancer, 20 ms at the API and 10 ms at the database. Offer 300 requests/s for simulation seconds 0–20, then 900 requests/s for seconds 20–60. Disable API A during seconds 40–50. Use half-open time intervals throughout.

**Live sequence.** Show healthy baseline throughput, then follow the queue and failure indicators as the spike and outage play out. Accept the recommendation to add API B with the same capacity and queue limit. Connect it to the load balancer and database. Split traffic evenly across healthy APIs and route to the surviving API during the fault. Replay the same traffic and the same API A outage. Compare side by side, explain the cost of restoring partial service during the outage, and reload to reopen the saved design. This fixture uses illustrative monthly rates of $10 for the load balancer, $20 per API server, and $30 for the database.

| ID | Measurement method | Pass condition |
| --- | --- | --- |
| SF-SC-01 | Compare exported or captured engine metric series across three runs with identical graph, configuration and fault schedule on one engine version. | Numeric series and bottleneck events match exactly. Request counts balance at the end of every run. |
| SF-SC-02 | Derive expected successful throughput from the load model for the original design over seconds 5–20 and for both designs over seconds 30–40. Compare those expectations with captured output and inspect node metrics. Repeat the spike comparison with a changed API capacity. | Each average meets its independently derived expectation within the documented tolerance. The original fixture identifies the API bottleneck, its queue reaches the modeled depth, and replication improves spike throughput. |
| SF-SC-03 | Derive and compare expected successful throughput during seconds 42–48 for both designs using the fault, routing and in-flight rules. Inspect fault labels and recovery. | Both averages meet their independently derived expectations within the documented tolerance, and the surviving replica restores partial service. API A is visibly marked unavailable during the fault and available again after recovery. |
| SF-SC-04 | Independently calculate monthly line items, totals and the delta using the documented cost model and configured quantities and rates. Repeat after changing the API unit rate. | The UI matches the independently calculated line items, totals and deltas for both rate inputs at the documented currency precision. It attributes the change between designs to API B and shows the rate assumptions. |
| SF-SC-05 | Save the replicated design and scenario, reload in the same browser, reopen and compare the graph configuration, workload and fault schedule. | All saved inputs round-trip and replay produces the same numeric series and events. |
| SF-SC-06 | Time a dry run from opening the deployed starter to showing the comparison and saved design in a current desktop browser. Record browser and machine details. | Complete the sequence in four minutes or less with no sign-in, external service provisioning or manual recovery from an error. |

The Plan stage will derive expected throughput from offered load, capacity along reachable paths, routing during faults, and the behavior of queued and in-flight requests. It will specify time steps, event ordering and percentile calculations, and document the numeric expectations and any model-justified tolerance before testing. The cost model will define quantities, rates and rounding. At runtime, the simulator and cost estimator must calculate outputs from the selected inputs. Acceptance checks will compare captured outputs with independent calculations.

## Assumptions, constraints and risks

- **Model.** The MVP supports directed acyclic request paths, configured capacities, bounded queues and fixed per-node delays. Each node uses explicit parameters. Cache hit ratio is an input, and pricing uses fixed disclosed sample rates.
- **Delivery.** Plan for Next.js and TypeScript, with Vercel as the deployment target. Retain Supabase integration for online persistence on the production roadmap and define its data model and integration boundaries in the Plan stage. Browser storage covers the MVP save-and-reopen flow and is scoped to that browser and site origin.
- **Schedule and demo risk.** Validate and rehearse the complete storefront flow before expanding node types or persistence. Keep a starter fixture available in the deployed app so the demo can start without configuring an account or external infrastructure.
- **Model and pricing risk.** Simplified inputs can produce misleading conclusions when taken out of context. Surface rate and delay assumptions, verify request accounting, and use consistent workload and pricing inputs for comparisons.
- **Out of scope for this challenge build.** Cloud provisioning, load generation against external systems, production telemetry ingestion, billing reconciliation and guarantees of production performance, availability or spend.
