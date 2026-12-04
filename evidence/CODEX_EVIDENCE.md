# ScaleForge Codex Evidence Register

This register tracks Codex-assisted development for the GFG 30-Day Codex Challenge. Use the [evidence index](README.md) to find stage material and recording guidelines.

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
