# ScaleForge Codex Evidence Register

This register tracks Codex-assisted development for the GFG 30-Day Codex Challenge. Use the [evidence index](README.md) to find stage material and recording guidelines.

The [SF-CAN-001 build record](04-Build/SF-CAN-001.md) includes the Day 4 preflight, roadmap approval, implementation and verification.

## Record format

Copy this field list for each significant activity and use a stable task ID as the entry heading. Record actual dates and results. Use `Not available` when metadata is unavailable and `Pending verification` when verification or confirmation is outstanding.

| Field | What to record |
| --- | --- |
| Evidence ID and actual date | Unique ID and date of the activity in `YYYY-MM-DD` format |
| Stage, title and objective | Primary development stage, related phase if applicable and the intended outcome |
| Codex interface, model and session | Interface used, actual model when observable and session ID or reference when available |
| Original prompt | Prompt text or a reference to the original |
| Follow-up prompts and iterations | Follow-up instructions and material changes across attempts |
| Codex contributions | Outputs created and checks performed by Codex |
| Human contributions and decisions | Manual work, decisions, reviews and approvals with attribution |
| Files created or modified | Repository-relative paths |
| Verification commands and actual results | Reproduction commands, tested revision where relevant and observed outcomes |
| Bugs or issues discovered | Reproducible findings and impact |
| Corrections and improvements | Fixes or workarounds and observed recheck results |
| GitHub issue, commit SHA and pull request | External references and the full SHA for the recorded change |
| Supporting evidence | Relative paths to the records, logs, reports or screenshots |
| Known limitations | What remains unconfirmed and any limits on interpreting results |
| Completion status | Current state of the activity and any open item |

## SF-AUTO-001 — Application continuous integration

The [automation record](09-Automate/SF-AUTO-001.md) documents the application CI workflow and its verification.

## SF-SETUP-001 — Initialize the Codex Evidence Pack

| Field | Record |
| --- | --- |
| Actual date | 2026-12-03 (Asia/Kolkata) |
| Development stage | Document. Related phase is Manual Setup. |
| Objective | Establish a submission-oriented evidence index, register and consolidated manual setup record before application implementation. |
| Codex interface | Codex VS Code extension |
| Actual model | Not available |
| Session identifier or reference | Not available |
| Original prompt | [SF-SETUP-001 original prompt](07-Document/SF-SETUP-001-prompt.md) |
| Follow-up prompts and iterations | Initial verification continued from the nested repository after the workspace root check, retried npm and pnpm version checks with Windows command shims, and retried GitHub CLI authentication with network access. The owner then requested the interface correction, preservation of the original prompt, a revised setup sequence and revalidation. |
| Codex-generated contributions | Inspected the checkout, ran read-only verification, sanitized repository and authentication results, and authored the three initial evidence files. In the follow-up, saved the original prompt, updated this entry and the setup sequence, and revalidated the evidence pack. |
| Human contributions and decisions | The owner supplied project and competition context, reported manual setup activities, and specified the existing folder layout and required evidence fields. The reported setup activities predate this Codex task. The owner reviewed and approved the three initial files with minor corrections, confirmed the Codex interface and specified the next setup steps. |
| Files created or modified | `evidence/README.md`, `evidence/CODEX_EVIDENCE.md`, `evidence/01-Manual-Setup/README.md` and `evidence/07-Document/SF-SETUP-001-prompt.md`. |
| Verification commands | See the [setup verification tables](01-Manual-Setup/README.md#verified-tool-versions) for the tool, repository and authentication commands. Checked each new file with `git -c core.autocrlf=false diff --no-index --check -- /dev/null <file>`, inspected `git status --porcelain=v1 --untracked-files=all`, and used a Node.js check for relative links, anchors and common sensitive-data patterns. |
| Actual verification results | Six tool versions retrieved. The clean baseline was on `main` tracking `origin/main`, with GitHub HTTPS configured for fetch and push. Both identity fields were effective at global scope. All ten existing stage directories were present. The network-enabled GitHub CLI authentication check succeeded. All 14 relative links and anchors resolved, and the three new files passed whitespace and sensitive-data pattern checks. Git status showed only the requested additions. After the follow-up, the saved prompt matched the conversation text, all 15 relative links and anchors resolved, and all four evidence files passed whitespace and sensitive-data pattern checks. |
| Bugs or issues discovered | The workspace root was outside the Git checkout. PowerShell blocked the npm and pnpm script shims. VS Code reported a Crashpad access diagnostic alongside its version. The sandboxed GitHub CLI check encountered a network access denial. |
| Corrections and improvements | Ran repository checks from the ScaleForge checkout. Retried version checks through `npm.cmd` and `pnpm.cmd`, which returned versions. Retried `gh auth status` with network access and got exit 0. Captured only sanitized summaries for sensitive checks. |
| GitHub issue reference | Not available |
| Commit SHA | Not available for this documentation change. The baseline SHA appears in the [manual setup record](01-Manual-Setup/README.md#repository-and-git-verification). |
| Pull request reference | Not available |
| Supporting evidence | [Manual setup verification](01-Manual-Setup/README.md) and [evidence index](README.md). |
| Known limitations | Repository write access, current Git remote connectivity and deployment are pending verification. Application implementation and testing have yet to begin. |
| Completion status | Evidence pack initialized. Open setup checks are tracked in the [manual setup record](01-Manual-Setup/README.md#pending-setup-and-known-blockers). |

## SF-SETUP-002 — GitHub Project management setup

| Field | Record |
| --- | --- |
| Actual date | 2026-12-06 (Asia/Kolkata). GitHub creation timestamps confirm the backlog activity date. |
| Development stage | Manual Setup / Operations, with a Document follow-up. Project automation was configured by the owner. |
| Objective | Establish a traceable GitHub Project workflow and populate the Foundation & Architecture milestone with the initial development backlog. |
| Codex interface | Codex desktop app. Execution used Windows PowerShell and native GitHub CLI. |
| Actual model | Not available |
| Session identifier or reference | Not available |
| Original prompt | [Initial backlog request excerpt and reference](01-Manual-Setup/README.md#prompt-references-and-approvals). |
| Follow-up prompts and iterations | The owner approved Phases B and C, approved the track mappings, directed use of separate Understand and Plan options and later confirmed the automation rules and requested this documentation. See [prompt references and approvals](01-Manual-Setup/README.md#prompt-references-and-approvals). |
| Codex-generated contributions | Inspected the repository and Project, prepared nine issue drafts, waited for approval, rechecked for duplicates, created and configured issues #3–#11, verified the results and consolidated this evidence. |
| Human contributions and decisions | Set up and linked the Project, configured its default repository, statuses and fields, created labels and milestones, opened issue #2 and reported Linux CLI checks. Approved the issue plan and the Simulation and Backend mappings, separated Understand and Plan, and reported configuring all four automation rules. |
| Files created or modified | Updated `evidence/CODEX_EVIDENCE.md` and `evidence/01-Manual-Setup/README.md`. |
| Verification commands | Repository and auth checks, paginated `gh api` reads, `gh project field-list`, GraphQL permission and field-type reads, and `gh project item-list`. See [commands and observed results](01-Manual-Setup/README.md#execution-environment-and-verification). |
| Actual verification results | Each approved task ID matched exactly one issue title across open and closed states. All nine saved titles, bodies, labels, assignees, milestones and Project memberships passed verification. Readback confirmed 45 of 45 field values, including distinct Understand and Plan stages. See the [issue-by-issue matrix](01-Manual-Setup/README.md#approved-backlog-and-verified-project-values). |
| Bugs or issues discovered | Initial Git checks ran outside the checkout. Restricted GitHub calls could not connect and the restricted auth status reported an invalid token. The first post-create duplicate check also matched task IDs mentioned in dependency sections. |
| Corrections and improvements | Ran Git checks from the nested checkout, reran GitHub authentication and reads with network access, and verified uniqueness using the bracketed task ID at the start of issue titles. Issue creation and Project writes completed without retries. |
| GitHub issue reference | [SF-SETUP-002 (#2)](https://github.com/Mahesh1325/scale_forge/issues/2), [Scale Forge Project #6](https://github.com/users/Mahesh1325/projects/6) and [Foundation & Architecture milestone](https://github.com/Mahesh1325/scale_forge/milestone/1). Issues #3–#11 are linked in the [verification matrix](01-Manual-Setup/README.md#approved-backlog-and-verified-project-values). |
| Commit SHA | Not available for this documentation change. The observed pre-edit checkout revision was `69d858e363d961cccd29732df1d4bc10760cca4f`. |
| Pull request reference | Not available |
| Supporting evidence | [Manual setup and backlog verification](01-Manual-Setup/README.md#sf-setup-002--github-project-management-setup), [owner-confirmed automation](01-Manual-Setup/README.md#project-automation) and [prompt references](01-Manual-Setup/README.md#prompt-references-and-approvals). |
| Known limitations | The owner confirmed the automation configuration and later confirmed the Item closed test from a screenshot. Codex independently verified the resulting closed issue and Done status. Workflow execution and the other trigger tests remain pending independent verification. The default repository setting and Linux CLI checks are owner-reported. |
| Completion status | Backlog creation and configuration verified. Issue #2 was open at initial readback and closed as completed at follow-up. See the [automation test record](01-Manual-Setup/README.md#item-closed-automation-test). |

## SF-SETUP-003 — Establish branching and pull request workflow

| Field | Record |
| --- | --- |
| Actual date | 2026-12-06 (Asia/Kolkata) |
| Development stage | Manual Setup / Operations, with documentation. |
| Objective | Document a lightweight issue-to-merge workflow and provide a reusable pull request template for a solo developer. |
| Codex interface | Codex desktop app. Verification used Windows PowerShell, Git, and GitHub CLI. |
| Actual model | Not available |
| Session identifier or reference | Not available |
| Original prompt | Codex chat message titled “Task: SF-SETUP-003 — Branching and Pull Request Workflow.” The owner requested repository and issue inspection, a workflow and PR template proposal, and an approval pause before edits. |
| Follow-up prompts and iterations | The owner approved the proposed strategy and authorized creating the guide and template, linking the guide from the README, updating the register, and verifying all changes. |
| Codex-generated contributions | Inspected the checkout and GitHub settings, proposed the workflow, and wrote the guide, template, README link, and evidence entry after approval. Verified the documentation and checked the GitHub issue links. |
| Human contributions and decisions | Approved the issue-based branch naming, conventional subjects, human review, squash merges, branch cleanup, and phased protection strategy. The owner reserved GitHub settings changes, commit, push, and merge for later. |
| Files created or modified | Created [development workflow](../docs/development-workflow.md) and [pull request template](../.github/pull_request_template.md). Updated the [project README](../README.md) and this register. |
| Verification commands | Used `git status --short --branch`, `git rev-parse HEAD`, `git diff --check`, and `git -c core.autocrlf=false diff --no-index --check -- /dev/null <new-file>`. Used PowerShell `ConvertFrom-Markdown` to inspect rendered headings, links, the numbered example, and review checkboxes. A Node.js check resolved the changed relative links and anchors. Read issues #3 and #11 using `gh api`. |
| Actual verification results | The starting tree was clean on `setup/SF-SETUP-003-branching-workflow` at `6e118b49ccf79745d373c51ce44f92089b49e507`. Whitespace checks passed for the tracked edits and both new files. The guide and PR template rendered locally with the expected structure, including two review checkboxes. Changed relative links resolved, and GitHub returned the expected open issues #3 and #11. |
| Bugs or issues discovered | Initial inspection showed that `main` had no active protection rules. The first local template render showed empty bullets under Changes and Verification. |
| Corrections and improvements | Documented a main-only ruleset, a later CI gate tied to SF-AUTO-001, and an issue-to-merge example. Kept the approved template prompts as comments without the empty list items, then rechecked the rendered result. |
| GitHub issue reference | [SF-SETUP-003 (#3)](https://github.com/Mahesh1325/scale_forge/issues/3) |
| Commit SHA | [`fb64b040349c1ff8b01ae7d3d993697ae8deaacc`](https://github.com/Mahesh1325/scale_forge/commit/fb64b040349c1ff8b01ae7d3d993697ae8deaacc), the squash commit on `main`. |
| Pull request reference | [PR #12](https://github.com/Mahesh1325/scale_forge/pull/12) |
| Supporting evidence | [Issue-to-merge example](../docs/development-workflow.md#example-from-issue-to-merge) and [PR template](../.github/pull_request_template.md). |
| Known limitations | The template was rendered locally. GitHub PR prefill remains unverified. Read-only inspection confirmed the active protection rules and effective merge settings. |
| Completion status | The owner reported merging PR #12. Codex verified the squash commit on `main`, issue #3 closed as completed, Project status Done, and deletion of the remote PR branch. |

### Post-merge verification on 2026-12-06

The owner reported the squash merge and issue closure and asked Codex to verify the result, capture the owner-confirmed automation test, and recommend local cleanup.

| Check | Command and observed result |
| --- | --- |
| Pull request and commit | `gh pr view 12` reported MERGED into `main` at 20:57:48 IST and listed #3 as a closing reference. The GitHub commit and branch reads confirmed that `main` pointed to `fb64b040349c1ff8b01ae7d3d993697ae8deaacc`. The squash commit had one parent, `6e118b49ccf79745d373c51ce44f92089b49e507`, and its tree matched PR head `8657be6a5bc3b8c4f6e920612f53a82ddb5cf02c`. |
| Issue and Project | `gh api repos/Mahesh1325/scale_forge/issues/3` reported closed as completed at 20:57:49 IST. `gh project item-list 6 --owner Mahesh1325` showed issue #3 in Done with P1 - High, Shared, Manual Setup / Operations, and Day 1. The final issue and Project states do not identify which workflow ran. |
| Branch protection | The branch endpoint marked `main` protected. The active rules and ruleset endpoints returned ruleset `28873548`, **Protect main**, targeting the default branch. It requires a PR, restricts deletion and force pushes, has zero required approvals and an empty bypass list, and requires no CI status checks yet. The legacy protection endpoint returned HTTP 404. The ruleset endpoints confirmed the active protection. |
| Merge settings | `gh repo view` confirmed squash enabled, merge commits and rebase disabled, and automatic branch deletion enabled. The ruleset PR rule still lists all three merge methods as allowed. Repository-level settings currently limit merging to squash. |
| Remote topic branch | The ref endpoint returned HTTP 404, and `git ls-remote --exit-code --heads origin refs/heads/setup/SF-SETUP-003-branching-workflow` returned exit 2 with no matching ref. |
| Local cleanup | Local `main` was initially one commit behind `origin/main`. A guarded `git merge --ff-only origin/main` reported that it was already up to date. The local topic tip and the squash commit had identical trees, and the checkout inventory showed only `main` checked out. Recheck tree equality and worktrees before pruning the stale tracking ref and removing the local topic branch. Branch cleanup was left for the owner. |

## SF-UND-001 — Define problem, requirements and success criteria

| Field | Record |
| --- | --- |
| Actual date and stage | 2026-12-07 (Asia/Kolkata), Understand, Phase 5 |
| Objective | Define the product problem, target users, MVP boundaries and measurable success criteria for [issue #4](https://github.com/Mahesh1325/scale_forge/issues/4). |
| Codex interface, model and session | Codex desktop. Model and session reference not available. |
| Original prompt and iterations | See the [Understand record](02-Understand/SF-UND-001.md#prompt-and-scope-decisions) for the original request and the approval follow-up. |
| Codex contributions | Recovered project context, created the issue branch, drafted prioritized requirements, checked the storefront fixture and issue criteria by inspection, and revised the brief to require independent model-based acceptance calculations. |
| Human contributions and decisions | The owner supplied the product direction and planned stack and approved the Phase 5 requirements and MVP scope. The owner retained Supabase on the production roadmap and required model-derived throughput and cost expectations with separate reporting of implementation results. |
| Files created or modified | `docs/requirements.md`, `evidence/02-Understand/SF-UND-001.md`, `evidence/README.md`, `evidence/CODEX_EVIDENCE.md`. |
| Git and issue verification | `git status --short --branch` showed a clean `main` tracking `origin/main` before edits. `git ls-remote --heads origin main` and `git rev-parse HEAD` matched at `7e5f7e1909231738fbfadf9e1f75f34d2d445448`. `gh repo view` resolved the configured origin to `Mahesh1325/scale_forge`. `gh issue view 4 --repo Mahesh1325/scaale_forge` returned the expected open issue in M01. |
| Access failures and recovery | The restricted GitHub reads failed to connect. The network-enabled retry verified the repo, branch and issue. Initial Project reads failed for missing `read:project`. The local `git switch -c` was initially denied at `.git/index.lock`. The authorized retry created `docs/SF-UND-001-requirements-and-success-criteria`. |
| Project update | After credential authorization, `gh project view 6`, `gh project item-list 6` and `gh project field-list 6` confirmed access, issue #4 in Todo and the In Progress option. `gh project item-edit` set In Progress. A separate `gh project item-list 6` readback confirmed the saved status for issue #4. |
| Documentation checks | PowerShell `ConvertFrom-Markdown` rendered four documents. All 19 requirement and success IDs were unique, and all six success rows included a method and pass condition. A PowerShell check resolved all 31 relative links and anchors. A strict whitespace check initially flagged CRLF in this register. After restoring the index line endings, `git -c core.autocrlf=false diff --check` passed for tracked edits and the equivalent `--no-index --check` passed for both new files. Status showed only the four intended files, and the branch tip still matched `main`. |
| Follow-up verification | After the approved revisions, all four Markdown files rendered, 19 IDs remained unique, all six success rows included a method and pass condition, and all 31 relative links and anchors resolved. Git whitespace checks passed for the two tracked edits and two new files. Documentation checks establish the quality of the brief. Product acceptance remains pending. |
| Supporting evidence | [Requirements brief](../docs/requirements.md), [scenario sanity check](02-Understand/SF-UND-001.md#scenario-sanity-check). |
| Completion status | Phase 5 requirements and MVP scope approved. Model-derived numeric expectations and product acceptance results remain pending Plan-stage work, implementation and testing. |

### Phase 5 closure on 2026-12-07

The owner approved the squash merge. `gh pr view 14` verified [PR #14](https://github.com/Mahesh1325/scale_forge/pull/14) merged into `main` at [`5921b0c9732c4a01142bfbb84d89ee9454703bd8`](https://github.com/Mahesh1325/scale_forge/commit/5921b0c9732c4a01142bfbb84d89ee9454703bd8). `gh issue view 4` showed CLOSED as COMPLETED, and `gh project item-list 6` confirmed Done. `git fetch --prune origin` removed the merged remote-tracking ref. Local `main` fast-forwarded to the squash commit. The squash commit had one parent and its tree matched the reviewed tip `326f332cb10ecf30a8ddfb473d30d12f6a0446b3`. After checking that no worktree still used the completed branch, Codex deleted that local branch.

## SF-PLAN-001 — Design ScaleForge system architecture

| Field | Record |
| --- | --- |
| Actual date and stage | 2026-12-07 (Asia/Kolkata), Plan, Phase 6 |
| Objective | Define the component, execution, data and persistence boundaries that implement the approved MVP for [issue #5](https://github.com/Mahesh1325/scale_forge/issues/5). |
| Codex interface, model and session | Codex desktop. Model and session reference not available. |
| Original prompt and follow-up | See the [Plan-stage record](03-Plan/SF-PLAN-001.md#prompt-and-decisions) for the original request and the approval with safeguards. |
| Human contributions and decisions | The owner approved the architecture with a pure TypeScript simulation core, seeded deterministic replay and typed worker safeguards. The owner authorized the squash merge subject to verification and approved scope. Detailed simulation mathematics and database schema remain in their own issues. |
| Codex contributions | Designed the single Next.js deployment, typed graph, simulation and cost flow, and local persistence with a future Supabase adapter. Checked library choices against primary documentation and traced the storefront replay. Specified the core dependency boundary and replay invariants, plus typed worker messages, cancellation and stale-event handling. |
| Files created or modified | `docs/architecture.md`, `evidence/03-Plan/SF-PLAN-001.md`, `evidence/README.md`, `evidence/CODEX_EVIDENCE.md`. |
| Git and Project verification | `git switch -c` created `docs/SF-PLAN-001-system-architecture` from synchronized `main` at `5921b0c9732c4a01142bfbb84d89ee9454703bd8`. `gh project item-edit` moved issue #5 from Todo to In Progress. `gh project item-list 6` confirmed the saved status. |
| Documentation verification | PowerShell `ConvertFrom-Markdown` rendered all four documents. A PowerShell link check resolved 36 relative links and anchors. Node.js and Mermaid 11.17.2 parsed the flowchart and sequence diagram using `mermaid.parse` with a temporary DOM emulator. The parser dependencies were installed outside the checkout after the restricted registry attempt failed. `git -c core.autocrlf=false diff --check` passed for tracked edits and the corresponding `--no-index --check` passed for both new files. Git status showed the four intended changes, with the branch tip still matching local and remote-tracking `main`. |
| Supporting evidence | [Architecture proposal](../docs/architecture.md), [acceptance walkthrough](03-Plan/SF-PLAN-001.md#acceptance-walkthrough). |
| Approval follow-up verification | After the safeguard edits, all four Markdown documents rendered, 36 relative links and anchors resolved, both Mermaid diagrams parsed, and Git whitespace checks passed. The work remained within the four intended documentation files. |
| Completion status | Architecture approved with the engineering safeguards. Product behavior, performance and deployment checks remain pending implementation. |

### Phase 6 closure on 2026-12-07

Codex verified [PR #15](https://github.com/Mahesh1325/scale_forge/pull/15) targeted `main`, linked issue #5 for closure, and contained the four approved documentation files at `5c82aeddc94dfe72245427ad8e1881ddbd11c322`. With the owner's conditional authorization and checks passing, Codex squash merged it. `gh pr view 15` verified the squash commit [`12e46ff4c911c4a7e6633c321de9d430a14ffda2`](https://github.com/Mahesh1325/scale_forge/commit/12e46ff4c911c4a7e6633c321de9d430a14ffda2). `gh issue view 5` reported CLOSED as COMPLETED and Project #6 returned Done. `git fetch --prune origin` removed the merged remote-tracking branch. Codex fast-forwarded local `main`, verified the squash and reviewed commit trees matched, and deleted the completed local branch after checking the worktrees.

## SF-PLAN-004 — Prepare AGENTS.md and engineering guidelines

| Field | Record |
| --- | --- |
| Actual date and stage | 2026-12-07 (Asia/Kolkata), Plan, Phase 7 |
| Objective | Document repository guidance and approval boundaries for contributors and Codex under [issue #8](https://github.com/Mahesh1325/scale_forge/issues/8). |
| Codex interface, model and session | Codex desktop. Model and session reference not available. |
| Original prompt | See the [Plan-stage record](03-Plan/SF-PLAN-004.md) for the request and review decisions. |
| Human contributions and decisions | The owner specified guide coverage, approved the Phase 6 architecture safeguards, and authorized a Phase 7 commit, push and pull request. Merge approval was pending at authoring. [PR #16](https://github.com/Mahesh1325/scale_forge/pull/16) merged on December 7, 2026. |
| Codex contributions | Drafted a root guide linking the approved documents. Mapped instructions to the repository baseline, separated planned checks from current checks, and documented sensitive-operation approval boundaries. |
| Files created or modified | `AGENTS.md`, `evidence/03-Plan/SF-PLAN-004.md`, `evidence/README.md`, `evidence/CODEX_EVIDENCE.md`. |
| Git and Project verification | Created `docs/SF-PLAN-004-engineering-guidelines` from synchronized `main` at `12e46ff4c911c4a7e6633c321de9d430a14ffda2`. `gh project item-edit` moved issue #8 from Todo to In Progress. A separate `gh project item-list 6` read confirmed the saved status. |
| Documentation verification | `git ls-tree -r --name-only HEAD` confirmed six referenced baseline paths and the absence of an application package manifest. Both documented Git diff commands ran, and `pnpm.cmd --version` returned 12.26.0. PowerShell `ConvertFrom-Markdown` rendered all four affected files and the link check resolved 46 relative links and anchors. Scoped Git whitespace checks passed for both tracked edits and both new files. Application scripts remain for the scaffold. |
| Supporting evidence | [Root guide](../AGENTS.md) and [Plan-stage record](03-Plan/SF-PLAN-004.md). |
| Completion status | Contributor guidance prepared for owner review; application checks are planned for the scaffold and implementation. |

## SF-PLAN-002 — Design simulation engine and mathematical models

| Field | Record |
| --- | --- |
| Actual date and stage | 2026-12-08 (Asia/Kolkata), Plan, Day 2 Phase 8 |
| Objective and prompt | Day 2 Phase 8 prompt in the Codex conversation, “Simulation Engine Mathematical Models.” It requests deterministic load, queue, latency, routing, failure, cost and reference models under [issue #6](https://github.com/Mahesh1325/scale_forge/issues/6). |
| Codex interface, model and session | Codex with IDE context. Specific model and session reference unavailable. |
| Owner decisions | Retain the approved MVP scope, define a browser-runnable deterministic simulation and verify the math locally. Authorize a focused feature branch, commit, push and PR for #6. Merge is subject to the repository's owner approval workflow. |
| Codex contributions | Specified 100 ms default ticks, service-first queues, logical request conservation, modeled p95, outage/drop semantics, and versioned USD estimates. Compared event scheduling, analytical and aggregate-flow alternatives. Derived numerical expectations for normal, saturated and failed storefront windows and changed rate inputs. |
| Baseline and GitHub | `git fetch origin main --prune` and `git rev-parse HEAD origin/main FETCH_HEAD` confirmed `2df59137803e7743e8fb3d9bd4335801a31939e5`; checkout started clean. Created `docs/SF-PLAN-002-simulation-mathematical-models`. `gh issue view 6` confirmed it was open and Project #6 listed Todo at baseline. |
| Math verification | `node --check evidence/03-Plan/SF-PLAN-002-reference.mjs` passed with Node.js v24.19.0. `node evidence/03-Plan/SF-PLAN-002-reference.mjs` verified 27 named numerical vectors, including 125 fractional queue invariant cases and three identical reference replays. |
| Documentation verification | `git diff --check` passed. A temporary Node.js and Markdown-it 14.1.0 check rendered six changed Markdown files and resolved 59 relative links and anchors. The diff contained no Mermaid changes. Application, browser and deployment checks remain for implementation. |
| Supporting evidence | [Mathematical specification](../docs/simulation-models.md), [reference vectors and storefront targets](03-Plan/SF-PLAN-002.md), and [executable reference](03-Plan/SF-PLAN-002-reference.mjs). |
| Pull request | [PR #17](https://github.com/Mahesh1325/scale_forge/pull/17) opened against `main` with `Closes #6` after the staged whitespace check passed. Review was pending at authoring. GitHub records the squash merge on December 9, 2026. |
| Remaining verification | Verify cross-runtime replay, performance, browser persistence and the deployed storefront after implementation. The later squash commit was `ff0441b3`. Issue #6 is Done. |

## SF-PLAN-003 — Database schema and data models

On 2026-12-09 the owner requested executable migrations, TypeScript contracts and role-based verification in the Task 09 Codex attachment for [issue #7](https://github.com/Mahesh1325/scale_forge/issues/7), and authorized squash merge after validation. Codex implemented the [schema, ER diagram and save/load example](../docs/database-schema.md), [domain contracts](../domain/models.ts) and [database tests](../supabase/tests/design-history.mjs) from main at `ff0441b3bca945718df7a363b155e698807f9da5`. Session identifier unavailable.

With temporary Node tooling, `node supabase/tests/design-history.mjs` passed against fresh PGlite PostgreSQL with simulated Auth claims, two authenticated identities and the anonymous role. It exercised persistence, constraints, immutability, fractional and nullable metrics, replay, terminal run uniqueness, deletion and cross-owner isolation. `tsc --noEmit --strict --target ES2022 domain/models.ts` passed. Task 11 still needs Supabase JWT, PostgREST and adapter integration verification.

## SF-BUILD-001 — Initialize the workbench

On 2026-12-09 the owner authorized implementation and a PR for [issue #9](https://github.com/Mahesh1325/scale_forge/issues/9). Codex built the root application, landing and workspace routes. The [Build record](04-Build/SF-BUILD-001.md) documents the prompt, implementation decisions and verification.

## SF-CAN-002 through SF-CAN-010 — Interactive editor

On 2026-12-16 the owner requested completing M02 in dependency order and approved parallel workstreams. The [Day 4 editor record](04-Build/SF-CAN-002-workbench.md) tracks the implementation, verified browser workflow and outstanding simulation and production acceptance.

## SF-SIM-001 and SF-CAN-010

The [worker integration record](04-Build/SF-SIM-001.md) covers the owner decision on PR #35, deterministic execution, numerical and browser verification, and the EOD walkthrough.

## SF-SIM-002 — Configure and replay workloads

On 2026-12-17 the owner authorized independent M03 development. Codex reviewed the existing engine and tracked the remaining work as [workload controls #38](https://github.com/Mahesh1325/scale_forge/issues/38), [timeline metrics #39](https://github.com/Mahesh1325/scale_forge/issues/39) and [overload playback #40](https://github.com/Mahesh1325/scale_forge/issues/40).

The editor maps constant rates, ramps, spikes and repeating intervals to the existing traffic contract. Applying the form preserves the graph, traffic classes, seed and fault schedule. The worker replays the applied workload after results are reset. Saving and reopening uses the existing document format. Lint, type check, 30 tests and the production build passed locally. Edge exercised the bundled worker and reopened a configured spike with 34,000 offered and 30,000 successful requests.

## SF-SETUP-004 — Configure Supabase and Vercel

On 2026-12-10 the owner reported completing the cloud project connections and requested implementation under [issue #10](https://github.com/Mahesh1325/scale_forge/issues/10). The [Operations record](01-Manual-Setup/SF-SETUP-004.md) identifies the account-backed adapter, runtime checks, migration, actual local verification and outstanding hosted evidence.

On 2026-12-11 the hosted two-user Auth, RLS and persistence suite passed. The operations record includes the results and the pending protected-preview check.

The owner verified both starter templates on the protected preview. The operations record also documents the run-retry correction and final security checks.

Issue #10 closed after owner-reported production verification. The December 15 preflight recorded 10 of 11 M01 issues Done. Phase 1 reached 11 of 11 on December 16 after the CI workflow landed, passed on main, and issue #11 closed as Completed. The [operations record](01-Manual-Setup/SF-SETUP-004.md) links the deployment evidence and GitHub Actions runs.

**SF-DOC-002, December 21, 2026.** The owner requested remediation of [PR #21](https://github.com/Mahesh1325/scale_forge/pull/21) in the studio and Learning Center brief. Codex reconciled the register with main, checked GitHub issue events, commit dates and Actions runs, and separated historical owner reports from anonymous deployment checks. The original model label comes from the historical record. Session metadata and private session output are unavailable for independent review. See [#56](https://github.com/Mahesh1325/scale_forge/issues/56).

## SF-SIM-003 and SF-SIM-004 — Metrics and playback

On 2026-12-17 the owner authorized independent Phase 3 development. Codex implemented [simulation metrics #39](https://github.com/Mahesh1325/scale_forge/issues/39) and [overload playback #40](https://github.com/Mahesh1325/scale_forge/issues/40) on the existing simulation worker. The timeline displays completed windows on a common simulated clock. Pause, reset and keyboard scrubbing select the visible window and its limiting node. The selected window highlights the diagnosed node and explains the state in text.

The engine collects successful delays for each completion window. It calculates p95 from that distribution and preserves cumulative request accounting in the existing result fields. Optional interval metrics keep older stored results readable. Cache hit rate divides actual hits by processed lookups. The numerical test confirms 60 hits out of 80 lookups, a 14 ms modeled p95 and an empty p95 for the following idle window. The browser fixture checks the single API at 600 successful requests/s and 300 queued operations during overload.

The [M03 production verification and owner walkthrough](04-Build/SF-SIM-EOD.md) records the deployed revision, automated results and pending EOD checks.

## SF-COST-001, SF-OPT-001 and SF-COST-002

The owner requested a costed comparison after the approved Phase 4 release. The [storefront comparison](04-Build/SF-COST-001.md) records the pricing scope, Codex implementation, expected numbers and EOD verification. The [automated browser scenario](../e2e/cost.spec.ts) exercises both prices, checks that preview preserves the original graph and reopens the applied design.

## SF-FAIL-001 and SF-FAIL-002 — Scheduled faults and recovery

The owner authorized Phase 4 development using the approved fault and routing model. Codex tracked [fault scheduling #43](https://github.com/Mahesh1325/scale_forge/issues/43) and [fault visualization and storefront recovery #44](https://github.com/Mahesh1325/scale_forge/issues/44). The editor adds validated fault windows to the saved scenario. Timeline controls jump to fault transitions, and the canvas reports node availability independently of bottleneck ranking.

The independent overlap test applies 50% capacity for three seconds with a nested one-second outage. It verifies the effective capacity, rejection, queue loss, backlog, recovery, balanced counts and exact replay. Playwright runs both starters through a saved 40–50 s API outage. The single path serves 0 requests/s during the fault, and the replicated path serves 600 requests/s through the surviving replica. The tests verify outage and recovery labels and total response counts. Owner EOD review covers scheduling a reduced-capacity fault, stepping through both transition boundaries, and explaining why the load balancer reroutes new work while retained work stays in its original queue.

## 2026-12-17 · Integration, QA and documentation

Prompt reference in the Codex IDE conversation, “ScaleForge — Phase 5 Closure and Phase 6 Competition Readiness”, attachment 49645f96-2c85-48dc-a2d4-d02cd4e74891. Model and session identifiers unavailable. The owner authorized squash merging [#49](https://github.com/Mahesh1325/scale_forge/pull/49) at 31316c9 and deferred manual acceptance. Codex verified the deployment, confirmed the cost and outage comparison and closed M05 with three completed items.

- **SF-INT-001 · Build · [#50](https://github.com/Mahesh1325/scale_forge/issues/50)**. Codex revised navigation, inspector routing and unapplied edit handling. Successful reruns restart playback while unsuccessful retries preserve the prior result.
- **SF-QA-001 · Test · [#51](https://github.com/Mahesh1325/scale_forge/issues/51)**. Codex exercised browser workers, changed capacity, graph repair, narrow layouts, recovery and exact replay. The [verification record](10-Final-Submission/README.md#verification-record) records commands, failures, fixes, measured times and scope.
- **SF-DOC-001 · Document · [#52](https://github.com/Mahesh1325/scale_forge/issues/52)**. Codex updated the README and assembled the [demo, gap analysis and owner checklist](10-Final-Submission/README.md). [Release and submission #53](https://github.com/Mahesh1325/scale_forge/issues/53), manual acceptance and separate evidence review remain pending.

## SF-UX-001 — Workspace, learning and acceptance preparation

On 2026-12-21 the owner requested “ScaleForge — Premium Immersive UI/UX and Interactive Learning Center” in the IDE, attachment 181fa69c-74a3-48fa-ba6d-f8a38ab60c3e. Model and session identifiers unavailable. The owner kept manual acceptance for the revised interface and reserved merge approval. Codex opened [#55](https://github.com/Mahesh1325/scale_forge/issues/55) on [Project #6](https://github.com/users/Mahesh1325/projects/6), audited the public app, implemented the studio, tour, playback and lessons and wrote the [owner workshop](../docs/owner-learning.md). The [audit and verification log](04-Build/SF-UX-001.md) distinguishes local observations from deployment and manual acceptance. Evidence reconciliation is a [separate review](https://github.com/Mahesh1325/scale_forge/pull/21) tracked in [#56](https://github.com/Mahesh1325/scale_forge/issues/56). No new merge, submission or owner sign-off is recorded here.
