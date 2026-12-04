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
