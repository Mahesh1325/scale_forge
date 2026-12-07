# ScaleForge engineering guide

ScaleForge helps developers design backend architectures, simulate load and outages, and compare estimated cloud costs. Use the [approved requirements](docs/requirements.md) for product scope and the [approved architecture](docs/architecture.md) for system boundaries. Keep changes focused on the active issue and its acceptance criteria.

## Repository and module boundaries

- `docs/` records product, architecture and workflow decisions. `evidence/` records observed work and verification. The root README describes the project and its current status.
- **Planned application layout.** `app/` owns the Next.js shell and workbench entry. `features/editor` and `features/results` own React Flow, Zustand and result presentation. The shared `domain/` owns typed graphs, scenarios and input validation.
- `simulation/`, `cost/` and `optimization/` own pure calculations. The worker adapter owns transport, and `persistence/` owns versioned document access. Browser storage is the MVP design. Supabase is on the production roadmap. These module names describe the approved architecture and will be introduced during implementation.

## TypeScript and simulation correctness

- Use strict TypeScript, explicit boundary types, discriminated unions for graph variants and worker messages, and `unknown` with runtime validation for untrusted data. Name units at numeric boundaries. Keep graph and scenario snapshots immutable during each run.
- Keep the simulation core independent of React, Zustand, workers and browser APIs. Use simulated time, stable event ordering and a versioned seeded PRNG where randomness is needed. Identical normalized inputs, configuration and seed on the same engine version must replay identically in Node.js and in the browser worker.
- Carry a unique run ID across typed worker messages. Cancel at the controller boundary, retire the ID before termination, and ignore messages from retired runs or replaced workers. Follow the [worker protocol](docs/architecture.md#deterministic-replay-and-worker-protocol).
- Derive outputs from the documented model and selected inputs. Check units, rounding, measurement windows and request accounting against independent calculations. Keep fixture expectations in tests or planning evidence. Never hardcode production simulation outcomes, cost totals or recommendations to pass a fixture.
- Reuse existing contracts and dependencies. Add a dependency only when its purpose and trade-off are clear. Keep incidental refactors outside the issue diff.

## Verification

| Change | Checks |
| --- | --- |
| Documentation | Run `git diff --check` for tracked edits and `git diff --cached --check` before committing to cover the full staged diff. Resolve affected relative links and anchors. Render changed Markdown and validate changed Mermaid diagrams. |
| Application, once scaffolded | Read the package manifest and use `pnpm run <script>` with the declared lint, type-check, test and production build script names. Run browser checks when edits affect worker startup, the editor, persistence or the demo flow. Record any unavailable or skipped check and why. |
| Model or worker, once implemented | Verify same-seed replay, request accounting and independent throughput and cost expectations. Exercise failure and recovery, cancellation and stale messages where affected. Record the browser, fixture and build for timing and deployment checks. |

The baseline has documentation and evidence, with application commands planned for the scaffold. Report executed commands and actual outcomes. Keep proposed targets, simulated estimates and measured results distinct.

## Security and owner approval

- Validate saved documents and worker messages at their boundaries. Keep secrets and tokens out of Git, logs, prompts, screenshots and evidence. Use local or deployment-managed environment variables. Only values intended for the browser may use `NEXT_PUBLIC_`. Keep privileged Supabase credentials server-side and verify RLS before introducing account-backed data.
- Work within the authorized scope. Obtain explicit owner approval before merging, changing protected repository settings or credential scopes, deploying to production, deleting shared data, or performing other irreversible or sensitive operations. Approval scoped to one PR or operation applies to that operation.

## Git and Codex evidence

- Follow the [development workflow](docs/development-workflow.md) and [PR template](.github/pull_request_template.md). Branch from current `main` as `<type>/<TASK-ID>-<short-kebab-case-description>`, use Conventional Commits, and target `main`. Use `Closes #N` when the issue is fully addressed and `Refs #N` for partial work. Record checks in the PR and wait for owner merge approval.
- Follow the [evidence guide](evidence/README.md) and update the [evidence register](evidence/CODEX_EVIDENCE.md) for meaningful Codex work. Record the task ID, prompt or reference, owner decisions, Codex contributions, actual commands and results, and supporting links. Identify unverified claims or unavailable metadata. Never fabricate checks, benchmark results, implementation progress, citations or approvals.
