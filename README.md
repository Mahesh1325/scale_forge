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

The landing page and simulator workspace are available locally. The workspace includes a read-only architecture preview and an interactive node-library inspector. Simulation, cost estimation and AI assistance are planned.

| Milestone | Status |
| --- | --- |
| Repository and local application scaffold | Implemented |
| Architecture and simulation model design | Architecture approved and model specification documented |
| Visual architecture canvas | Planned |
| Live load and failure simulation | Planned |
| Cost estimation | Planned |
| Testing, security and quality review | Planned |
| Live deployment and demonstration | Planned |

## Run locally

Use Node.js 24 and pnpm 12.26.0. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Open http://localhost:3000 and choose **Launch Simulator** to visit `/simulator`. Both routes work without credentials. Run `pnpm run lint`, `pnpm run typecheck` and `pnpm run build` to verify the scaffold. On Windows PowerShell, use `pnpm.cmd` if execution policy blocks the script shim.

The blank public Supabase variables in [.env.example](.env.example) are reserved for Task 11. That task covers JWT authentication, PostgREST, runtime document decoding, end-to-end adapter tests and Vercel environment configuration and deployment.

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
