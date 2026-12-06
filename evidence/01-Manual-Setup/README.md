# ScaleForge manual setup record

**Documented on 2026-12-03 (Asia/Kolkata).** Setup establishes the repository and local development tools needed to begin ScaleForge for the GFG 30-Day Codex Challenge. The documentation and checks are recorded in [SF-SETUP-001](../CODEX_EVIDENCE.md#sf-setup-001--initialize-the-codex-evidence-pack).

## Manual activities reported by the project owner

| Reported activity | Independent observation on 2026-12-03 |
| --- | --- |
| Created the GitHub repository and prepared the initial README | The local checkout has a GitHub remote and a tracked [project README](../../README.md). GitHub repository creation was reported by the owner. |
| Checked development tools and installed pnpm | The version checks below confirm tool availability in this session. |
| Configured the global Git identity | Both global identity fields are populated and effective in this checkout. |
| Cloned the repository and verified remote connectivity | A local Git checkout and its upstream configuration were verified. The earlier connectivity check was reported by the owner. |
| Created the stage-wise evidence folders | All ten existing stage directories in the [evidence index](../README.md#stage-index) were present locally. |

## Verified tool versions

| Tool | Command | Observed version |
| --- | --- | --- |
| Git | `git --version` | `2.53.0.windows.1` |
| Node.js | `node --version` | `v24.19.0` |
| npm | `npm.cmd --version` | `11.17.0` |
| pnpm | `pnpm.cmd --version` | `12.26.0` |
| VS Code | `code --version` | `1.136.2` |
| GitHub CLI | `gh --version` | `2.106.0` |

PowerShell's execution policy blocked the npm and pnpm `.ps1` shims. Both `.cmd` shims succeeded under the existing policy. VS Code printed its version alongside a Crashpad access diagnostic.

## Repository and Git verification

Run repository checks from the ScaleForge checkout. Results below omit remote URLs, identity values, account names and credential output.

| Check | Command | Sanitized result |
| --- | --- | --- |
| Working tree and branch | `git status --short --branch` and `git branch --show-current` | Clean before documentation edits, on `main` tracking `origin/main`. The status reflects local tracking information. |
| Baseline commit | `git log -1 --format=%H` | `44f8344598b1f604574ba7f81aa58544fc30e318` before the documentation changes. |
| Upstream | `git config --get-regexp '^branch\.main\.(remote\|merge)$'` | Remote `origin`, merge ref `refs/heads/main`. |
| Remote configuration | `git remote get-url --all origin` and `git remote get-url --push --all origin` | Both fetch and push endpoints use GitHub HTTPS. These are configuration checks. |
| Git identity | `git config --global --get user.name` and `git config --global --get user.email`, then `git config --show-scope --get <key>` for each key | Both fields are populated globally and both effective values come from global scope. |
| GitHub CLI authentication | `gh auth status` | The sandboxed check returned exit 1 after a network access denial. The network-enabled retry returned exit 0 and reported a logged-in account. |
| Stage folders and repository files | `Get-ChildItem -LiteralPath evidence -Directory` and `git ls-files` | All ten stage directories exist locally. The baseline tracked files were the root README, license and ignore rules. |

The owner configured identity at global scope. This gives Git a consistent default author identity across local repositories. Git author metadata and GitHub account authentication are separate settings.

## Pending setup and known blockers

- Current Git remote connectivity and repository write access are pending verification. Deployment remains pending for the Ship stage.
- For PowerShell package-manager checks, use the verified `.cmd` shims.
- Confirm official challenge submission requirements and repository visibility before submission.

**Next planned activity**

1. Finalize and commit the evidence documentation.
2. Configure GitHub Projects and issue tracking.
3. Establish the branching and pull request workflow.
4. Begin the [Understand and Plan stages](../README.md#stage-index).

## SF-SETUP-002 — GitHub Project management setup

**Recorded on 2026-12-06 (Asia/Kolkata).** This entry follows the initial setup record above. The goal was to establish a GitHub workflow for prioritizing, tracking and verifying ScaleForge development. The owner set up the Project and configured its automation. Codex inspected the setup, prepared the backlog for approval, then created and verified the approved issues. See the [evidence register entry](../CODEX_EVIDENCE.md#sf-setup-002--github-project-management-setup).

### Owner setup and independent observations

| Owner-reported setup | Independently verified through GitHub CLI |
| --- | --- |
| Created the Project, linked the repository and configured the default repository. | Repository metadata lists the private, open [Scale Forge Project #6](https://github.com/users/Mahesh1325/projects/6) for [Mahesh1325/scale_forge](https://github.com/Mahesh1325/scale_forge). The default repository setting was reported by the owner. |
| Configured statuses and custom fields. | The Status options were Todo, In Progress, Done, Backlog, Testing and In Review. Priority offered P0 - Critical, P1 - High, P2 - Medium and P3 - Low. Track offered Frontend, Backend, Simulation and Shared. Codex Stage offered Manual Setup / Operations, Understand, Plan, Build, Test, Review, Document, Ship and Automate after the owner's update. Day was verified as a number field. |
| Created repository labels. | GitHub returned 20 labels. The backlog reused `Setup`, `architecture`, `backend`, `codex-evidence`, `devops`, `documentation`, `frontend`, `simulation-engine` and `testing`. |
| Created eight development milestones. | GitHub returned eight open milestones during the preflight. See the list below. |
| Opened the initial setup issue and checked Linux GitHub CLI authentication. | [SF-SETUP-002 (#2)](https://github.com/Mahesh1325/scale_forge/issues/2) exists and was open on readback. Codex verified authentication in its Windows environment. The Linux checks were reported by the owner. |

| GitHub milestone | Title as verified during preflight |
| --- | --- |
| [#1](https://github.com/Mahesh1325/scale_forge/milestone/1) | M01 - Foundation & Architecture |
| [#2](https://github.com/Mahesh1325/scale_forge/milestone/2) | M02 - Visual Architecture Canvas |
| [#3](https://github.com/Mahesh1325/scale_forge/milestone/3) | M03 - Live Load Simulation Engine |
| [#4](https://github.com/Mahesh1325/scale_forge/milestone/4) | M04 - Failure & Bottleneck Analysis |
| [#5](https://github.com/Mahesh1325/scale_forge/milestone/5) | M05 - Cloud Cost & Optimization |
| [#6](https://github.com/Mahesh1325/scale_forge/milestone/6) | M06 - Integration & Feature Completion |
| [#7](https://github.com/Mahesh1325/scale_forge/milestone/7) | M07 - Testing, Security & Polish |
| [#8](https://github.com/Mahesh1325/scale_forge/milestone/8) | M08 - Deployment & Final Submission |

### Approved backlog and verified Project values

Codex drafted nine issues with objectives, context, scope, checklists, measurable acceptance criteria, dependencies where applicable, deliverables and evidence requirements. GitHub timestamps place creation on 2026-12-06, from 18:44:22 to 18:44:37 IST. During execution, Codex verified each saved title and body against the approved draft, checked the labels and Project membership, and confirmed that all nine were open, assigned to `Mahesh1325` and attached to milestone #1. Readback confirmed **45 of 45 Project values**, five per issue. A fresh readback during documentation confirmed the same fields, labels, assignee, milestone and open state.

| Task ID | GitHub issue | Status | Priority | Track | Codex Stage | Day | Labels |
| --- | --- | --- | --- | --- | --- | ---: | --- |
| SF-SETUP-003 | [#3](https://github.com/Mahesh1325/scale_forge/issues/3) | Todo | P1 - High | Shared | Manual Setup / Operations | 1 | Setup, devops, documentation |
| SF-UND-001 | [#4](https://github.com/Mahesh1325/scale_forge/issues/4) | Todo | P0 - Critical | Shared | Understand | 1 | documentation, codex-evidence |
| SF-PLAN-001 | [#5](https://github.com/Mahesh1325/scale_forge/issues/5) | Todo | P0 - Critical | Shared | Plan | 1 | architecture, documentation |
| SF-PLAN-002 | [#6](https://github.com/Mahesh1325/scale_forge/issues/6) | Todo | P0 - Critical | Simulation | Plan | 2 | architecture, simulation-engine |
| SF-PLAN-003 | [#7](https://github.com/Mahesh1325/scale_forge/issues/7) | Todo | P0 - Critical | Backend | Plan | 2 | architecture, backend |
| SF-PLAN-004 | [#8](https://github.com/Mahesh1325/scale_forge/issues/8) | Todo | P0 - Critical | Shared | Plan | 1 | documentation, codex-evidence |
| SF-BUILD-001 | [#9](https://github.com/Mahesh1325/scale_forge/issues/9) | Todo | P0 - Critical | Shared | Build | 2 | Setup, frontend |
| SF-SETUP-004 | [#10](https://github.com/Mahesh1325/scale_forge/issues/10) | Todo | P1 - High | Shared | Manual Setup / Operations | 2 | Setup, devops |
| SF-AUTO-001 | [#11](https://github.com/Mahesh1325/scale_forge/issues/11) | Todo | P1 - High | Shared | Automate | 3 | devops, testing |

### Execution environment and verification

Codex ran in the desktop app using Windows PowerShell and native GitHub CLI (`gh.exe`). The documentation session reported GitHub CLI version `2.87.3`. WSL returned that it was not installed on the execution host. The GitHub operations targeted the repository and Project directly. The local checkout was on `main` tracking `origin/main` at `69d858e363d961cccd29732df1d4bc10760cca4f` before the documentation edits.

| Step | Commands and observed result |
| --- | --- |
| Repository and authentication | `git remote -v` confirmed the matching origin from the nested checkout. Network-enabled `gh api user --jq .login` and `gh auth status` confirmed the authenticated account and the required `repo` and `project` scopes. `gh repo view Mahesh1325/scale_forge --json nameWithOwner,viewerPermission,owner,projectsV2,defaultBranchRef` reported repository `ADMIN` access. The assignee endpoint succeeded, and a read-only `gh api graphql` query returned `viewerCanUpdate: true` for the Project. |
| Inventory and duplicate preflight | Paginated `gh api` reads of the repository's issues, labels and milestones confirmed inventory. The issue read used `state=all` and excluded pull requests. Codex checked the titles and bodies before creation and found none of the nine proposed task IDs. `gh project view 6 --owner Mahesh1325` and `gh project field-list 6 --owner Mahesh1325` confirmed the Project, field names and option IDs. A GraphQL field query confirmed the Day type. |
| Approved writes | `gh api --method POST repos/Mahesh1325/scale_forge/issues --input -` created issues #3–#11 with labels, assignee and milestone. `gh api graphql --input -` added those nine items using `addProjectV2ItemById` and returned 45 successful `updateProjectV2ItemFieldValue` results using the discovered options. |
| Independent readback | The paginated issue API and `gh project item-list 6 --owner Mahesh1325 --limit 100 --format json` confirmed the saved metadata and Project values. An all-state title-prefix check found each task ID on exactly one issue. |

The initial Git commands ran outside the nested checkout and returned `fatal: not a git repository`. Running them from the checkout confirmed the expected remote. Restricted GitHub calls returned `error connecting to api.github.com`, and the restricted auth check reported an invalid token. The network-enabled retry authenticated successfully with the existing credentials. The first post-create duplicate check counted references in dependency sections. Checking the bracketed title prefix confirmed exactly one owning issue per task ID while preserving the dependency references. The issue creation and Project write calls succeeded without retries.

### Project automation

The project owner confirmed enabling these rules in [Project #6 workflows](https://github.com/users/Mahesh1325/projects/6/workflows).

| Event | Configured Status | Evidence |
| --- | --- | --- |
| Item added | Todo | Owner-confirmed |
| Item closed | Done | Owner-confirmed |
| Item reopened | Todo | Owner-confirmed |
| Pull request merged | Done | Owner-confirmed |

**Pending verification** applies to independent workflow inspection and tests of the Item added, Item reopened, and Pull request merged triggers. The nine Todo readbacks validate the saved field values. Codex set those values explicitly during backlog creation, so the readbacks do not establish that the Item added rule fired.

#### Item closed automation test

- **Owner confirmation on 2026-12-06.** The owner reported that a screenshot confirmed the successful Item closed → Done test on [SF-SETUP-002 (#2)](https://github.com/Mahesh1325/scale_forge/issues/2). A screenshot file was not supplied for this record.
- **Independent GitHub readback.** The issue API reported #2 closed as completed at 19:10:14 IST. The issue timeline recorded the close event by `Mahesh1325`, and Project #6 showed the issue in Done. These reads corroborate the resulting state. Attribution to the automation comes from the owner's screenshot confirmation.

### Prompt references and approvals

The relevant prompts are in the Codex desktop chat. The task ID and excerpts below identify the messages. A session ID, model name and screenshots were not available for this record.

- **Original request, “Task: SF-SETUP-002 — Create Initial GitHub Development Backlog.”** The owner provided nine titles and their required metadata. The approval boundary was explicit: “Begin with Phase A only. Stop and wait for approval before performing remote write operations.”
- **Approval and field decision.** “Phase A approved.” The owner reported separating Understand and Plan, approved the Backend and Simulation track mappings, and instructed Codex to proceed with Phases B and C using the separate options. Codex re-read the field options and duplicate-checked the repository before writing.
- **Documentation request.** “Complete the evidence documentation for SF-SETUP-002 — GitHub Project Management Setup.” The owner supplied the four automation rules and requested separate attribution for human-confirmed and independently verified results, preservation of existing records, and human review before commit or push.
