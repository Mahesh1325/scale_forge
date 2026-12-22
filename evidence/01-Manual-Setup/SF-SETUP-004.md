# SF-SETUP-004 — Account storage and preview integration

December 10, 2026, Manual Setup / Operations. The Task 11 attachment and owner preparation update request reusing the existing Supabase and Vercel projects. The owner reported completing their dashboard connection. Codex (GPT-6.2 Astra, IDE context; reasoning effort and session ID unavailable) started from `ae09f229a00fd85fd45f2e22370064e1bd9788bd` on `feat/SF-SETUP-004-hosted-persistence` for [issue #10](https://github.com/Mahesh1325/scale_forge/issues/10).

The browser client uses email/password authentication and user-scoped PostgREST access. The public server endpoint creates a stateless client for template reads. The append-only adapter stores normalized inputs and results, checks returned documents, and uses a security-invoker SQL function for atomic design creation. Public routes and the simulation domain work without Supabase configuration. Setup, opt-in hosted tests and deployment settings are in the [README](../../README.md#account-storage-and-deployment).

| Check | Observed outcome |
| --- | --- |
| `node --test supabase/tests/documents.mjs` | 10 local tests passed, covering malformed documents, version and graph checks, and missing or invalid public configuration. |
| `node supabase/tests/design-history.mjs` with temporary PGlite module | Both migrations applied in an isolated database. Existing ownership and immutability tests passed along with new anonymous RPC denial, authenticated atomic save and rollback checks. Database claims were simulated. |
| `pnpm.cmd run lint`, `pnpm.cmd run typecheck`, `pnpm.cmd run build` | Passed after correcting an initial lint finding in the auth subscription. |
| `pnpm.cmd run start --hostname 127.0.0.1 --port 3011` with temporary Playwright/Chrome driver | Local production smoke passed for /, /simulator and /designs (HTTP 200), zero console or page errors. /api/templates returned HTTP 503 with unconfigured status. |
| Hosted Supabase | No local target link, public environment or confirmed test identities available during local verification. Hosted migration, JWT, PostgREST, adapter checks and corresponding screenshots pending. |
| Deployment | The existing Vercel Git integration reported success for implementation commit `bdcab95922b7555b34d12917f7ecbbae1894453a` on [draft PR #20](https://github.com/Mahesh1325/scale_forge/pull/20). Anonymous requests to /, /simulator, /designs and /api/templates on the [branch preview](https://scale-forge-git-feat-60780b-mmaheshbala2005-gmailcoms-projects.vercel.app) returned HTTP 302. The owner browser session was unavailable. Hosted page content, account behavior and deployment screenshots remain unverified. Production verification follows approval and merge. |

### Target verification on December 10

- The authenticated Supabase CLI linked the owner-supplied project ref `iiywhlvazlpqvoocidry`. The CLI identifies the project as Scale Forge and the linked database environment as production. The owner described its intended use as development.
- `supabase migration list --linked` showed both local migrations pending. `supabase db push --remote --dry-run` listed only `202612090001_design_history.sql` and `202612100001_create_design.sql`. A read-only PostgreSQL catalog query found zero conflicting relations or functions. The public REST endpoint answered HTTP 401 without credentials. Hosted migration execution and authenticated adapter verification are pending.
- The deployment comment from Vercel on PR #20 contains the supplied project ID `prj_cTKVLDAJDlJs3F1IEKicVnXBpQJZ`. Its dashboard URL identifies the project slug as `scale-forge` under a different team slug than the supplied scope. The preview template endpoint redirected to Vercel SSO. This verifies the repository-to-project connection; it does not verify preview-to-database connectivity.

### Hosted migration and verification

Both owner-authorized migrations were applied to the confirmed primary database of development project `iiywhlvazlpqvoocidry`. The guarded dry run matched only `202612090001_design_history.sql` and `202612100001_create_design.sql`. Remote history subsequently matched both local versions.

A read-only catalog check verified four RLS-enabled tables, the owner-scoped policies, validated primary/foreign keys and check constraints, the run-version index, and security-invoker RPC execution granted to authenticated clients and denied to anonymous clients. With the saved publishable configuration, hosted PostgREST returned both starter templates (HTTP 200) and denied anonymous architecture reads (HTTP 401, SQLSTATE 42501).

Lint, strict type checking, all 10 document tests, the PGlite integration suite and the production build passed. `pnpm audit --prod --audit-level high` reported no known vulnerabilities. Both local environment filenames are ignored; only the placeholder example is tracked. The full hosted test runner stopped at configuration validation because the test identities file was missing at the expected path. Live two-user JWT isolation and persistence remain pending.

Vercel metadata matched the supplied project ID. The protected preview redirected to Vercel SSO (HTTP 302); an authenticated preview session was unavailable. The PR remains a draft pending hosted verification.

### Hosted two-user verification on December 11

Corrected the local test filename and aligned its variable names with the runner. The configured project reference matched the approved development target. Git ignored both environment files and tracked neither.

`node --env-file=.env.local --env-file=.env.test.local supabase/tests/hosted.mjs` exited 0. Two distinct users signed in. Anonymous template reads succeeded, anonymous architecture reads and an invalid password were denied, and the second user could neither see the owner's private design and run nor append a revision. The suite verified immutable revisions, owner history reads, repeat run saves, result decoding and fixture cleanup. No migrations ran during this check.

The Vercel deployment check on the previously pushed head succeeded. An unauthenticated GET of the branch preview's `/api/templates` returned HTTP 302. Authenticated preview-to-database connectivity remains pending owner verification in a signed-in Vercel session.

### Final review and protected preview

On December 11 the owner confirmed the Preview variables were saved for the feature branch and redeployed it. In an authorized preview session the owner observed HTTP 200 from `/api/templates` with both `replicated-api` and `single-api`. GitHub reported successful Vercel checks at `c107c87`. This is manual endpoint evidence on that deployment.

Review found that JSONB key ordering could cause an identical run-save retry to fail. The decoder now orders the keys in the per-node reason counters before comparing run documents. The expanded hosted test saved a result with multiple counters twice, rejected a conflicting retry, and confirmed isolation and cleanup. The hosted runner exited 0. No migration or permission change was required.

`pnpm run lint`, `pnpm run typecheck`, `pnpm run build`, and all 10 tests in `node --test supabase/tests/documents.mjs` passed. `pnpm audit --prod --audit-level high` reported no known vulnerabilities. A value-suppressed scan of the five PR commits and working diff found no configured keys, test credentials or matching private-key/token patterns. Git ignores both local environment files. The tracked example contains only empty settings. At this checkpoint production deployment still required owner approval. The scan covered five commits plus the working diff before the sixth commit.

### Production verification and issue closure

[PR #20](https://github.com/Mahesh1325/scale_forge/pull/20) was squash-merged as `f77a98676b7cce7c58f6209a143926f3466576ac`. Vercel reported a successful production deployment. The anonymous check returned HTTP 302. The owner subsequently reported HTTP 200 and both starter templates, `replicated-api` and `single-api`, at the [production endpoint](https://scale-forge-mmaheshbala2005-gmailcoms-projects.vercel.app/api/templates).

After production verification, GitHub confirmed that [issue #10](https://github.com/Mahesh1325/scale_forge/issues/10) closed as Completed and its [Project #6](https://github.com/users/Mahesh1325/projects/6) status was Done. The contemporaneous local record states that main matched origin/main. The remote feature branch had been deleted and the local branch was removed after comparing its head and tree with the reviewed head and squash commit. The December 15 preflight showed 10 of 11 M01 issues Done, with the CI task still Todo.

On December 16, [PR #34](https://github.com/Mahesh1325/scale_forge/pull/34) landed the CI workflow. GitHub recorded the [passing pull request run](https://github.com/Mahesh1325/scale_forge/actions/runs/49735892256), the [controlled lint failure](https://github.com/Mahesh1325/scale_forge/actions/runs/49735656489), and the [passing push to main](https://github.com/Mahesh1325/scale_forge/actions/runs/49736080197). The CI task then closed as Completed. GitHub and Project #6 readback confirmed all 11 M01 issues closed and Done. [Issue #11](https://github.com/Mahesh1325/scale_forge/issues/11)

### December 21 link and chronology review

The preceding sections describe successive checkpoints. The protected preview and team deployment links above still returned HTTP 302 to Vercel for an anonymous client. The [current public endpoint](https://scale-forge-xi.vercel.app/api/templates) returned HTTP 200 on December 21. These checks cannot reproduce the earlier signed-in browser session. The two-user database and local cleanup results remain historical observations.

GitHub issue events and run timestamps confirm the sequence above. Issue #10 closed December 11 at 18:09 UTC. The main CI run succeeded December 16 at 06:35 UTC and issue #11 closed at 06:36 UTC. M01 reached 11 completed issues then. This count describes issues, independently of administrative milestone closure.
