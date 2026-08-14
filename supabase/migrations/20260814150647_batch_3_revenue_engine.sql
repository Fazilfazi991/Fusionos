create type public.agent_task_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.commercial_research_type as enum (
  'industry', 'icp', 'competitor', 'company', 'pricing', 'pain_point',
  'buying_trigger', 'automation_opportunity'
);
create type public.content_output_type as enum (
  'brief', 'reel_concept', 'hook', 'script', 'campaign_concept',
  'landing_page_concept', 'offer_angle', 'positioning', 'content_calendar', 'lead_magnet'
);
create type public.content_output_status as enum ('draft', 'review', 'approved', 'rejected', 'archived');
create type public.lead_status as enum (
  'new', 'researching', 'qualified', 'contact_ready', 'contacted', 'engaged',
  'meeting', 'proposal', 'negotiation', 'won', 'lost'
);
create type public.opportunity_stage as enum ('qualified', 'meeting', 'proposal', 'negotiation', 'won', 'lost');
create type public.task_handoff_type as enum ('research_to_cmo', 'research_to_sales', 'cmo_to_sales', 'ceo_to_specialist');

insert into public.permissions (key, description)
values
  ('commercial.read', 'Read tenant commercial research, content, leads, opportunities, and objections.'),
  ('commercial.manage', 'Create and update internal tenant commercial records and drafts.')
on conflict (key) do update set description = excluded.description;

insert into public.role_permissions (organization_id, role_id, permission_key)
select role.organization_id, role.id, permission.key
from public.roles as role
cross join public.permissions as permission
where permission.key = 'commercial.read'
   or (permission.key = 'commercial.manage' and role.key in ('owner', 'admin', 'operator'))
on conflict do nothing;

alter table public.agent_tasks
  add column priority public.agent_task_priority not null default 'normal',
  add column result_summary text,
  add column result jsonb,
  add column retry_of_task_id uuid,
  add constraint agent_tasks_result_shape check (
    (status = 'completed' and result is not null and result_summary is not null)
    or (status <> 'completed')
  ),
  add constraint agent_tasks_retry_not_self check (retry_of_task_id is null or retry_of_task_id <> id),
  add foreign key (organization_id, retry_of_task_id)
    references public.agent_tasks(organization_id, id) on delete restrict;

alter table public.agent_runs
  add constraint agent_runs_org_task_id_unique unique (organization_id, task_id, id);

create index agent_tasks_org_priority_status_idx
  on public.agent_tasks (organization_id, priority, status, created_at desc);
create index agent_tasks_retry_idx
  on public.agent_tasks (organization_id, retry_of_task_id)
  where retry_of_task_id is not null;

create table public.commercial_research_outputs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  task_id uuid not null,
  run_id uuid not null,
  agent_id uuid not null,
  research_type public.commercial_research_type not null,
  subject text not null,
  geography text,
  summary text not null,
  structured_result jsonb not null,
  source_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, run_id),
  foreign key (organization_id, task_id, run_id)
    references public.agent_runs(organization_id, task_id, id) on delete restrict,
  foreign key (organization_id, agent_id)
    references public.agents(organization_id, id) on delete restrict,
  constraint commercial_research_subject_present check (length(btrim(subject)) between 1 and 240),
  constraint commercial_research_summary_present check (length(btrim(summary)) between 1 and 20000),
  constraint commercial_research_source_count_nonnegative check (source_count >= 0),
  constraint commercial_research_result_object check (jsonb_typeof(structured_result) = 'object')
);

create table public.agent_task_handoffs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  conversation_id uuid not null,
  source_task_id uuid not null,
  source_run_id uuid not null,
  target_task_id uuid not null,
  created_by_agent_id uuid not null,
  handoff_type public.task_handoff_type not null,
  objective text not null,
  context_snapshot jsonb not null,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, target_task_id),
  foreign key (organization_id, conversation_id)
    references public.agent_conversations(organization_id, id) on delete cascade,
  foreign key (organization_id, source_task_id, source_run_id)
    references public.agent_runs(organization_id, task_id, id) on delete restrict,
  foreign key (organization_id, target_task_id)
    references public.agent_tasks(organization_id, id) on delete restrict,
  foreign key (organization_id, created_by_agent_id)
    references public.agents(organization_id, id) on delete restrict,
  constraint agent_task_handoffs_distinct_tasks check (source_task_id <> target_task_id),
  constraint agent_task_handoffs_object_context check (jsonb_typeof(context_snapshot) = 'object'),
  constraint agent_task_handoffs_objective_present check (length(btrim(objective)) between 1 and 4000)
);

create table public.content_outputs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  task_id uuid not null,
  run_id uuid not null,
  created_by_agent_id uuid not null,
  source_research_task_id uuid,
  source_research_run_id uuid,
  output_type public.content_output_type not null,
  status public.content_output_status not null default 'draft',
  title text not null,
  body jsonb not null,
  reviewed_by_user_id uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (organization_id, id),
  foreign key (organization_id, task_id, run_id)
    references public.agent_runs(organization_id, task_id, id) on delete restrict,
  foreign key (organization_id, created_by_agent_id)
    references public.agents(organization_id, id) on delete restrict,
  foreign key (organization_id, source_research_task_id, source_research_run_id)
    references public.agent_runs(organization_id, task_id, id) on delete restrict,
  constraint content_outputs_source_pair check ((source_research_task_id is null) = (source_research_run_id is null)),
  constraint content_outputs_title_present check (length(btrim(title)) between 1 and 240),
  constraint content_outputs_body_object check (jsonb_typeof(body) = 'object'),
  constraint content_outputs_review_shape check (
    (status in ('review', 'draft') and reviewed_by_user_id is null and reviewed_at is null)
    or (status in ('approved', 'rejected') and reviewed_by_user_id is not null and reviewed_at is not null)
    or status = 'archived'
  ),
  constraint content_outputs_archive_state check ((status = 'archived') = (archived_at is not null))
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  company text not null,
  industry text,
  country text,
  emirate text,
  contact_name text,
  contact_role text,
  contact_email text,
  contact_phone text,
  source text,
  status public.lead_status not null default 'new',
  score numeric(5,2),
  estimated_value numeric(14,2),
  owner_user_id uuid references auth.users(id) on delete set null,
  last_activity_at timestamptz,
  next_action text,
  notes text,
  created_by_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  constraint leads_company_present check (length(btrim(company)) between 1 and 240),
  constraint leads_score_range check (score is null or score between 0 and 100),
  constraint leads_value_nonnegative check (estimated_value is null or estimated_value >= 0)
);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null,
  estimated_value numeric(14,2),
  probability numeric(5,2),
  stage public.opportunity_stage not null default 'qualified',
  expected_close_date date,
  pain_points text[] not null default '{}',
  recommended_offer text,
  decision_maker text,
  next_action text,
  created_by_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, lead_id)
    references public.leads(organization_id, id) on delete cascade,
  constraint opportunities_value_nonnegative check (estimated_value is null or estimated_value >= 0),
  constraint opportunities_probability_range check (probability is null or probability between 0 and 100)
);

create table public.sales_objections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null,
  opportunity_id uuid,
  objection text not null,
  frequency integer not null default 1,
  stage public.lead_status,
  response_used text,
  outcome text,
  recorded_by_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, lead_id)
    references public.leads(organization_id, id) on delete cascade,
  foreign key (organization_id, opportunity_id)
    references public.opportunities(organization_id, id) on delete cascade,
  constraint sales_objections_present check (length(btrim(objection)) between 1 and 2000),
  constraint sales_objections_frequency_positive check (frequency > 0)
);

create table public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null,
  activity_type text not null,
  summary text not null,
  source_attribution text,
  actor_type public.actor_type not null,
  actor_user_id uuid references auth.users(id) on delete restrict,
  actor_agent_id uuid,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, lead_id)
    references public.leads(organization_id, id) on delete cascade,
  foreign key (organization_id, actor_agent_id)
    references public.agents(organization_id, id) on delete restrict,
  constraint lead_activities_actor_shape check (
    (actor_type = 'human' and actor_user_id is not null and actor_agent_id is null)
    or (actor_type = 'agent' and actor_user_id is null and actor_agent_id is not null)
    or (actor_type = 'system' and actor_user_id is null and actor_agent_id is null)
  ),
  constraint lead_activities_type_present check (activity_type ~ '^[a-z][a-z0-9_]*$'),
  constraint lead_activities_summary_present check (length(btrim(summary)) between 1 and 4000)
);

create table public.commercial_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  event_type text not null,
  task_id uuid,
  lead_id uuid,
  opportunity_id uuid,
  content_output_id uuid,
  source_attribution text,
  properties jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  foreign key (organization_id, task_id)
    references public.agent_tasks(organization_id, id) on delete restrict,
  foreign key (organization_id, lead_id)
    references public.leads(organization_id, id) on delete restrict,
  foreign key (organization_id, opportunity_id)
    references public.opportunities(organization_id, id) on delete restrict,
  foreign key (organization_id, content_output_id)
    references public.content_outputs(organization_id, id) on delete restrict,
  constraint commercial_events_type_present check (event_type ~ '^[a-z][a-z0-9_]*$'),
  constraint commercial_events_properties_object check (jsonb_typeof(properties) = 'object')
);

create index commercial_research_task_idx on public.commercial_research_outputs (organization_id, task_id);
create index commercial_research_task_run_idx on public.commercial_research_outputs (organization_id, task_id, run_id);
create index commercial_research_agent_idx on public.commercial_research_outputs (organization_id, agent_id, created_at desc);
create index commercial_research_type_idx on public.commercial_research_outputs (organization_id, research_type, created_at desc);
create index task_handoffs_conversation_idx on public.agent_task_handoffs (organization_id, conversation_id, created_at);
create index task_handoffs_source_idx on public.agent_task_handoffs (organization_id, source_task_id, source_run_id);
create index task_handoffs_agent_idx on public.agent_task_handoffs (organization_id, created_by_agent_id, created_at desc);
create index content_outputs_task_idx on public.content_outputs (organization_id, task_id, run_id);
create index content_outputs_agent_idx on public.content_outputs (organization_id, created_by_agent_id, created_at desc);
create index content_outputs_status_idx on public.content_outputs (organization_id, status, created_at desc);
create index content_outputs_research_idx on public.content_outputs (organization_id, source_research_task_id, source_research_run_id) where source_research_task_id is not null;
create index content_outputs_reviewer_idx on public.content_outputs (reviewed_by_user_id) where reviewed_by_user_id is not null;
create index leads_org_status_idx on public.leads (organization_id, status, updated_at desc);
create index leads_org_industry_idx on public.leads (organization_id, industry, score desc) where industry is not null;
create index leads_owner_idx on public.leads (owner_user_id, updated_at desc) where owner_user_id is not null;
create index leads_creator_idx on public.leads (created_by_user_id, created_at desc);
create index opportunities_lead_idx on public.opportunities (organization_id, lead_id, updated_at desc);
create index opportunities_stage_idx on public.opportunities (organization_id, stage, expected_close_date);
create index opportunities_creator_idx on public.opportunities (created_by_user_id, created_at desc);
create index sales_objections_lead_idx on public.sales_objections (organization_id, lead_id, created_at desc);
create index sales_objections_opportunity_idx on public.sales_objections (organization_id, opportunity_id) where opportunity_id is not null;
create index sales_objections_aggregate_idx on public.sales_objections (organization_id, objection, stage);
create index sales_objections_recorder_idx on public.sales_objections (recorded_by_user_id, created_at desc);
create index lead_activities_lead_idx on public.lead_activities (organization_id, lead_id, occurred_at desc);
create index lead_activities_user_idx on public.lead_activities (actor_user_id, occurred_at desc) where actor_user_id is not null;
create index lead_activities_agent_idx on public.lead_activities (organization_id, actor_agent_id, occurred_at desc) where actor_agent_id is not null;
create index commercial_events_org_time_idx on public.commercial_events (organization_id, occurred_at desc);
create index commercial_events_task_idx on public.commercial_events (organization_id, task_id) where task_id is not null;
create index commercial_events_lead_idx on public.commercial_events (organization_id, lead_id) where lead_id is not null;
create index commercial_events_opportunity_idx on public.commercial_events (organization_id, opportunity_id) where opportunity_id is not null;
create index commercial_events_content_idx on public.commercial_events (organization_id, content_output_id) where content_output_id is not null;
create index agent_conversations_org_venture_idx on public.agent_conversations (organization_id, venture_id) where venture_id is not null;

create trigger content_outputs_set_updated_at before update on public.content_outputs
  for each row execute function private.set_updated_at();
create trigger leads_set_updated_at before update on public.leads
  for each row execute function private.set_updated_at();
create trigger opportunities_set_updated_at before update on public.opportunities
  for each row execute function private.set_updated_at();
create trigger sales_objections_set_updated_at before update on public.sales_objections
  for each row execute function private.set_updated_at();

alter table public.commercial_research_outputs enable row level security;
alter table public.agent_task_handoffs enable row level security;
alter table public.content_outputs enable row level security;
alter table public.leads enable row level security;
alter table public.opportunities enable row level security;
alter table public.sales_objections enable row level security;
alter table public.lead_activities enable row level security;
alter table public.commercial_events enable row level security;

revoke all on public.commercial_research_outputs, public.agent_task_handoffs,
  public.content_outputs, public.leads, public.opportunities, public.sales_objections,
  public.lead_activities, public.commercial_events from public, anon, authenticated;
grant select, insert on public.commercial_research_outputs to authenticated;
grant select, insert on public.agent_task_handoffs to authenticated;
grant select, insert, update on public.content_outputs to authenticated;
grant select, insert, update on public.leads to authenticated;
grant select, insert, update on public.opportunities to authenticated;
grant select, insert, update on public.sales_objections to authenticated;
grant select, insert on public.lead_activities to authenticated;
grant select, insert on public.commercial_events to authenticated;

create policy commercial_research_select on public.commercial_research_outputs
  for select to authenticated using ((select private.has_permission(organization_id, 'commercial.read')));
create policy commercial_research_insert on public.commercial_research_outputs
  for insert to authenticated with check ((select private.has_permission(organization_id, 'commercial.manage')));

create policy agent_task_handoffs_select on public.agent_task_handoffs
  for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy agent_task_handoffs_insert on public.agent_task_handoffs
  for insert to authenticated with check ((select private.has_permission(organization_id, 'agents.execute')));

create policy content_outputs_select on public.content_outputs
  for select to authenticated using ((select private.has_permission(organization_id, 'commercial.read')));
create policy content_outputs_insert on public.content_outputs
  for insert to authenticated with check ((select private.has_permission(organization_id, 'commercial.manage')));
create policy content_outputs_update on public.content_outputs
  for update to authenticated using ((select private.has_permission(organization_id, 'commercial.manage')))
  with check ((select private.has_permission(organization_id, 'commercial.manage')));

create policy leads_select on public.leads
  for select to authenticated using ((select private.has_permission(organization_id, 'commercial.read')));
create policy leads_insert on public.leads
  for insert to authenticated with check (
    created_by_user_id = (select auth.uid())
    and (select private.has_permission(organization_id, 'commercial.manage'))
  );
create policy leads_update on public.leads
  for update to authenticated using ((select private.has_permission(organization_id, 'commercial.manage')))
  with check ((select private.has_permission(organization_id, 'commercial.manage')));

create policy opportunities_select on public.opportunities
  for select to authenticated using ((select private.has_permission(organization_id, 'commercial.read')));
create policy opportunities_insert on public.opportunities
  for insert to authenticated with check (
    created_by_user_id = (select auth.uid())
    and (select private.has_permission(organization_id, 'commercial.manage'))
  );
create policy opportunities_update on public.opportunities
  for update to authenticated using ((select private.has_permission(organization_id, 'commercial.manage')))
  with check ((select private.has_permission(organization_id, 'commercial.manage')));

create policy sales_objections_select on public.sales_objections
  for select to authenticated using ((select private.has_permission(organization_id, 'commercial.read')));
create policy sales_objections_insert on public.sales_objections
  for insert to authenticated with check (
    recorded_by_user_id = (select auth.uid())
    and (select private.has_permission(organization_id, 'commercial.manage'))
  );
create policy sales_objections_update on public.sales_objections
  for update to authenticated using ((select private.has_permission(organization_id, 'commercial.manage')))
  with check ((select private.has_permission(organization_id, 'commercial.manage')));

create policy lead_activities_select on public.lead_activities
  for select to authenticated using ((select private.has_permission(organization_id, 'commercial.read')));
create policy lead_activities_insert on public.lead_activities
  for insert to authenticated with check (
    (select private.has_permission(organization_id, 'commercial.manage'))
    and (
      (actor_type = 'human' and actor_user_id = (select auth.uid()))
      or actor_type in ('agent', 'system')
    )
  );

create policy commercial_events_select on public.commercial_events
  for select to authenticated using ((select private.has_permission(organization_id, 'commercial.read')));
create policy commercial_events_insert on public.commercial_events
  for insert to authenticated with check ((select private.has_permission(organization_id, 'commercial.manage')));

create trigger audit_content_outputs after insert or update on public.content_outputs
  for each row execute function private.audit_tenant_change('content_output');
create trigger audit_leads after insert or update on public.leads
  for each row execute function private.audit_tenant_change('lead');
create trigger audit_opportunities after insert or update on public.opportunities
  for each row execute function private.audit_tenant_change('opportunity');
create trigger audit_sales_objections after insert or update on public.sales_objections
  for each row execute function private.audit_tenant_change('sales_objection');

revoke execute on function private.set_updated_at() from public, anon, authenticated;
revoke execute on function private.audit_tenant_change() from public, anon, authenticated;
