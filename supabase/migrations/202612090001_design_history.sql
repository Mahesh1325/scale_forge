begin;
create table public.starter_templates (
  slug text primary key,
  schema_version integer not null default 1 check (schema_version = 1),
  graph jsonb not null check (jsonb_typeof(graph) = 'object')
);

create table public.architectures (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  created_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create table public.architecture_versions (
  owner_id uuid not null default auth.uid(),
  architecture_id uuid not null,
  revision integer not null check (revision > 0),
  created_at timestamptz not null default now(),
  schema_version integer not null check (schema_version = 1),
  engine_version text not null check (length(trim(engine_version)) > 0),
  step_ms integer not null check (step_ms between 10 and 1000),
  duration_ms integer not null check (duration_ms between 1 and 600000 and duration_ms <= step_ms * 12000),
  seed bigint not null check (seed between 0 and 4294967295),
  graph jsonb not null check ((jsonb_typeof(graph->'nodes') = 'array' and
    jsonb_typeof(graph->'edges') = 'array' and jsonb_typeof(graph->'ingressNodeId') = 'string' and
    jsonb_array_length(graph->'nodes') between 1 and 64 and jsonb_array_length(graph->'edges') <= 128) is true),
  layout jsonb not null default '{}' check (jsonb_typeof(layout) = 'object'),
  traffic jsonb not null check ((jsonb_typeof(traffic->'classes') = 'array' and jsonb_typeof(traffic->'profile') = 'object') is true),
  failures jsonb not null check (jsonb_typeof(failures) = 'array'),
  settings jsonb not null check ((jsonb_typeof(settings->'healthThresholds') = 'object' and
    jsonb_typeof(settings->'measurementWindows') = 'array' and jsonb_typeof(settings->'maxSamples') = 'number' and
    (settings->>'maxSamples')::integer between 1 and 600) is true),
  pricing jsonb not null check ((jsonb_typeof(pricing->'catalogVersion') = 'string' and jsonb_typeof(pricing->'rates') = 'array' and jsonb_typeof(pricing->'meters') = 'array') is true),
  primary key (owner_id, architecture_id, revision),
  foreign key (owner_id, architecture_id) references public.architectures on delete cascade
);

-- A row represents one successfully finished computation (including modeled failures).
create table public.simulation_runs (
  owner_id uuid not null default auth.uid(),
  id uuid not null default gen_random_uuid(),
  architecture_id uuid not null,
  revision integer not null,
  saved_at timestamptz not null default now(),
  result jsonb not null check (octet_length(result::text) <= 8388608 and (
    jsonb_typeof(result->'summary') = 'object' and jsonb_typeof(result->'nodeSummaries') = 'array' and
    jsonb_typeof(result->'cost') = 'object' and jsonb_typeof(result->'bottlenecks') = 'array' and
    jsonb_typeof(result->'events') = 'array' and jsonb_array_length(result->'events') <= 10000 and
    jsonb_typeof(result->'samples') = 'array' and jsonb_array_length(result->'samples') <= 600) is true),
  primary key (owner_id, id),
  check ((jsonb_typeof(result#>'{summary,offered}') = 'number' and
    jsonb_typeof(result#>'{summary,succeeded}') = 'number' and
    jsonb_typeof(result#>'{summary,failed}') = 'number' and
    jsonb_typeof(result#>'{summary,pendingAtEnd}') = 'number' and
    least((result#>>'{summary,succeeded}')::numeric, (result#>>'{summary,failed}')::numeric,
      (result#>>'{summary,pendingAtEnd}')::numeric, (result#>>'{summary,offered}')::numeric) >= 0 and
    abs((result#>>'{summary,offered}')::numeric - (result#>>'{summary,succeeded}')::numeric -
      (result#>>'{summary,failed}')::numeric - (result#>>'{summary,pendingAtEnd}')::numeric)
      <= 1e-12 * greatest(1, (result#>>'{summary,offered}')::numeric) and
    case result#>>'{summary,latency,status}'
      when 'modeled' then jsonb_typeof(result#>'{summary,latency,p95Ms}') = 'number' and
        (result#>>'{summary,latency,p95Ms}')::numeric >= 0 and (result#>>'{summary,succeeded}')::numeric > 0
      when 'noSuccesses' then result#>'{summary,latency,p95Ms}' = 'null'::jsonb and (result#>>'{summary,succeeded}')::numeric = 0
      when 'unavailable' then result#>'{summary,latency,p95Ms}' = 'null'::jsonb
      else false end) is true),
  foreign key (owner_id, architecture_id, revision) references public.architecture_versions on delete cascade
);
create index simulation_runs_version on public.simulation_runs(owner_id, architecture_id, revision);

insert into public.starter_templates(slug,graph) values
  ('single-api', '{"ingressNodeId":"lb","nodes":[{"id":"lb","kind":"loadBalancer","routing":"equal","service":{"capacityOpsPerSecond":1200,"queueLimitOps":0,"serviceDelayMs":2,"outageQueuePolicy":"drop"}},{"id":"a","kind":"api","responseTerminal":false,"service":{"capacityOpsPerSecond":600,"queueLimitOps":300,"serviceDelayMs":20,"outageQueuePolicy":"drop"}},{"id":"db","kind":"database","responseTerminal":true,"service":{"capacityOpsPerSecond":1200,"queueLimitOps":0,"serviceDelayMs":10,"outageQueuePolicy":"drop"}}],"edges":[{"id":"lb-a","sourceId":"lb","targetId":"a","role":"balance","networkDelayMs":0},{"id":"a-db","sourceId":"a","targetId":"db","role":"next","networkDelayMs":0}]}'),
  ('replicated-api', '{"ingressNodeId":"lb","nodes":[{"id":"lb","kind":"loadBalancer","routing":"equal","service":{"capacityOpsPerSecond":1200,"queueLimitOps":0,"serviceDelayMs":2,"outageQueuePolicy":"drop"}},{"id":"a","kind":"api","responseTerminal":false,"service":{"capacityOpsPerSecond":600,"queueLimitOps":300,"serviceDelayMs":20,"outageQueuePolicy":"drop"}},{"id":"b","kind":"api","responseTerminal":false,"service":{"capacityOpsPerSecond":600,"queueLimitOps":300,"serviceDelayMs":20,"outageQueuePolicy":"drop"}},{"id":"db","kind":"database","responseTerminal":true,"service":{"capacityOpsPerSecond":1200,"queueLimitOps":0,"serviceDelayMs":10,"outageQueuePolicy":"drop"}}],"edges":[{"id":"lb-a","sourceId":"lb","targetId":"a","role":"balance","networkDelayMs":0},{"id":"a-db","sourceId":"a","targetId":"db","role":"next","networkDelayMs":0},{"id":"lb-b","sourceId":"lb","targetId":"b","role":"balance","networkDelayMs":0},{"id":"b-db","sourceId":"b","targetId":"db","role":"next","networkDelayMs":0}]}');

alter table public.starter_templates enable row level security;
revoke all on public.starter_templates from public, anon, authenticated;
alter table public.architectures enable row level security;
revoke all on public.architectures from public, anon, authenticated;
alter table public.architecture_versions enable row level security;
revoke all on public.architecture_versions from public, anon, authenticated;
alter table public.simulation_runs enable row level security;
revoke all on public.simulation_runs from public, anon, authenticated;
grant select on public.starter_templates to anon, authenticated;
create policy read_templates on public.starter_templates for select to anon, authenticated using (true);

grant select, insert (owner_id,id,name) on public.architectures to authenticated;
create policy read_own on public.architectures for select to authenticated using (owner_id = (select auth.uid()));
create policy insert_own on public.architectures for insert to authenticated with check (owner_id = (select auth.uid()));

grant select, insert (owner_id,architecture_id,revision,schema_version,engine_version,step_ms,duration_ms,seed,graph,layout,traffic,failures,settings,pricing) on public.architecture_versions to authenticated;
create policy read_own on public.architecture_versions for select to authenticated using (owner_id = (select auth.uid()));
create policy insert_own on public.architecture_versions for insert to authenticated with check (owner_id = (select auth.uid()));

grant select, insert (owner_id,id,architecture_id,revision,result) on public.simulation_runs to authenticated;
create policy read_own on public.simulation_runs for select to authenticated using (owner_id = (select auth.uid()));
create policy insert_own on public.simulation_runs for insert to authenticated with check (owner_id = (select auth.uid()));
grant update (name), delete on public.architectures to authenticated;
create policy rename_own on public.architectures for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy delete_own on public.architectures for delete to authenticated using (owner_id = (select auth.uid()));
commit;
