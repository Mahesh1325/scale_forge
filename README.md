# ScaleForge

### Live System Design Load & Cloud-Cost Simulator

**Design. Simulate. Break. Optimize. Scale.**

![Status](https://img.shields.io/badge/status-in%20development-orange)
![Challenge](https://img.shields.io/badge/challenge-GFG%2030--Day%20Codex-blue)

> A flight simulator for backend architecture: design systems, stress-test them, understand their bottlenecks, and explore infrastructure cost trade-offs without provisioning cloud resources.

## The problem

Traditional system design tools help developers draw architecture diagrams, but a static diagram does not explain how a system behaves as traffic increases, infrastructure becomes saturated, or components fail. Experimenting with real cloud infrastructure can be expensive and time-consuming.

ScaleForge aims to bridge that gap with an interactive architecture builder and deterministic simulation engine, making system behavior observable before deployment.

## Planned capabilities

### 1. Visual Architecture Canvas

- Drag-and-drop architecture builder with configurable nodes and connections.
- Model request and data flow between components.
- Configure node capacities and resource limits.
- Support API gateways, API servers, load balancers, Redis caches, PostgreSQL databases, message queues, workers, rate limiters and AI API nodes.
- Save and load architectures, and start from one-click templates.
- Visualize traffic flow and node health.

### 2. Live Load & Crash Simulator

- TypeScript-based deterministic simulation engine.
- Adjustable incoming requests per second, traffic patterns and sudden traffic spikes.
- Queueing and capacity-based mathematical models.
- Estimated throughput, latency, utilization, queue length, cache hit rate and failed requests.
- Detection of bottlenecks, queue overflows and overloaded nodes.
- Explore infrastructure failures and their impact on system behavior.

### 3. Cloud-cost exploration

The project aims to help users understand how architecture choices and scaling affect estimated infrastructure costs. Detailed pricing models, supported providers and optimization workflows will be documented as the architecture is finalized.

## Intended users

Software developers, backend and cloud engineers, computer science students, system design interview candidates, software architects and startup engineering teams.

## Intended workflow

1. Design an architecture using configurable components.
2. Connect components to describe traffic and data flow.
3. Set workload and capacity assumptions.
4. Run a simulation and observe estimated system metrics.
5. Introduce traffic spikes or failures and identify bottlenecks.
6. Modify the architecture and compare results, including estimated costs when supported.

## Architecture and technology

ScaleForge is planned around a TypeScript-based deterministic simulation engine, a visual architecture editor and a metrics presentation layer. The simulator should keep model assumptions explicit and produce reproducible results for the same inputs and simulation configuration.

The following are proposed engineering boundaries, not completed components:

```mermaid
flowchart TD
    A[Architecture Canvas] --> B[Architecture and Workload Model]
    B --> C[Deterministic Simulation Engine]
    C --> D[Metrics and Bottleneck Analysis]
    C --> E[Cost Estimation]
    D --> F[Interactive Results]
    E --> F
    F --> A
```

The [product requirements](docs/requirements.md) define the MVP, the [system architecture](docs/architecture.md) defines its boundaries, and the [simulation engine specification](docs/simulation-models.md) defines its formulas and replay behavior.

## Development status

The simulator workspace opens single-API and replicated starters. Add and move infrastructure nodes, connect them, edit their configuration and save a validated design in the same browser. The workspace can use bundled starters when the template service is unavailable. Select **Run simulation** to see request counts, throughput and modeled p95 latency for the current architecture. A dedicated browser worker executes the deterministic model.

| Milestone | Status |
| --- | --- |
| Repository and local application scaffold | Implemented |
| Architecture and simulation model design | Architecture approved and model specification documented |
| Visual architecture canvas | Editing, validation, starter selection and browser persistence implemented. |
| Live load and failure simulation | Workload editing, scheduled faults, deterministic replay and timeline playback implemented. |
| Cost estimation | Illustrative provisioned rates, line items and a [replica comparison walkthrough](evidence/04-Build/SF-COST-001.md). |
| Testing, security and quality review | Planned |
| Live deployment and demonstration | Planned |

## Run locally

Use Node.js 24 and pnpm 12.26.0. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Open http://localhost:3000 and choose **Launch Simulator** to visit `/simulator`. Both routes work without credentials. Run `pnpm run lint`, `pnpm run typecheck` and `pnpm run build` to verify the scaffold. On Windows PowerShell, use `pnpm.cmd` if execution policy blocks the script shim.

### Account storage and deployment

Public routes work without configuration. To enable account storage, copy [.env.example](.env.example) to ignored `.env.local`. In the intended Supabase development project's **Connect** dialog, copy the project URL and publishable key to the corresponding variables. Restart Next.js. At `/designs`, sign in with an existing confirmed email/password user, choose **Use storefront starter**, save and reopen a design. Editing and saving an open design appends a revision. Anonymous template reads are available at `/api/templates`; HTTP 503 indicates missing configuration or an unavailable service.

Match the project's reference in Dashboard → Project Settings → General to the owner-approved development target. With the Supabase CLI authenticated locally, use `supabase link --project-ref <approved-ref>`, inspect `supabase migration list --linked` and `supabase db push --linked --dry-run`. Apply with `supabase db push --linked` only if the pending versions match the checked-in migrations and the target is confirmed. Reconcile any preexisting schema/history discrepancy before proceeding. The second migration atomically creates a design and its first revision under the caller's RLS identity.

In the existing Vercel project, verify Settings → Git points to `Mahesh1325/scale_forge`, production branch `main`, and Settings → Build and Deployment uses Node 24 and repository root. The repository selects Next.js and the pinned pnpm via Corepack. Set `ENABLE_EXPERIMENTAL_COREPACK=1` and the two public variables in Settings → Environment Variables for **Preview**, using the approved development database. Configure **Production** separately with its approved target before an authorized merge. Rebuild the preview after environment changes. A Git push should produce a deployment tied to the PR commit. Verify `/`, `/simulator`, `/designs` and `/api/templates` on that deployment.

Run `node --test supabase/tests/documents.mjs` for local decoding checks. For hosted verification, configure two distinct, confirmed, disposable email/password accounts in Supabase Authentication → Users. In ignored `.env.test.local`, set `SF_TEST_PROJECT_REF`, `SF_TEST_A_EMAIL`, `SF_TEST_A_PASSWORD`, `SF_TEST_B_EMAIL` and `SF_TEST_B_PASSWORD`. Run `node --env-file=.env.local --env-file=.env.test.local supabase/tests/hosted.mjs`. The suite checks the project reference, uses ordinary JWT sessions, and deletes its own generated design and linked fixture history. Keep credentials and session data out of evidence.

## Codex-assisted development

ScaleForge is being developed for the GFG 30-Day Codex Challenge. The [development workflow](docs/development-workflow.md) covers issue branches, pull request review, validation, and merging.

The Codex Evidence Pack will record actual development activities, including:

- Task objectives, dates and development stages.
- Codex prompts, model and session references when available.
- Implementation decisions and code changes.
- GitHub issues, commits and pull requests.
- Review findings, fixes and test results.
- Screenshots or other supporting evidence.
- Clear separation between manual work and Codex-assisted contributions.

Proposed repository documentation includes `AGENTS.md`, architecture documentation, simulation assumptions and an evidence index. These files will be added during setup and development. Official challenge requirements must be verified separately.

## Simulation limitations

ScaleForge is a modeling and educational tool. Its results are estimates based on configured assumptions, not measurements of a live production system. Real-world latency, throughput, availability and cloud billing depend on workload characteristics, deployment conditions, provider pricing and many other factors. Estimated results should not be treated as performance or cost guarantees.

## License

See the repository's `LICENSE` file if present. The final license and repository visibility should be confirmed against the challenge requirements.

---

**ScaleForge — Design. Simulate. Break. Optimize. Scale.**
