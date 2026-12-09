# ScaleForge Codex Evidence Pack

ScaleForge is the planned **Live System Design Load & Cloud-Cost Simulator** for the GFG 30-Day Codex Challenge. It aims to help developers explore how traffic, capacity and component failures affect a system design, and estimate infrastructure costs before provisioning resources. The [project README](../README.md) describes the problem and planned capabilities.

Start with the [Codex Evidence Register](CODEX_EVIDENCE.md) for a chronological account of Codex-assisted work, human decisions and verification. The [manual setup record](01-Manual-Setup/README.md) captures the starting environment and its known limitations. Use the stage index to find supporting material as work progresses.

## Stage index

The paths below are relative to `evidence/`. Later-stage directories are present locally. Git will include them when they contain tracked files.

| Directory | Evidence to record |
| --- | --- |
| [`01-Manual-Setup/`](01-Manual-Setup/README.md) | Consolidated setup record, tool versions and repository checks |
| [`02-Understand/`](02-Understand/SF-UND-001.md) | Problem definition, intended users, requirements and success criteria |
| `03-Plan/` | [System architecture](03-Plan/SF-PLAN-001.md), [simulation model verification](03-Plan/SF-PLAN-002.md) and [engineering guidelines](03-Plan/SF-PLAN-004.md) |
| `04-Build/` | Implementation changes, Codex iterations and design trade-offs |
| `05-Test/` | Test commands, observed results and reproducible benchmark scenarios |
| `06-Review/` | Review findings, bug reproductions, fixes and re-verification |
| `07-Document/` | Documentation decisions and supporting material for documentation tasks |
| `08-Ship/` | Deployment record, release references and smoke-test results |
| `09-Automate/` | Automation definitions, triggers and observed run results |
| `10-Final-Submission/` | Final evidence summary, demo links and confirmed submission details |

## Recording guidelines

- Add one register entry per meaningful Codex task. Use a stable ID, actual activity date and primary stage. Link related stages and evidence as needed.
- Save the original prompt or a retrievable reference and capture follow-ups that changed the outcome. Record the interface, model and session reference as observed. Use `Not available` for missing metadata and `Pending verification` for checks still open.
- Describe what Codex produced and what a human authored, decided, reviewed or approved. Label user-reported activities and record the independent checks that support them.
- Record runnable commands, the tested revision and relevant environment details. Report observed outcomes, including failures and reruns. For simulator results, record scenario inputs, units and assumptions. For benchmarks, record the measurement method and conditions. Label simulated estimates and measured runtime results explicitly.
- Link paths, GitHub issues, full commit SHAs and pull requests as they become available. Keep supporting evidence in its stage directory and link to it from the register. Use screenshots where they establish something the written record cannot show as clearly.
- Sanitize prompts, command output and screenshots before publication. Keep credentials, tokens, private email addresses and sensitive local system details out of the pack.
