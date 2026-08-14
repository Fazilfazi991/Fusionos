-- Batch 2: tenant-scoped, allowlisted distributed worker execution.
create type public.worker_status as enum ('online', 'offline', 'busy', 'disabled');
create type public.worker_job_status as enum ('queued', 'claimed', 'running', 'completed', 'failed', 'cancelled');

create table public.workers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  worker_code text not null,
  display_name text not null,
  hostname text,
  operating_system text,
  architecture text,
  cpu text,
  ram_mb integer,
  status public.worker_status not null default 'offline',
  token_hash text not null,
  last_heartbeat_at timestamptz,
  registered_at timestamptz not null default now(),
  disabled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, worker_code),
  constraint workers_code_valid check (worker_code ~ '^[A-Z0-9][A-Z0-9_-]{2,63}$'),
  constraint workers_token_hash_present check (length(token_hash) = 64),
  constraint workers_ram_valid check (ram_mb is null or ram_mb > 0),
  constraint workers_disabled_shape check ((status = 'disabled') = (disabled_at is not null))
);

create table public.worker_capabilities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  worker_id uuid not null,
  capability text not null,
  version text,
  metadata jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  detected_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, worker_id, capability),
  foreign key (organization_id, worker_id) references public.workers(organization_id, id) on delete cascade,
  constraint worker_capabilities_name_valid check (capability ~ '^[a-z][a-z0-9_]{1,63}$'),
  constraint worker_capabilities_metadata_object check (jsonb_typeof(metadata) = 'object')
);

create table public.worker_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  created_by_agent_id uuid,
  assigned_worker_id uuid,
  job_type text not null,
  required_capabilities text[] not null default '{}',
  priority integer not null default 0,
  status public.worker_job_status not null default 'queued',
  payload jsonb not null default '{}'::jsonb,
  result jsonb,
  error jsonb,
  retry_count integer not null default 0,
  max_retries integer not null default 2,
  queued_at timestamptz not null default now(),
  claimed_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  failed_at timestamptz,
  cancelled_at timestamptz,
  lease_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, created_by_agent_id) references public.agents(organization_id, id) on delete restrict,
  foreign key (organization_id, assigned_worker_id) references public.workers(organization_id, id) on delete restrict,
  constraint worker_jobs_type_allowed check (job_type in ('ping', 'system_info', 'echo_test')),
  constraint worker_jobs_payload_object check (jsonb_typeof(payload) = 'object'),
  constraint worker_jobs_result_object check (result is null or jsonb_typeof(result) = 'object'),
  constraint worker_jobs_error_object check (error is null or jsonb_typeof(error) = 'object'),
  constraint worker_jobs_retries_valid check (retry_count >= 0 and max_retries >= 0 and retry_count <= max_retries),
  constraint worker_jobs_echo_payload check (job_type <> 'echo_test' or (payload ? 'text' and jsonb_typeof(payload->'text') = 'string' and length(payload->>'text') <= 1000))
);

create table public.worker_job_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  worker_id uuid,
  job_id uuid not null,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (organization_id, worker_id) references public.workers(organization_id, id) on delete restrict,
  foreign key (organization_id, job_id) references public.worker_jobs(organization_id, id) on delete cascade,
  constraint worker_job_events_type_valid check (event_type in ('job_created', 'worker_selected', 'job_claimed', 'job_started', 'job_completed', 'job_failed', 'job_retry_scheduled', 'job_cancelled')),
  constraint worker_job_events_metadata_object check (jsonb_typeof(metadata) = 'object')
);

create index workers_org_heartbeat_idx on public.workers (organization_id, last_heartbeat_at desc);
create index worker_capabilities_match_idx on public.worker_capabilities (organization_id, worker_id, capability) where enabled;
create index worker_jobs_claim_idx on public.worker_jobs (organization_id, status, priority desc, queued_at) where status = 'queued';
create index worker_jobs_lease_idx on public.worker_jobs (organization_id, lease_expires_at) where status in ('claimed', 'running');
create index worker_job_events_timeline_idx on public.worker_job_events (organization_id, job_id, created_at);
create trigger workers_set_updated_at before update on public.workers for each row execute function private.set_updated_at();
create trigger worker_jobs_set_updated_at before update on public.worker_jobs for each row execute function private.set_updated_at();

create or replace function public.claim_worker_job(p_organization_id uuid, p_worker_id uuid)
returns public.worker_jobs language plpgsql security definer set search_path = public, private as $$
declare v_job public.worker_jobs;
begin
  if not exists (select 1 from public.workers where id = p_worker_id and organization_id = p_organization_id and status <> 'disabled' and last_heartbeat_at > now() - interval '60 seconds') then
    return null;
  end if;
  select * into v_job from public.worker_jobs j
  where j.organization_id = p_organization_id and j.status = 'queued'
    and (j.assigned_worker_id is null or j.assigned_worker_id = p_worker_id)
    and not exists (select 1 from unnest(j.required_capabilities) needed where not exists (select 1 from public.worker_capabilities c where c.organization_id = p_organization_id and c.worker_id = p_worker_id and c.capability = needed and c.enabled))
  order by j.priority desc, j.queued_at for update skip locked limit 1;
  if not found then return null; end if;
  update public.worker_jobs set assigned_worker_id = p_worker_id, status = 'claimed', claimed_at = now(), lease_expires_at = now() + interval '90 seconds' where id = v_job.id returning * into v_job;
  insert into public.worker_job_events (organization_id, worker_id, job_id, event_type) values (p_organization_id, p_worker_id, v_job.id, 'job_claimed');
  return v_job;
end; $$;

create or replace function public.recover_expired_worker_jobs(p_organization_id uuid)
returns integer language plpgsql security definer set search_path = public, private as $$
declare v_count integer;
begin
  with recovered as (
    update public.worker_jobs j set status = case when retry_count + 1 >= max_retries then 'failed'::public.worker_job_status else 'queued'::public.worker_job_status end,
      retry_count = retry_count + 1, assigned_worker_id = null, lease_expires_at = null,
      failed_at = case when retry_count + 1 >= max_retries then now() else null end,
      error = case when retry_count + 1 >= max_retries then jsonb_build_object('code', 'LEASE_EXPIRED') else null end
    where j.organization_id = p_organization_id and j.status in ('claimed', 'running') and j.lease_expires_at < now()
      and exists (select 1 from public.workers w where w.id = j.assigned_worker_id and w.organization_id = j.organization_id and coalesce(w.last_heartbeat_at, '-infinity') < now() - interval '60 seconds')
    returning j.id, j.assigned_worker_id, j.status
  ) insert into public.worker_job_events (organization_id, worker_id, job_id, event_type, metadata)
    select p_organization_id, assigned_worker_id, id, case when status = 'failed' then 'job_failed' else 'job_retry_scheduled' end, jsonb_build_object('reason', 'lease_expired') from recovered;
  get diagnostics v_count = row_count;
  return v_count;
end; $$;

alter table public.workers enable row level security;
alter table public.worker_capabilities enable row level security;
alter table public.worker_jobs enable row level security;
alter table public.worker_job_events enable row level security;
revoke all on public.workers, public.worker_capabilities, public.worker_jobs, public.worker_job_events from public, anon, authenticated;
grant select, insert, update on public.workers, public.worker_capabilities, public.worker_jobs to authenticated;
grant select, insert on public.worker_job_events to authenticated;
grant execute on function public.claim_worker_job(uuid, uuid), public.recover_expired_worker_jobs(uuid) to service_role;
create policy workers_select on public.workers for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy workers_manage on public.workers for all to authenticated using ((select private.has_permission(organization_id, 'agents.execute'))) with check ((select private.has_permission(organization_id, 'agents.execute')));
create policy worker_capabilities_select on public.worker_capabilities for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy worker_capabilities_manage on public.worker_capabilities for all to authenticated using ((select private.has_permission(organization_id, 'agents.execute'))) with check ((select private.has_permission(organization_id, 'agents.execute')));
create policy worker_jobs_select on public.worker_jobs for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy worker_jobs_manage on public.worker_jobs for all to authenticated using ((select private.has_permission(organization_id, 'agents.execute'))) with check ((select private.has_permission(organization_id, 'agents.execute')));
create policy worker_job_events_select on public.worker_job_events for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy worker_job_events_insert on public.worker_job_events for insert to authenticated with check ((select private.has_permission(organization_id, 'agents.execute')));
revoke execute on function public.claim_worker_job(uuid, uuid), public.recover_expired_worker_jobs(uuid) from public, anon, authenticated;
