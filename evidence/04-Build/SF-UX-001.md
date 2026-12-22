# SF-UX-001 · Studio and Learning Center review

[Enhancement #55](https://github.com/Mahesh1325/scale_forge/issues/55) · [Project #6](https://github.com/users/Mahesh1325/projects/6) · [Owner workshop](../../docs/owner-learning.md) · [Earlier release guide](../10-Final-Submission/README.md)

On 21 December 2026 Codex inspected the deployed app and source following the owner's request to make the simulator easier to understand and present. The workstream is independent of the approved milestones. [#32](https://github.com/Mahesh1325/scale_forge/issues/32) remains open for actual owner and assistive-technology acceptance. [#53](https://github.com/Mahesh1325/scale_forge/issues/53) and M08 remain open. [Evidence PR #21](https://github.com/Mahesh1325/scale_forge/pull/21) has its own review under [#56](https://github.com/Mahesh1325/scale_forge/issues/56).

## Browser audit and evidence

The **before** images show [public production](https://scale-forge-xi.vercel.app) at the [919d7f6 baseline](https://github.com/Mahesh1325/scale_forge/commit/919d7f63ad396b8286fdd7a41de35db1ded74a93). The **after** images show a local Next.js production build of this feature branch using bundled starters. Playwright drove Edge at 1440 × 960 and 390 × 844 CSS pixels with reduced motion. Landing and studio show initial viewports. The panel captures isolate the relevant elements and can extend past one viewport. For the results, schedule a at 0% from 40 to 50 s, run, choose successful throughput, jump to the outage and compare with a replica.

| View | Desktop | Phone viewport | Observation and decision |
| --- | --- | --- | --- |
| Landing | [before](SF-UX-001/before-desktop-landing.png) · [after](SF-UX-001/after-desktop-landing.png) | [before](SF-UX-001/before-mobile-landing.png) · [after](SF-UX-001/after-mobile-landing.png) | The headline and one-click launch were clear. The static drawing and feature cards gave no path to a lesson. The new illustration has a replica switch and the four explanations link to articles. |
| Studio | [before](SF-UX-001/before-desktop-studio.png) · [after](SF-UX-001/after-desktop-studio.png) | [before](SF-UX-001/before-mobile-studio.png) · [after](SF-UX-001/after-mobile-studio.png) | A useful node library occupied the first phone screen ahead of the graph. The title and simultaneous forms competed with the canvas. All three starter nodes now fit in the first 390 px-wide view. |
| Inspector | [before](SF-UX-001/before-desktop-editor.png) · [after](SF-UX-001/after-desktop-editor.png) | [before](SF-UX-001/before-mobile-editor.png) · [after](SF-UX-001/after-mobile-editor.png) | Keep the directed graph, keyboard list and explicit Apply. Add capacity labels, type icons, an empty-state hint and an expandable canvas. |
| Fault schedule | [before](SF-UX-001/before-desktop-chaos.png) · [after](SF-UX-001/after-desktop-chaos.png) | [before](SF-UX-001/before-mobile-chaos.png) · [after](SF-UX-001/after-mobile-chaos.png) | The old fields already named units and the scheduled interval. The adjacent lab provides a help link and the nav counts scheduled faults. |
| Timeline | [before](SF-UX-001/before-desktop-timeline.png) · [after](SF-UX-001/after-desktop-timeline.png) | [before](SF-UX-001/before-mobile-timeline.png) · [after](SF-UX-001/after-mobile-timeline.png) | The old plot was narrow and lacked time ticks. The new step chart spans the workspace with a cursor, simulated seconds, speed, fault jumps and a bottleneck action. |
| Comparison | [before](SF-UX-001/before-desktop-cost.png) · [after](SF-UX-001/after-desktop-cost.png) | [before](SF-UX-001/before-mobile-cost.png) · [after](SF-UX-001/after-mobile-cost.png) | Keep labels, identical inputs, dollar amounts and explicit Apply. Shorten long decimal unit costs for narrow tables and expose full model precision under the table. |
| Learning Center | [after](SF-UX-001/after-desktop-learn.png) | [after](SF-UX-001/after-mobile-learn.png) | The original app lacked an in-product learning path. Nine linked topics include six editable experiments. |
| Outage playback | [after](SF-UX-001/after-desktop-playback.png) | [after](SF-UX-001/after-mobile-playback.png) | A recorded interval supplies availability, queue and utilization. Read these alongside full-run totals and a highlighted outage window. |

## Design and implementation decisions

1. **Orient first.** Keep the launch action, no-sign-in promise, useful dark contrast, illustrative topology and explicit units. Use a consistent sans-serif for labels, monospace for live values and tabular numbers. Leave more separation between learning topics than within an editor field group. [Global styles](../../app/globals.css) define the surface, border, ink, muted, mint, warning and failure tokens. [Icons](../../components/icon.tsx) accompany visible or accessible names.
2. **Keep one design.** [Workspace](../../features/editor/workspace.tsx) shares a draft across design, simulation, chaos and price controls. The selected panel replaces the other forms beside the graph. Expand temporarily hides both sidebars. [Studio styles](../../features/editor/studio.css) move the library above the grid at 1,000 px and stack the canvas first at 760 px. Small-screen lab commands move focus to the requested section. Learn opens separately from the editor to protect unsaved work.
3. **Explain change over time.** Use the recorded window for each bar, queue number and status. Arrows show topology. The result contract provides no per-edge packet trace, so there are no synthetic moving requests. Amber and coral have accompanying labels. Mint marks primary actions. Focus uses a yellow outline. Playback starts on request. Motion preferences suppress optional transitions. Chart geometry is memoized across cursor updates.
4. **Teach in context.** The tour has ten steps, Back, Show me, Skip and Finish. The [learning route](../../app/learn/page.tsx) covers first simulation, experiments, components, engine, metrics, faults, cost, implementation and limits. [Experiment presets](../../features/editor/experiments.ts) set editable inputs. Predictions stay in teaching copy and tests. Worker results alone populate the dashboard.
5. **Limit change.** No new application dependency, migration, provider setting or model change. Keep one dark theme. Further theme variants, resizable panes and additional shortcut conventions would need their own usability evidence.

## Numerical checks

The six guided inputs use read traffic, seed 1, 600 steps of 100 ms, 300/s for 20 seconds and 900/s for 40. Offered mass is 42,000. [Lesson tests](../../features/editor/experiments.test.mjs) call the existing engine and check the following predictions. Faults in the last four rows take API a offline during [40 s, 50 s).

| Exercise | Successful | Failed | Pending | Monthly USD | Additional check |
| --- | ---: | ---: | ---: | ---: | --- |
| Saturation | 30,000 | 11,700 | 300 | 60 | 600/s at 30 s |
| Balancing | 42,000 | 0 | 0 | 80 | 75% utilization on both APIs at 35 s |
| Outage | 24,000 | 17,700 | 300 | 60 | 0/s at 40 s and 600/s at 50 s |
| Replica | 24,000 | 17,700 | 300 | 60 | Candidate reaches 39,300 successes for $80 |
| Price change | 24,000 | 17,700 | 300 | 65 | $25 API raises candidate to $90 without changing service |
| Replay | 39,300 | 2,700 | 0 | 80 | Exact result equality and 1,050/s at recovery |

## Verification record

Tested on Windows with Node 24.24.0, pnpm 12.26.0, local Next.js 16.5.1 production build, no remote E2E URL and two Playwright workers. Temporary directories, browser profiles, browser artifacts and supported caches were directed to D: for the final run. Low C: space initially interrupted approval review. Verification resumed after space became available. No permanent OS configuration change.

| Check | Observed result |
| --- | --- |
| `pnpm.cmd run lint`, `pnpm.cmd run typecheck`, `pnpm.cmd run build` | Passed. Strict TypeScript, ESLint and production build including /learn. |
| `pnpm.cmd run test` | 39/39 passed, including deterministic lesson outputs and an isolated worker. |
| `node evidence/03-Plan/SF-PLAN-002-reference.mjs` | Verified 27 named numerical vectors. |
| `pnpm.cmd run test:e2e --workers=2 --output=test-results/ux-edge` with SF_BROWSER_CHANNEL=msedge | 12/12 passed in 17.4 s on Edge 159.0.4402.55. The automated storefront journey through reopened replay took 3.111 s. |
| Same command with SF_BROWSER_CHANNEL=firefox and output test-results/ux-firefox | 12/12 passed in 31.2 s on Firefox 162.0. Journey took 5.343 s. |
| Keyboard, motion and responsive checks | Edge Tab → Skip to content → Enter → Tab reached Design Studio. No document overflow in tour samples at 320, 390, 768, 1024 and 1440 px. Browser suites also navigated all six links at 320 px, played real results with reduced motion, checked the utilization bar's computed style, completed the ten-step tour and checked focus on exit. |
| Accessibility | Playwright injected temporary axe-core 4.14.1 with wcag2a, wcag2aa, wcag21aa, wcag22aa and best-practice tags. Zero reported violations in seven final Edge samples covering home, Learn, replica lesson, comparison, 390 px chaos and the tour at desktop and 390 px. Manual and assistive checks remain outstanding. |
| Rendering | Edge, 1440 × 960, replicated outage lesson, 4× playback. Measured successive requestAnimationFrame callbacks for 2,007.9 ms. 121 frames, median gap 16.6 ms, p95 17.6 ms, none over 50 ms, 76 sample advances. One short local observation, no general device guarantee. |
| Documentation | In Edge, Mermaid 11.17.2 rendered both diagrams. All nine topic anchors and the four app routes resolved. Relative Markdown links and screenshots are checked separately from hosted deployment. |

The first mobile accessibility scan caught low contrast on the canvas attribution. Explicit foreground and background colors resolved it. The first new mobile test used a nonexistent lesson ID and timed out. The revised check follows each real destination and verifies its accessible name. One overlapping test launch found the localhost port occupied. Both suites above ran sequentially once the port was available. Browser automation does not count as owner acceptance, physical-device coverage or a timed human demonstration.

## Manual acceptance on the revised interface

Use the final reviewed revision in a fresh signed-out profile. Record date, URL, commit, browser and version, device, assistive tool, elapsed time and what actually happened. Capture only the app. Hide identity and credentials. For each row, mark pass only on the stated observation. Record a mismatch as a failure with reproduction steps. Record an unavailable device or tool as pending. All rows below start unchecked.

| Check | Action and input | Pass condition and evidence |
| --- | --- | --- |
| ☐ 1 · #32 keyboard entry | Open /simulator with the keyboard. Tab to Skip to content, press Enter, Tab again. Use Shift+Tab and Tab through the tools. | Focus is visible, reaches Design Studio after the skip and can move in both directions. Capture the first focus ring and report the next control. |
| ☐ 2 · Canvas | Choose Single API → Open starter. Tab to a, select with Enter and move with arrow keys. Use the pointer to pan, zoom and fit. Toggle Expand and Restore. Repeat with Replicated API. | Three then four nodes, directional edges, matching inspector selection and visible movement. Capture both graphs and keyboard exit. |
| ☐ 3 · Invalid graph and repair | Reopen Single API. Select db and try Connect to a. Remove db. Add Database, set capacity 1200 and service delay 10, then Apply changes. Select a and connect to database-1. | The cycle is rejected. Run and Save are blocked while disconnected. After repair, the new database is reachable and Run works. Capture rejection and recovery messages. |
| ☐ 4 · Persistence | Move the new node. Save design, reload, Reopen saved design. Select database-1. Remove the a → database-1 connection via the list and reopen again. | Layout, edge and values are restored from the single browser save. Removing the edge invalidates the draft until reopen. Capture before and after. |
| ☐ 5 · Assistive technology | With NVDA or VoiceOver, repeat 1–4. Navigate the inspector, graph, unit labels and validation feedback. During 6–8 read the slider, completion status, outage state and comparison headers. | Names, units, focus changes, feedback and row or column context are intelligible without relying on color. Record actual announcements, tool version and any omissions. |
| ☐ 6 · Tour and simulation | Start tour, Skip tour, restart. Follow all ten steps. Use Single API, 300/s for 20 s then 900/s to 60 s. Apply workload and Run. Select Successful throughput, Metrics node a and scrub to 30 s. Play, pause, reset and rerun. | The chart reads 600/s and the queue reads 300. The summary has 30,000 successes. The same input replays exactly. Capture chart, node and focus after finishing the tour. |
| ☐ 7 · Faults | In Chaos Lab schedule a at 40000 ms for 10000 ms with 0% capacity. Run. Use Fault events at 40 and 50 s. Inspect interval p95. In a separate run remove the outage and try 50% remaining. | The outage shows 0/s with no successful latency, then 600/s on return. The partial fault serves 300/s. Capture each boundary. |
| ☐ 8 · Cost | Restore the 0% outage alone. Run and Compare with replica. In Cost & Optimization set API price to 25, Apply prices, run and compare again. Clear the rate, apply and run. Restore 25 before applying a replica. | $60/$80 become $65/$90. Missing rates give incomplete totals. The comparison leaves three nodes until Apply API replica. Four nodes then yield 39,300 successes. Capture both tables and the applied graph. |
| ☐ 9 · Learn | Open a help icon from the studio. Try each experiment in Learn, predict the result, run and compare with the table above. Close the lesson tab to return to the draft. | The correct article opens separately. Each experiment reproduces its prediction. Capture one explanation in your own words and note any unclear step. |
| ☐ 10 · Device coverage | Repeat the core run on a physical phone and Safari where available. Try portrait, landscape, desktop 200% zoom and reduced motion. | No clipped controls, focus trap or required drag gesture. Labels, playback, touch and keyboard work. Capture each device separately. Emulation cannot sign off hardware. |
| ☐ 11 · Recording | After acceptance use the [timed script](../10-Final-Submission/README.md#four-minute-storefront-script). Navigate via Design Studio, Simulation Lab, Chaos Lab and Cost & Optimization. Check the final links signed out. | Record the human rehearsal time and review readability. Confirm organizer rules separately and obtain explicit submission approval. |

Begin owner verification with row 1 only. Wait for the owner's result before evaluating it. Keep release, submission and evidence approvals separate.
