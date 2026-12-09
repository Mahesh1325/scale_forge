# Account-backed design history

The browser remains the MVP repository. This [migration](../supabase/migrations/202612090001_design_history.sql) prepares optional account-backed persistence. A user explicitly imports a local design. The engine reads an immutable [domain input](../domain/models.ts) and never opens a database connection.

## Relationships and keys

```text
auth.users (1) ──< architectures (1) ──< architecture_versions (1) ──< simulation_runs
starter_templates ── copy graph JSON ──> new private architecture version
```

| Table | Identity and contents | Lifetime |
| --- | --- | --- |
| auth.users | Supabase-managed UUID | Removing the account cascades through its designs. |
| architectures | Composite primary key (owner_id, id), display name and creation time | Owner may rename or delete. Deletion permanently removes its versions and results. |
| architecture_versions | Primary key (owner_id, architecture_id, revision), composite foreign key to design | Append-only normalized input including graph, layout, traffic classes/profile, failures, simulation settings, engine/schema versions, clock, seed and complete pricing snapshot. |
| simulation_runs | Primary key (owner_id, id), indexed composite foreign key to an exact version | Append-only successful computation with summary, modeled request failures, bounded samples, bottlenecks, events and cost. A cancelled or crashed attempt creates no row. |
| starter_templates | Stable slug, schema version and public graph | Migration-managed. Anonymous and signed-in readers may copy either storefront. Copies are independent. |

Apply the migration once in filename order after Supabase Auth and API roles exist. Run the SQL as the migration owner. For a future incompatible document change, introduce a new schema version and decoder before writing that version. Preserve old snapshots and engine/catalog identifiers. Test on a disposable database before rollout. Removing tables after use requires a separate approved data migration.

## Save, replay and compare

Create the design and its first revision in one transaction. Use client-generated UUIDs for retryable creates. Map the camel-case scalar input fields to the named SQL columns and preserve the typed JSON subdocuments. A rename updates only the design name. Editing graph, settings or prices appends a revision. Use expected revision + 1 and treat a conflicting primary key as a concurrent edit. Reload before retrying. The [executable example](../supabase/tests/design-history.mjs) creates two revisions and verifies a saved run still loads the original input.

```sql
-- Bind $1 to the saved run UUID in an authenticated session.
select v.*, r.result
from public.simulation_runs as r
join public.architecture_versions as v using (owner_id, architecture_id, revision)
where r.owner_id = auth.uid() and r.id = $1;
```

Compare two owner-visible run IDs by loading both records. Verify engine, scenario, step, seed and rate assumptions before attributing a difference to graph edits. Save a result once, at worker completion for the active run ID. On duplicate run ID, load the existing row and acknowledge only an identical revision and payload. Report a conflict for different data. A PostgreSQL uniqueness conflict aborts the current transaction unless isolated by a savepoint or handled with an explicit conflict clause.

## Security and validation boundary

Composite foreign keys carry the owner into every private relationship. RLS filters reads and mutations by authenticated subject, including insert checks. Only the design name has an UPDATE grant. Account-owned history has no client UPDATE or DELETE grant. Public templates have a SELECT-only policy. Database-generated timestamps have no client INSERT grant. The migration creates no privileged functions. Keep service-role credentials server-side. RLS assumes Supabase authenticates JWTs and sets the request identity.

The database checks input envelopes, numeric bounds, terminal output structure, external request accounting, p95 availability, a 600-sample ceiling and an 8 MiB result limit. The adapter must parse incoming JSON as unknown, validate all fields against the [model specification](simulation-models.md), enforce graph, unit and dynamic limits, and reject unsupported versions before save or replay. A user can author their own results. Treat them as user data. Hosted authentication, API schema exposure, runtime decoders and the actual save/load adapter remain integration work.

## Simulated transactions

The approved MVP has no payment or ledger engine. For a future simulated transaction scenario, scope an idempotency key to (run ID, simulated account ID, operation key). Persist or deterministically derive one canonical payload and terminal outcome for that key during replay. Identical duplicates reuse the first outcome with no additional posting. Different payloads under the same key produce an explicit conflict. Count duplicate call attempts separately from unique committed transactions.

A simulated posting group has a transaction ID, simulated timestamp and signed integer minor-unit entries grouped by currency. Commit all entries atomically only when each currency sums to zero, each referenced simulated account exists, funds satisfy the scenario's overdraft policy and the idempotency key is unused. Reject without partial postings. For each account, closing balance equals opening balance plus committed entries. Replay equal-time groups in stable transaction-ID order. These invariants describe simulated ledger activity. The cost estimator uses a separate USD meter and never initiates a financial transfer.
