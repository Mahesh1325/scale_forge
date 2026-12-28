# ScaleForge

**Design. Simulate. Break. Optimize. Scale.**

[Launch the live simulator](https://scale-forge-xi.vercel.app/simulator) · [Demo script and acceptance checklist](evidence/10-Final-Submission/README.md) · [Project board](https://github.com/users/Mahesh1325/projects/6)

A diagram shows where requests go. What happens when a storefront gets three times the traffic and its only API goes offline? ScaleForge lets developers and students test that design, identify the limiting component and put a monthly price on a replica. Run it in a desktop browser without signing in or provisioning infrastructure.

![Single API unavailable during a simulated storefront outage](evidence/04-Build/SF-UX-001/after-desktop-playback.png)

## Try the storefront

These instructions describe the revised workspace on this branch. The public deployment follows reviewed releases on `main`. Choose **Start tour** for a guided run or **Learn** for six editable experiments. See the [owner workshop](docs/owner-learning.md) and [visual audit and revised acceptance steps](evidence/04-Build/SF-UX-001.md).

1. In **Design Studio**, choose **Single API** and **Open starter**. Select a node to inspect its capacity, queue and delay. Choose a library type and **Add** or drag it onto the grid. Use the inspector to connect nodes.
2. In **Simulation Lab**, keep 300 requests/s for 20 seconds and 900 for the next 40. Apply the workload and run. Select successful throughput and scrub past 30 seconds. The API handles 600 requests/s.
3. In **Chaos Lab**, schedule an outage on API `a` starting at 40000 ms for 10000 ms. Run again. Jump to outage and recovery in **Fault events**.
4. Check the monthly rates in **Cost & Optimization**. Below playback, choose **Compare with replica**. The second API restores 600 successful requests/s during the fault for an illustrative $20 more per month. Compare before applying.
5. Apply the replica, save, reload, reopen and run. Saving replaces one design in this browser on this site. Account storage is a separate workflow.

![Modeled requests, latency and monthly USD with and without the replica](evidence/04-Build/SF-UX-001/after-desktop-cost.png)

## How it works

Next.js and React render the workbench. React Flow handles canvas interactions. Strict TypeScript and Zod define and validate the directed graph, workload, faults and pricing. Canvas positions stay outside the simulation. A browser worker runs the same aggregate model tested in Node.js. The timeline plays back its samples. The cost module prices provisioned nodes, and the replica comparison runs a second scenario with the original traffic, seed and faults.

Read the [requirements](docs/requirements.md), [system architecture](docs/architecture.md), [simulation and cost equations](docs/simulation-models.md) and [database design](docs/database-schema.md). Vercel hosts the public demo. Supabase provides templates and optional account storage. Bundled templates cover service outages.

## Run locally

Use Node.js 24 and pnpm 12.26.0. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Open http://localhost:3000 and choose **Launch Simulator**. On Windows PowerShell, use `pnpm.cmd` if script execution is restricted.

### Verify a production build

```sh
pnpm run lint
pnpm run typecheck
pnpm run test
node evidence/03-Plan/SF-PLAN-002-reference.mjs
pnpm run build
pnpm exec playwright install chromium
pnpm run test:e2e
```

Playwright starts the build on port 4321. Set `SF_E2E_URL` to test an existing deployment. Set `SF_BROWSER_CHANNEL=firefox` after installing Playwright Firefox to run the same scenarios in a second engine.

### Account storage and deployment

Public routes work without configuration. To enable account storage, copy [.env.example](.env.example) to ignored `.env.local`. In the intended Supabase development project's **Connect** dialog, copy the project URL and publishable key to the corresponding variables. Restart Next.js. At `/designs`, sign in with an existing confirmed email/password user, choose **Use storefront starter**, save and reopen a design. Editing and saving an open design appends a revision. Anonymous template reads are available at `/api/templates`; HTTP 503 indicates missing configuration or an unavailable service.

Match the project's reference in Dashboard → Project Settings → General to the owner-approved development target. With the Supabase CLI authenticated locally, use `supabase link --project-ref <approved-ref>`, inspect `supabase migration list --linked` and `supabase db push --linked --dry-run`. Apply with `supabase db push --linked` only if the pending versions match the checked-in migrations and the target is confirmed. Reconcile any preexisting schema/history discrepancy before proceeding. The second migration atomically creates a design and its first revision under the caller's RLS identity.

In the existing Vercel project, verify Settings → Git points to `Mahesh1325/scale_forge`, production branch `main`, and Settings → Build and Deployment uses Node 24 and repository root. The repository selects Next.js and the pinned pnpm via Corepack. Set `ENABLE_EXPERIMENTAL_COREPACK=1` and the two public variables in Settings → Environment Variables for **Preview**, using the approved development database. Configure **Production** separately with its approved target before an authorized merge. Rebuild the preview after environment changes. A Git push should produce a deployment tied to the PR commit. Verify `/`, `/learn`, `/simulator`, `/designs` and `/api/templates` on that deployment.

Run `node --test supabase/tests/documents.mjs` for local decoding checks. For hosted verification, configure two distinct, confirmed, disposable email/password accounts in Supabase Authentication → Users. In ignored `.env.test.local`, set `SF_TEST_PROJECT_REF`, `SF_TEST_A_EMAIL`, `SF_TEST_A_PASSWORD`, `SF_TEST_B_EMAIL` and `SF_TEST_B_PASSWORD`. Run `node --env-file=.env.local --env-file=.env.test.local supabase/tests/hosted.mjs`. The suite checks the project reference, uses ordinary JWT sessions, and deletes its own generated design and linked fixture history. Keep credentials and session data out of evidence.

## Competition and evidence

ScaleForge is a GFG 30-Day Codex Challenge project. See the [development workflow](docs/development-workflow.md), [Codex register](evidence/CODEX_EVIDENCE.md), [CI runs](https://github.com/Mahesh1325/scale_forge/actions/workflows/ci.yml) and [verification record](evidence/10-Final-Submission/README.md). Owner review, assistive-technology acceptance and final submission are pending.

See the [MIT license](LICENSE).

## Limits

The model uses acyclic request paths, bounded queues and fixed service delays. Throughput and latency are estimates. The recommendation evaluates an eligible single-API path.

In **Cost & Optimization**, choose **Fetch cloud prices** to compare current USD on-demand Linux VM list rates from AWS, Azure, and Google Cloud. Apply a provider and run the simulation. Each graph node represents one self-managed 2-vCPU, 8-GiB VM using the displayed SKU and US region. Monthly estimates use 730 hours, with each VM rounded to cents before totaling. Storage, managed services, usage, network transfer, and discounts are outside this estimate. Saved designs retain the applied rates and fetch timestamp for replay. Refresh and apply again to use a newer price. Manual prices and the guided demo remain available.

AWS and Azure need no pricing credentials. For Google Cloud, enable the Cloud Billing API in a Google Cloud project and set the server-side `GOOGLE_CLOUD_PRICING_API_KEY`. See [Google Cloud Pricing API setup](https://docs.cloud.google.com/billing/docs/how-to/get-pricing-information-api).
