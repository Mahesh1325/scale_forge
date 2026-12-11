begin;
-- Both inserts use the caller's existing grants and RLS policies.
create function public.create_design(design_id uuid, design_name text, first_version jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.architectures(id,name) values(design_id,design_name);
  insert into public.architecture_versions(architecture_id,revision,schema_version,engine_version,
    step_ms,duration_ms,seed,graph,traffic,failures,settings,pricing)
  select design_id,1,v.schema_version,v.engine_version,v.step_ms,v.duration_ms,v.seed,
    v.graph,v.traffic,v.failures,v.settings,v.pricing
  from jsonb_populate_record(null::public.architecture_versions,first_version) as v;
end;
$$;
revoke all on function public.create_design(uuid,text,jsonb) from public,anon;
grant execute on function public.create_design(uuid,text,jsonb) to authenticated;
commit;
