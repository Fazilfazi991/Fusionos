create type public.agent_task_status as enum (
  'queued', 'running', 'completed', 'failed', 'cancelled'
);
create type public.agent_run_status as enum (
  'queued', 'running', 'completed', 'failed', 'cancelled', 'budget_exceeded', 'timed_out'
);
create type public.agent_message_role as enum ('user', 'assistant', 'tool');
create type public.agent_message_modality as enum ('text', 'voice');
create type public.agent_conversation_status as enum ('active', 'closed');

insert into public.permissions (key, description)
values ('agents.execute', 'Issue governed commands and operate bounded agent tasks.')
on conflict (key) do update set description = excluded.description;

insert into public.role_permissions (organization_id, role_id, permission_key)
select role.organization_id, role.id, 'agents.execute'
from public.roles as role
where role.key in ('owner', 'admin', 'operator')
on conflict do nothing;

create or replace function public.can_execute_agents(p_organization_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.has_permission(p_organization_id, 'agents.execute');
$$;

revoke all on function public.can_execute_agents(uuid) from public, anon, authenticated;
grant execute on function public.can_execute_agents(uuid) to authenticated;

create table public.agent_conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  venture_id uuid,
  created_by_user_id uuid not null references auth.users(id) on delete restrict,
  title text not null,
  status public.agent_conversation_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  unique (organization_id, id),
  foreign key (organization_id, venture_id)
    references public.ventures(organization_id, id) on delete restrict,
  constraint agent_conversations_title_present check (length(btrim(title)) between 1 and 160),
  constraint agent_conversations_closed_state check ((status = 'closed') = (closed_at is not null))
);

create table public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  conversation_id uuid not null,
  parent_task_id uuid,
  requested_by_user_id uuid not null references auth.users(id) on delete restrict,
  requested_by_agent_id uuid,
  assigned_agent_id uuid not null,
  title text not null,
  instructions text not null,
  status public.agent_task_status not null default 'queued',
  max_attempts integer not null default 1,
  token_budget integer not null default 12000,
  cost_budget_usd numeric(10,4),
  cancellation_requested_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  error_code text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, conversation_id)
    references public.agent_conversations(organization_id, id) on delete cascade,
  foreign key (organization_id, parent_task_id)
    references public.agent_tasks(organization_id, id) on delete restrict,
  foreign key (organization_id, requested_by_agent_id)
    references public.agents(organization_id, id) on delete restrict,
  foreign key (organization_id, assigned_agent_id)
    references public.agents(organization_id, id) on delete restrict,
  constraint agent_tasks_title_present check (length(btrim(title)) between 1 and 200),
  constraint agent_tasks_instructions_present check (length(btrim(instructions)) between 1 and 12000),
  constraint agent_tasks_attempts_range check (max_attempts between 1 and 3),
  constraint agent_tasks_token_budget_range check (token_budget between 256 and 100000),
  constraint agent_tasks_cost_budget_range check (cost_budget_usd is null or cost_budget_usd between 0 and 1000),
  constraint agent_tasks_no_recursion check (parent_task_id is null or requested_by_agent_id is not null),
  constraint agent_tasks_timing check (
    (status = 'queued' and started_at is null and completed_at is null)
    or (status = 'running' and started_at is not null and completed_at is null)
    or (status in ('completed', 'failed', 'cancelled') and completed_at is not null)
  )
);

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  conversation_id uuid not null,
  task_id uuid not null,
  agent_id uuid not null,
  configuration_id uuid,
  configuration_version integer,
  model text not null,
  instructions_snapshot text not null,
  model_settings_snapshot jsonb not null default '{}'::jsonb,
  retrieval_settings_snapshot jsonb not null default '{}'::jsonb,
  status public.agent_run_status not null default 'queued',
  attempt integer not null default 1,
  timeout_ms integer not null default 45000,
  token_budget integer not null,
  input_tokens integer,
  output_tokens integer,
  total_tokens integer,
  estimated_cost_usd numeric(10,4),
  started_at timestamptz,
  completed_at timestamptz,
  error_code text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, conversation_id)
    references public.agent_conversations(organization_id, id) on delete cascade,
  foreign key (organization_id, task_id)
    references public.agent_tasks(organization_id, id) on delete cascade,
  foreign key (organization_id, agent_id)
    references public.agents(organization_id, id) on delete restrict,
  foreign key (organization_id, configuration_id)
    references public.agent_configurations(organization_id, id) on delete restrict,
  constraint agent_runs_attempt_range check (attempt between 1 and 3),
  constraint agent_runs_timeout_range check (timeout_ms between 1000 and 120000),
  constraint agent_runs_token_budget_range check (token_budget between 256 and 100000),
  constraint agent_runs_usage_nonnegative check (
    input_tokens is null or input_tokens >= 0
  ),
  constraint agent_runs_output_usage_nonnegative check (
    output_tokens is null or output_tokens >= 0
  ),
  constraint agent_runs_total_usage_nonnegative check (
    total_tokens is null or total_tokens >= 0
  ),
  constraint agent_runs_timing check (
    (status = 'queued' and started_at is null and completed_at is null)
    or (status = 'running' and started_at is not null and completed_at is null)
    or (status in ('completed', 'failed', 'cancelled', 'budget_exceeded', 'timed_out') and completed_at is not null)
  )
);

create table public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  conversation_id uuid not null,
  run_id uuid,
  agent_id uuid,
  created_by_user_id uuid,
  role public.agent_message_role not null,
  modality public.agent_message_modality not null default 'text',
  content text not null,
  truth_classification public.memory_truth_classification,
  is_grounded boolean not null default false,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, conversation_id)
    references public.agent_conversations(organization_id, id) on delete cascade,
  foreign key (organization_id, run_id)
    references public.agent_runs(organization_id, id) on delete restrict,
  foreign key (organization_id, agent_id)
    references public.agents(organization_id, id) on delete restrict,
  foreign key (created_by_user_id) references auth.users(id) on delete restrict,
  constraint agent_messages_content_present check (length(btrim(content)) between 1 and 50000),
  constraint agent_messages_actor_shape check (
    (role = 'user' and created_by_user_id is not null and agent_id is null)
    or (role in ('assistant', 'tool') and created_by_user_id is null and agent_id is not null)
  )
);

create table public.agent_message_sources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  message_id uuid not null,
  document_id uuid,
  chunk_id uuid,
  memory_id uuid,
  source_uri text,
  title text,
  excerpt text,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, message_id)
    references public.agent_messages(organization_id, id) on delete cascade,
  foreign key (organization_id, document_id)
    references public.knowledge_documents(organization_id, id) on delete restrict,
  foreign key (organization_id, chunk_id)
    references public.knowledge_chunks(organization_id, id) on delete restrict,
  foreign key (organization_id, memory_id)
    references public.shared_memories(organization_id, id) on delete restrict,
  constraint agent_message_sources_pointer_present check (
    document_id is not null or chunk_id is not null or memory_id is not null or source_uri is not null
  )
);

create index agent_conversations_org_time_idx on public.agent_conversations (organization_id, updated_at desc);
create index agent_conversations_user_idx on public.agent_conversations (created_by_user_id, created_at desc);
create index agent_tasks_org_status_idx on public.agent_tasks (organization_id, status, created_at desc);
create index agent_tasks_conversation_idx on public.agent_tasks (organization_id, conversation_id, created_at);
create index agent_tasks_parent_idx on public.agent_tasks (organization_id, parent_task_id) where parent_task_id is not null;
create index agent_tasks_user_idx on public.agent_tasks (requested_by_user_id, created_at desc);
create index agent_tasks_requesting_agent_idx on public.agent_tasks (organization_id, requested_by_agent_id) where requested_by_agent_id is not null;
create index agent_tasks_assigned_agent_idx on public.agent_tasks (organization_id, assigned_agent_id, created_at desc);
create index agent_runs_task_idx on public.agent_runs (organization_id, task_id, created_at);
create index agent_runs_conversation_idx on public.agent_runs (organization_id, conversation_id, created_at);
create index agent_runs_agent_idx on public.agent_runs (organization_id, agent_id, created_at desc);
create index agent_runs_configuration_idx on public.agent_runs (organization_id, configuration_id) where configuration_id is not null;
create index agent_messages_conversation_idx on public.agent_messages (organization_id, conversation_id, created_at);
create index agent_messages_run_idx on public.agent_messages (organization_id, run_id) where run_id is not null;
create index agent_messages_agent_idx on public.agent_messages (organization_id, agent_id) where agent_id is not null;
create index agent_messages_user_idx on public.agent_messages (created_by_user_id, created_at desc) where created_by_user_id is not null;
create index agent_message_sources_message_idx on public.agent_message_sources (organization_id, message_id);
create index agent_message_sources_document_idx on public.agent_message_sources (organization_id, document_id) where document_id is not null;
create index agent_message_sources_chunk_idx on public.agent_message_sources (organization_id, chunk_id) where chunk_id is not null;
create index agent_message_sources_memory_idx on public.agent_message_sources (organization_id, memory_id) where memory_id is not null;

create trigger agent_conversations_set_updated_at before update on public.agent_conversations
  for each row execute function private.set_updated_at();
create trigger agent_tasks_set_updated_at before update on public.agent_tasks
  for each row execute function private.set_updated_at();
create trigger agent_runs_set_updated_at before update on public.agent_runs
  for each row execute function private.set_updated_at();

alter table public.agent_conversations enable row level security;
alter table public.agent_tasks enable row level security;
alter table public.agent_runs enable row level security;
alter table public.agent_messages enable row level security;
alter table public.agent_message_sources enable row level security;

revoke all on public.agent_conversations, public.agent_tasks, public.agent_runs,
  public.agent_messages, public.agent_message_sources from public, anon, authenticated;
grant select, insert, update on public.agent_conversations to authenticated;
grant select, insert, update on public.agent_tasks to authenticated;
grant select, insert, update on public.agent_runs to authenticated;
grant select, insert on public.agent_messages to authenticated;
grant select, insert on public.agent_message_sources to authenticated;

create policy agent_conversations_select on public.agent_conversations
  for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy agent_conversations_insert on public.agent_conversations
  for insert to authenticated with check (
    created_by_user_id = (select auth.uid())
    and (select private.has_permission(organization_id, 'agents.execute'))
  );
create policy agent_conversations_update on public.agent_conversations
  for update to authenticated using ((select private.has_permission(organization_id, 'agents.execute')))
  with check ((select private.has_permission(organization_id, 'agents.execute')));

create policy agent_tasks_select on public.agent_tasks
  for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy agent_tasks_insert on public.agent_tasks
  for insert to authenticated with check (
    requested_by_user_id = (select auth.uid())
    and (select private.has_permission(organization_id, 'agents.execute'))
  );
create policy agent_tasks_update on public.agent_tasks
  for update to authenticated using ((select private.has_permission(organization_id, 'agents.execute')))
  with check ((select private.has_permission(organization_id, 'agents.execute')));

create policy agent_runs_select on public.agent_runs
  for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy agent_runs_insert on public.agent_runs
  for insert to authenticated with check ((select private.has_permission(organization_id, 'agents.execute')));
create policy agent_runs_update on public.agent_runs
  for update to authenticated using ((select private.has_permission(organization_id, 'agents.execute')))
  with check ((select private.has_permission(organization_id, 'agents.execute')));

create policy agent_messages_select on public.agent_messages
  for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy agent_messages_insert on public.agent_messages
  for insert to authenticated with check (
    (select private.has_permission(organization_id, 'agents.execute'))
    and (role <> 'user' or created_by_user_id = (select auth.uid()))
  );

create policy agent_message_sources_select on public.agent_message_sources
  for select to authenticated using ((select private.has_permission(organization_id, 'agents.read')));
create policy agent_message_sources_insert on public.agent_message_sources
  for insert to authenticated with check ((select private.has_permission(organization_id, 'agents.execute')));

create trigger audit_agent_tasks after insert or update on public.agent_tasks
  for each row execute function private.audit_tenant_change('agent_task');
create trigger audit_agent_runs after insert or update on public.agent_runs
  for each row execute function private.audit_tenant_change('agent_run');

revoke execute on function private.set_updated_at() from public, anon, authenticated;
revoke execute on function private.audit_tenant_change() from public, anon, authenticated;

drop policy shared_memories_select on public.shared_memories;
create policy shared_memories_select on public.shared_memories
  for select to authenticated
  using (
    (select private.can_read_sensitivity(organization_id, sensitivity, 'memory'))
    and (
      review_status = 'accepted'
      or created_by_user_id = (select auth.uid())
      or (created_by_actor_type = 'agent' and (select private.has_permission(organization_id, 'agents.execute')))
      or (select private.has_permission(organization_id, 'memory.review'))
      or (select private.has_permission(organization_id, 'memory.manage'))
    )
  );

drop policy shared_memories_insert on public.shared_memories;
create policy shared_memories_insert on public.shared_memories
  for insert to authenticated
  with check (
    (select private.has_permission(organization_id, 'memory.create'))
    and (
      (
        created_by_actor_type = 'human'
        and created_by_user_id = (select auth.uid())
        and (review_status = 'pending_review' or (select private.has_permission(organization_id, 'memory.review')))
      )
      or (
        created_by_actor_type = 'agent'
        and created_by_user_id is null
        and created_by_agent_id is not null
        and review_status = 'pending_review'
        and (select private.has_permission(organization_id, 'agents.execute'))
      )
    )
  );

drop policy memory_sources_insert on public.memory_sources;
create policy memory_sources_insert on public.memory_sources
  for insert to authenticated
  with check (
    (select private.has_permission(organization_id, 'memory.create'))
    and (
      (added_by_actor_type = 'human' and added_by_user_id = (select auth.uid()))
      or (
        added_by_actor_type = 'agent'
        and added_by_user_id is null
        and added_by_agent_id is not null
        and (select private.has_permission(organization_id, 'agents.execute'))
      )
    )
  );
