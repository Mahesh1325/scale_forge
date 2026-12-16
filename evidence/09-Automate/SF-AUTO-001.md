# SF-AUTO-001 — Application continuous integration

**2026-12-16 · Automate · Day 4.** The owner asked Codex to reconcile M01 before continuing M02 and authorized finishing the scoped CI work. Codex checked the live issue and Actions history and implemented the workflow. The session reference is unavailable. [Issue #11](https://github.com/Mahesh1325/scale_forge/issues/11)

At preflight, GitHub reported issue #11 open and Todo. `gh run list` returned no runs, and `git ls-remote origin refs/heads/main` reported `f77a98676b7cce7c58f6209a143926f3466576ac`. The CI branch started from that revision.

The workflow runs on pull requests targeting `main` and pushes to `main`. It installs dependencies from the lockfile and runs lint, TypeScript, document tests and a production build in separate steps. It uses Node.js 24, reads the pnpm version from `package.json` and needs repository read access. [CI workflow](../../.github/workflows/ci.yml)

`actionlint -no-color .github/workflows/ci.yml` passed. Hosted acceptance requires links to a successful pull-request run, a controlled failure that identifies its step, and a successful run triggered by a push to `main`. These checks are pending.

The first hosted PR run passed every step. A temporary syntax-error probe failed at Lint, and its commit was reverted before the final hosted run. The isolated Windows checkout also passed frozen install, lint, type check, ten document tests and the production build.

- [Passing PR run](https://github.com/Mahesh1325/scale_forge/actions/runs/49735447904)
- [Controlled Lint failure](https://github.com/Mahesh1325/scale_forge/actions/runs/49735656489)
