# ScaleForge development workflow

Use one short-lived branch and one focused pull request per issue. Keep `main` ready to build and use it as the base for new work.

## Protect main

The approved policy is to use one active [GitHub ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) targeting `main`. Require a pull request, restrict deletion, block force pushes, and leave the bypass list empty. Set required approvals to zero so the solo owner can merge after reviewing the final diff.

Until CI is available, record the results of local checks in the PR. After [SF-AUTO-001](https://github.com/Mahesh1325/scale_forge/issues/11) establishes stable CI checks, require those checks by name on `main`. The ruleset, merge settings, and automatic branch deletion are pending application in GitHub.

## Branches and commits

Start from current `main`. Name the branch `<type>/<TASK-ID>-<short-kebab-case-description>`. Use `setup`, `feat`, `fix`, `docs`, or `ci` for the type. For example, issue #3 uses `setup/SF-SETUP-003-branching-workflow`.

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for commit subjects and the final squash title. Use the format `<type>(<optional-scope>): <imperative summary>`, omitting the parentheses when a scope adds no context.

- `docs(workflow): define branching and pull request conventions`
- `feat(simulation): report queue depth`
- `ci: check pull requests before merge`

## Pull requests, review, and testing

Open a PR into `main` and use the [pull request template](../.github/pull_request_template.md). Summarize the change and record the checks and their results. Include `Closes #<number>` when the PR satisfies the issue's acceptance criteria. Use `Refs #<number>` for partial work so the issue stays open. [GitHub issue-linking rules](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)

Before merging, the owner reviews the final diff against the linked issue, checks the verification results, and resolves blocking findings.

- **Documentation changes** need a whitespace check, a check of affected links, and a rendering check for any changed template.
- **Application changes** need the available lint, type checks, relevant tests, and build. Include a manual check when it covers behavior the automated checks miss.
- Record commands and outcomes. If a check is skipped, explain why. Once required CI is enabled, confirm it passes on the final PR revision.

## Squash merge and cleanup

The owner squash merges the PR using a conventional subject. Configure GitHub to offer squash merge only and to [delete merged head branches automatically](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-the-automatic-deletion-of-branches). After merging, confirm the intended changes reached `main` and verify the linked issue and Project status.

Switch to `main`, update it with `git pull --ff-only`, and prune stale remote-tracking references with `git fetch --prune`. Then delete the local task branch. A squash merge can cause `git branch -d` to refuse deletion because the original commits are absent from `main`. In that case, confirm the PR merged and the local branch has no additional work before deleting it.

## Owner, Codex, and evidence

The owner approves scope and repository settings, reviews the final diff, and decides when to merge. Codex can draft changes, review diffs, run checks, and prepare PR text and evidence within the approved scope.

Add one entry per meaningful Codex task to the [evidence register](../evidence/CODEX_EVIDENCE.md). Include the task ID, prompt or reference, human decisions, Codex contributions, and actual checks and results. Link the issue and PR and record the full squash commit SHA when available. Identify owner-reported activities and independently verified results.

## Example from issue to merge

1. Confirm the acceptance criteria for [SF-SETUP-003 (#3)](https://github.com/Mahesh1325/scale_forge/issues/3) and work on `setup/SF-SETUP-003-branching-workflow`.
2. Add the workflow guide and PR template, link the guide from the README, and record the documentation verification in the evidence register.
3. Open a PR into `main` titled `docs(workflow): define branching and pull request conventions`. Include `Closes #3` and the actual verification results.
4. The owner reviews the final diff, checks the acceptance criteria, and squash merges after verification passes.
5. Confirm that GitHub closed #3 and check its Project status. Record the PR URL and full squash SHA, then update local `main` and clean up the task branch.
