# SF-CAN-001 — Graph-driven canvas foundation

**2026-12-15 · Build · Day 4.** The owner approved the single-API canvas as the first M02 task in “Phase 2 Roadmap Approval and SF-CAN-001 Implementation,” following the “Interactive Architecture Canvas” preflight. The owner approved eleven ordered roadmap issues and a PR for the first task. Codex inspected the repository and GitHub, created the backlog, implemented the canvas and ran verification. Session reference unavailable. [Implementation issue](https://github.com/Mahesh1325/scale_forge/issues/22)

## Baseline and roadmap

- The original preflight entry is preserved on local branch `docs/M02-canvas-preflight` at `2e141eab4cd1d3e64ea72bb8833aa29c45cb7482`. The initial checkout was clean on `docs/SF-UND-001-requirements`. `git ls-remote origin refs/heads/main` confirmed `f77a98676b7cce7c58f6209a143926f3466576ac`. Local main was zero ahead and seven behind. After preserving the entry, `git merge --ff-only origin/main` fast-forwarded main. The feature branch started at that revision.
- The preflight found an empty M02 milestone and a public production template response of HTTP 200 containing both starter slugs. Historical [issue #1](https://github.com/Mahesh1325/scale_forge/issues/1) was Completed under M01. [Issue #10](https://github.com/Mahesh1325/scale_forge/issues/10) was Completed. The original evidence text and its verification commands are in the preserved preflight commit.
- [CI issue #11](https://github.com/Mahesh1325/scale_forge/issues/11) requires visible PR and main runs, a passing revision and a controlled failure. Its timeline had no linked implementation, `git log --all -- .github/workflows` returned no commits, PR history showed no CI PR, and the Actions runs API reported zero. CI remains outstanding under M01. It is independent of this canvas slice.
- [Evidence PR #21](https://github.com/Mahesh1325/scale_forge/pull/21) was open, mergeable and had two passing Vercel checks. Its two documents claim 11/11 completion. The verified M01 count is ten Done and one Todo. The owner should reconcile both statements during review. The new register link is near the start of the file, away from PR #21's closing entry.
- After the owner's approval, the all-state issue inventory contained no SF-CAN issues. Codex created [issues #22 through #32 under M02](https://github.com/Mahesh1325/scale_forge/milestone/2), in SF-CAN order with requirements, dependencies and acceptance criteria. Readback with `gh project item-list 6` confirmed all eleven under M02, #22 In Progress and the remaining ten Todo. SF-CAN-010 documents the M03 dependency for real worker execution. [Project #6](https://github.com/users/Mahesh1325/projects/6)

## Implementation and learning notes

GitHub dependency readback confirmed the foundation depends on #7, #9 and #10. Later M02 issues use native blocking links as well as the implementation order in their descriptions. The final verification issue depends on save/load and canvas-to-simulation integration, which carry the earlier prerequisites.

The previous workspace drew a fixed replicated topology. The new workspace fetches the anonymous template list, decodes it with the same schema used by persistence and selects `single-api`. If the response is invalid, missing, slow or unavailable, the workspace uses a validated bundled starter and tells the user. A regression test compares that bundle with the existing database seed. [Workspace](../../features/editor/workspace.tsx) · [Starter loading and rendering](../../features/editor/starter-canvas.tsx) · [Schema](../../domain/decode.ts)

React Flow 12.12.1 supports the repository's React 19 release. Its built-in controls cover zoom and fit, and its pane handles pointer panning. The component declares a list of nodes and edges, and React Flow draws that list. The adapter copies stable IDs and directed endpoints into fresh visual objects and supplies labels and initial positions. Each domain node's capacity, queue limits and routing stay in the validated graph. The viewport holds translation and zoom inside React Flow, so moving the view preserves every simulation property. A vertical layout fits the single path on a desktop or phone. This task adds one direct dependency. [Adapter](../../features/editor/canvas-model.ts) · [Domain types](../../domain/models.ts) · [Tests](../../features/editor/canvas-model.test.mjs)

## Verification

| Check | Observed result |
| --- | --- |
| Toolchain | Windows, Node 24.24.0, pnpm 12.26.0, Next.js 16.5.1. `pnpm add @xyflow/react@12.12.1` added React Flow and its transitive packages. |
| Static checks | `pnpm run lint` and `pnpm run typecheck` passed. |
| Unit tests | `node --test features/editor/canvas-model.test.mjs supabase/tests/documents.mjs` passed all 13 tests, including seed parity, renamed endpoints and isolation of visual mutations. The initial sandboxed run could not spawn test processes. The authorized rerun completed, with Node's package-module-type warning. |
| Production build | `pnpm run build` passed and generated the simulator, landing, designs and template routes. |
| Browser | On the local production build, Edge 158.0.4370.61 showed three node IDs and two directed arrows. Pointer pan, zoom buttons, keyboard zoom and fit-to-view passed. The landing diagram, inspector and disabled simulation control were preserved. The designs route opened. At 390 CSS pixels the page had no horizontal overflow. No page exceptions occurred. |
| Template paths | The unconfigured local service returned the bundled path. Browser response fixtures covered a valid renamed API node, an absent starter and an invalid topology. The valid response changed the rendered ID and edge endpoints. Both invalid responses displayed the fallback notice. |
| Browser check refinement | The initial browser probe treated a vertical SVG edge as a nonzero-width box and assumed different capitalization in control names. Inspecting the accessibility tree and rendered paths gave the actual button labels and positive path lengths. The corrected checks passed. |

The browser capture shows the baseline starter on the local production build with a fixture response. Authenticated hosted database tests and production deployment were outside this task.

![Single-API starter in the simulator workspace](SF-CAN-001-canvas.png)

## Manual walkthrough

1. Run `pnpm install --frozen-lockfile` and `pnpm run dev`. Visit `/simulator`. A checkout without Supabase configuration should display the bundled-starter notice.
2. Follow the arrows from load balancer `lb` to API `a` to database `db`. With a configured service, compare the IDs and source/target pairs against the `single-api` entry at `/api/templates`.
3. Drag empty canvas space, press Zoom In and Zoom Out, then press Fit View. Verify all three nodes return to view with the same IDs and connections. Tab to a zoom control and activate it with Enter.
4. Choose Redis cache in the library. The inspector should show its description while the canvas retains the single-API graph.
