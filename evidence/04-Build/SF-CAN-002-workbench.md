# M02 — Interactive architecture editor

**2026-12-16 · Build and Test · Day 4.** The owner requested the eleven M02 issues in dependency order, approved parallel workstreams, and approved merging the verified canvas foundation and CI workflow. Codex implemented and tested the editable workbench. No session identifier was available. [M02 roadmap](https://github.com/Mahesh1325/scale_forge/milestone/2)

| Issues | Change and acceptance |
| --- | --- |
| #23–#25 | Four palette choices, accessible add and select controls, typed node cards with ingress and selected states, pointer drag and drop, move and remove. The canvas translates pointer screen coordinates using the current pan and zoom. |
| #26–#28 | Directed connections have stable IDs and source-specific routing roles. Draft validation identifies topology and field errors. The node inspector applies validated changes with labeled units. React Flow positions stay outside the domain graph. |
| #29–#30 | Both hosted starters can create independent drafts. The bundled starters match the database seed. Browser storage keeps one validated, versioned design with layout, workload, faults and seed. |
| #31 | The validated run snapshot is copied and frozen before handoff. Controller-double tests verify that invalid inputs stop at the boundary and layout stays out of run data. Real execution depends on M03. |
| #32 | Local editor acceptance below. Production editor acceptance and real simulation results are pending. |

## Phase 1 and canvas foundation

Issue #11 required passing PR and main runs plus a controlled failure. The owner approved merging the clean CI revision after the probe was removed. [CI PR #34](https://github.com/Mahesh1325/scale_forge/pull/34) · [Passing PR run](https://github.com/Mahesh1325/scale_forge/actions/runs/49735892256) · [Controlled Lint failure](https://github.com/Mahesh1325/scale_forge/actions/runs/49735656489) · [Passing push run](https://github.com/Mahesh1325/scale_forge/actions/runs/49736080197)

The owner approved the exact foundation head `4e42d48118ba3088f0687e61790a8b848c1a0ead`. Lint, type check, build, 13 tests and the Edge canvas walkthrough passed in an isolated checkout. The Vercel preview redirected unauthenticated requests to sign-in. PR #33 was squash merged and GitHub closed #22 as Completed. PR #21 was open during the Day 4 audit. Its two historical completion statements predate the CI runs above. [Foundation PR](https://github.com/Mahesh1325/scale_forge/pull/33) · [Phase 1 evidence PR](https://github.com/Mahesh1325/scale_forge/pull/21)

Public production opened the landing, saved-designs and simulator routes in Edge. The templates API returned both slugs and the three foundation nodes rendered with working zoom and fit controls. GitHub closed #11 as Completed, and Project #6 recorded it as Done.

## Browser verification

On Windows with Node 24.24.0 and pnpm 12.26.0, `pnpm run lint`, `pnpm run typecheck`, `pnpm run test` (23 passed) and `pnpm run build` (Next.js 16.5.1) passed. The README and both changed evidence documents rendered and their relative targets resolved. The staged whitespace check passed before commit.

Edge 158.0.4370.61 against the local Next.js production build verified both starter graphs, native drag and drop after zooming, fit-to-view, keyboard add, invalid capacity and rejected ingress connections. Valid form and pointer connections, movement, edit isolation, snapshot validation, save and reload, and incident-edge cleanup passed. Fixture responses verified hosted template precedence, HTTP 503 and invalid data fallback. Simulated quota errors and corrupt saved data produced recoverable text. At 390 CSS pixels there was no horizontal overflow. The first pass found duplicate React keys between inspector sections. The corrected rebuild passed.

![Canvas editing and validated simulation input on the local production build](SF-CAN-002-workbench.png)

## Manual verification

1. Open `/simulator`, select **Replicated API**, and choose **Open starter**. Check both API nodes and use **Fit View** after panning or zooming.
2. Open **Single API**, choose **API server**, then **Add API server**. Check that validation flags the disconnected node. Select the load balancer and connect it to the new API. Connect the new API to the database and apply a new capacity.
3. Move the new node and validate the simulation input. Save, reload the route, and choose **Reopen saved design**. Verify the added node, connections, capacity and position. Open the starter again to restore its original graph.
4. Remove the added node and verify that its connections disappear. Try connecting back into ingress and read the validation message.

The editor controls are in [workspace.tsx](../../features/editor/workspace.tsx) and [infrastructure-canvas.tsx](../../features/editor/infrastructure-canvas.tsx). The [topology checks](../../domain/topology.ts), [local persistence](../../persistence/local-design.ts) and [snapshot preparation](../../features/editor/run-input.ts) are testable independently of React Flow.
