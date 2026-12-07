# SF-PLAN-001 — Design ScaleForge system architecture

**2026-12-07 (Asia/Kolkata) · Plan · Phase 6**

The [architecture proposal](../../docs/architecture.md) addresses [issue #5](https://github.com/Mahesh1325/scale_forge/issues/5). The [evidence register](../CODEX_EVIDENCE.md#sf-plan-001--design-scaleforge-system-architecture) records repository and verification results.

## Prompt and decisions

The original request is the Codex desktop message beginning “PR #14 is approved for squash merge” and directing “Immediately proceed to Phase 6 — SF-PLAN-001.” The owner approved the Phase 5 squash merge and set the Phase 6 boundaries: one achievable application for December, with simulation mathematics and database design in separate issues. The approved requirements keep Supabase on the production roadmap. In the approval follow-up, the owner required a pure TypeScript core, deterministic replay for identical inputs, configuration and seed, and a typed worker protocol with run IDs, cancellation and stale-result protection. The owner authorized a squash merge if verification passed and the PR stayed within scope.

Codex compared a browser worker with main-thread execution and a remote job service. A dedicated worker keeps computation off the UI thread while keeping the storefront demo independent of an external simulation service. Device-dependent compute and bundler compatibility are the main trade-offs. The approved design calls for early Vercel verification and the same pure engine in Node.js and the worker. Codex defined cancellation at the controller boundary so it can terminate a busy worker, with stale messages filtered by worker identity and run ID. Same-browser persistence ships first through a document interface that can support Supabase later.

## Acceptance walkthrough

Codex traced the storefront from React Flow edits through a validated snapshot to the worker, the simulated spike and API A outage, distinct saturation and unavailability diagnostics, an itemized cost estimate, and a same-scenario replay with API B. The walkthrough follows the revised design through save and reopen. Diagrams and interfaces document the handoffs. This was a design walkthrough. Runtime and deployment results remain pending implementation.
