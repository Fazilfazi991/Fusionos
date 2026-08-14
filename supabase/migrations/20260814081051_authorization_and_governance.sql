create or replace function private.is_active_member(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members as member
    where member.organization_id = p_organization_id
      and member.user_id = (select auth.uid())
      and member.status = 'active'
  );
$$;

create or replace function private.has_permission(
  p_organization_id uuid,
  p_permission_key text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members as member
    join public.member_roles as member_role
      on member_role.organization_id = member.organization_id
     and member_role.member_id = member.id
     and (member_role.expires_at is null or member_role.expires_at > now())
    join public.role_permissions as role_permission
      on role_permission.organization_id = member_role.organization_id
     and role_permission.role_id = member_role.role_id
    where member.organization_id = p_organization_id
      and member.user_id = (select auth.uid())
      and member.status = 'active'
      and role_permission.permission_key = p_permission_key
  );
$$;

create or replace function private.can_read_sensitivity(
  p_organization_id uuid,
  p_sensitivity public.data_sensitivity,
  p_domain text
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  base_permission text;
begin
  if p_domain not in ('knowledge', 'memory') then
    return false;
  end if;

  base_permission := p_domain || '.read';

  if not private.has_permission(p_organization_id, base_permission) then
    return false;
  end if;

  return case p_sensitivity
    when 'public' then true
    when 'internal' then true
    when 'confidential' then private.has_permission(
      p_organization_id,
      p_domain || '.read_confidential'
    )
    when 'restricted' then private.has_permission(
      p_organization_id,
      p_domain || '.read_restricted'
    )
    else false
  end;
end;
$$;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_active_member(uuid) to authenticated;
grant execute on function private.has_permission(uuid, text) to authenticated;
grant execute on function private.can_read_sensitivity(uuid, public.data_sensitivity, text) to authenticated;

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.permissions enable row level security;
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.member_roles enable row level security;
alter table public.ventures enable row level security;
alter table public.agents enable row level security;
alter table public.agent_configurations enable row level security;
alter table public.knowledge_documents enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.shared_memories enable row level security;
alter table public.memory_sources enable row level security;
alter table public.audit_logs enable row level security;

revoke all on all tables in schema public from anon, authenticated;

grant select, update on public.organizations to authenticated;
grant select, insert, update, delete on public.organization_members to authenticated;
grant select on public.permissions to authenticated;
grant select, insert, update, delete on public.roles to authenticated;
grant select, insert, update, delete on public.role_permissions to authenticated;
grant select, insert, update, delete on public.member_roles to authenticated;
grant select, insert, update, delete on public.ventures to authenticated;
grant select, insert, update, delete on public.agents to authenticated;
grant select, insert, update, delete on public.agent_configurations to authenticated;
grant select, insert, update on public.knowledge_documents to authenticated;
grant select, insert, update on public.knowledge_chunks to authenticated;
grant select, insert, update on public.shared_memories to authenticated;
grant select, insert, update, delete on public.memory_sources to authenticated;
grant select on public.audit_logs to authenticated;

create policy organizations_select on public.organizations
  for select to authenticated
  using ((select private.has_permission(id, 'organization.read')));

create policy organizations_update on public.organizations
  for update to authenticated
  using ((select private.has_permission(id, 'organization.manage')))
  with check ((select private.has_permission(id, 'organization.manage')));

create policy organization_members_select on public.organization_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission(organization_id, 'members.read'))
  );

create policy organization_members_insert on public.organization_members
  for insert to authenticated
  with check ((select private.has_permission(organization_id, 'members.manage')));

create policy organization_members_update on public.organization_members
  for update to authenticated
  using ((select private.has_permission(organization_id, 'members.manage')))
  with check ((select private.has_permission(organization_id, 'members.manage')));

create policy organization_members_delete on public.organization_members
  for delete to authenticated
  using ((select private.has_permission(organization_id, 'members.manage')));

create policy permissions_select on public.permissions
  for select to authenticated
  using (true);

create policy roles_select on public.roles
  for select to authenticated
  using ((select private.has_permission(organization_id, 'organization.read')));

create policy roles_insert on public.roles
  for insert to authenticated
  with check ((select private.has_permission(organization_id, 'organization.manage')));

create policy roles_update on public.roles
  for update to authenticated
  using ((select private.has_permission(organization_id, 'organization.manage')))
  with check ((select private.has_permission(organization_id, 'organization.manage')));

create policy roles_delete on public.roles
  for delete to authenticated
  using ((select private.has_permission(organization_id, 'organization.manage')));

create policy role_permissions_select on public.role_permissions
  for select to authenticated
  using ((select private.has_permission(organization_id, 'organization.read')));

create policy role_permissions_insert on public.role_permissions
  for insert to authenticated
  with check ((select private.has_permission(organization_id, 'organization.manage')));

create policy role_permissions_update on public.role_permissions
  for update to authenticated
  using ((select private.has_permission(organization_id, 'organization.manage')))
  with check ((select private.has_permission(organization_id, 'organization.manage')));

create policy role_permissions_delete on public.role_permissions
  for delete to authenticated
  using ((select private.has_permission(organization_id, 'organization.manage')));

create policy member_roles_select on public.member_roles
  for select to authenticated
  using ((select private.has_permission(organization_id, 'members.read')));

create policy member_roles_insert on public.member_roles
  for insert to authenticated
  with check ((select private.has_permission(organization_id, 'organization.manage')));

create policy member_roles_update on public.member_roles
  for update to authenticated
  using ((select private.has_permission(organization_id, 'organization.manage')))
  with check ((select private.has_permission(organization_id, 'organization.manage')));

create policy member_roles_delete on public.member_roles
  for delete to authenticated
  using ((select private.has_permission(organization_id, 'organization.manage')));

create policy ventures_select on public.ventures
  for select to authenticated
  using ((select private.has_permission(organization_id, 'ventures.read')));

create policy ventures_insert on public.ventures
  for insert to authenticated
  with check ((select private.has_permission(organization_id, 'ventures.manage')));

create policy ventures_update on public.ventures
  for update to authenticated
  using ((select private.has_permission(organization_id, 'ventures.manage')))
  with check ((select private.has_permission(organization_id, 'ventures.manage')));

create policy ventures_delete on public.ventures
  for delete to authenticated
  using ((select private.has_permission(organization_id, 'ventures.manage')));

create policy agents_select on public.agents
  for select to authenticated
  using ((select private.has_permission(organization_id, 'agents.read')));

create policy agents_insert on public.agents
  for insert to authenticated
  with check ((select private.has_permission(organization_id, 'agents.manage')));

create policy agents_update on public.agents
  for update to authenticated
  using ((select private.has_permission(organization_id, 'agents.manage')))
  with check ((select private.has_permission(organization_id, 'agents.manage')));

create policy agents_delete on public.agents
  for delete to authenticated
  using ((select private.has_permission(organization_id, 'agents.manage')));

create policy agent_configurations_select on public.agent_configurations
  for select to authenticated
  using ((select private.has_permission(organization_id, 'agents.read')));

create policy agent_configurations_insert on public.agent_configurations
  for insert to authenticated
  with check ((select private.has_permission(organization_id, 'agents.manage')));

create policy agent_configurations_update on public.agent_configurations
  for update to authenticated
  using ((select private.has_permission(organization_id, 'agents.manage')))
  with check ((select private.has_permission(organization_id, 'agents.manage')));

create policy agent_configurations_delete on public.agent_configurations
  for delete to authenticated
  using ((select private.has_permission(organization_id, 'agents.manage')));

create policy knowledge_documents_select on public.knowledge_documents
  for select to authenticated
  using ((select private.can_read_sensitivity(organization_id, sensitivity, 'knowledge')));

create policy knowledge_documents_insert on public.knowledge_documents
  for insert to authenticated
  with check (
    (select private.has_permission(organization_id, 'knowledge.manage'))
    and created_by_user_id = (select auth.uid())
  );

create policy knowledge_documents_update on public.knowledge_documents
  for update to authenticated
  using ((select private.has_permission(organization_id, 'knowledge.manage')))
  with check ((select private.has_permission(organization_id, 'knowledge.manage')));

create policy knowledge_chunks_select on public.knowledge_chunks
  for select to authenticated
  using (
    exists (
      select 1
      from public.knowledge_documents as document
      where document.organization_id = knowledge_chunks.organization_id
        and document.id = knowledge_chunks.document_id
        and (select private.can_read_sensitivity(
          document.organization_id,
          document.sensitivity,
          'knowledge'
        ))
    )
  );

create policy knowledge_chunks_insert on public.knowledge_chunks
  for insert to authenticated
  with check ((select private.has_permission(organization_id, 'knowledge.manage')));

create policy knowledge_chunks_update on public.knowledge_chunks
  for update to authenticated
  using ((select private.has_permission(organization_id, 'knowledge.manage')))
  with check ((select private.has_permission(organization_id, 'knowledge.manage')));

create policy shared_memories_select on public.shared_memories
  for select to authenticated
  using (
    (select private.can_read_sensitivity(organization_id, sensitivity, 'memory'))
    and (
      review_status = 'accepted'
      or created_by_user_id = (select auth.uid())
      or (select private.has_permission(organization_id, 'memory.review'))
      or (select private.has_permission(organization_id, 'memory.manage'))
    )
  );

create policy shared_memories_insert on public.shared_memories
  for insert to authenticated
  with check (
    (select private.has_permission(organization_id, 'memory.create'))
    and created_by_actor_type = 'human'
    and created_by_user_id = (select auth.uid())
    and (
      review_status = 'pending_review'
      or (select private.has_permission(organization_id, 'memory.review'))
    )
  );

create policy shared_memories_update on public.shared_memories
  for update to authenticated
  using (
    (select private.has_permission(organization_id, 'memory.manage'))
    or (
      review_status = 'pending_review'
      and (select private.has_permission(organization_id, 'memory.review'))
    )
  )
  with check (
    (select private.has_permission(organization_id, 'memory.manage'))
    or (select private.has_permission(organization_id, 'memory.review'))
  );

create policy memory_sources_select on public.memory_sources
  for select to authenticated
  using (
    exists (
      select 1
      from public.shared_memories as memory
      where memory.organization_id = memory_sources.organization_id
        and memory.id = memory_sources.memory_id
        and (select private.can_read_sensitivity(
          memory.organization_id,
          memory.sensitivity,
          'memory'
        ))
        and (
          memory.review_status = 'accepted'
          or memory.created_by_user_id = (select auth.uid())
          or (select private.has_permission(memory.organization_id, 'memory.review'))
          or (select private.has_permission(memory.organization_id, 'memory.manage'))
        )
    )
  );

create policy memory_sources_insert on public.memory_sources
  for insert to authenticated
  with check (
    (select private.has_permission(organization_id, 'memory.create'))
    and added_by_actor_type = 'human'
    and added_by_user_id = (select auth.uid())
  );

create policy memory_sources_update on public.memory_sources
  for update to authenticated
  using ((select private.has_permission(organization_id, 'memory.manage')))
  with check ((select private.has_permission(organization_id, 'memory.manage')));

create policy memory_sources_delete on public.memory_sources
  for delete to authenticated
  using ((select private.has_permission(organization_id, 'memory.manage')));

create policy audit_logs_select on public.audit_logs
  for select to authenticated
  using ((select private.has_permission(organization_id, 'audit.read')));

create or replace function private.enforce_memory_governance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.created_by_actor_type = 'agent'
       and new.truth_classification = 'fact'
       and new.review_status <> 'pending_review' then
      raise exception 'Agent-authored factual memory must begin pending review'
        using errcode = '42501';
    end if;

    if new.created_by_actor_type = 'human'
       and (select auth.uid()) is not null
       and new.created_by_user_id <> (select auth.uid()) then
      raise exception 'Human memory creator must match the authenticated user'
        using errcode = '42501';
    end if;
  else
    if new.created_by_actor_type <> old.created_by_actor_type
       or new.created_by_user_id is distinct from old.created_by_user_id
       or new.created_by_agent_id is distinct from old.created_by_agent_id
       or new.organization_id <> old.organization_id then
      raise exception 'Memory creator and tenant attribution are immutable'
        using errcode = '42501';
    end if;

    if new.review_status is distinct from old.review_status then
      if new.review_status not in ('accepted', 'rejected') then
        raise exception 'Reviewed memory cannot return to pending review'
          using errcode = '23514';
      end if;

      if (select auth.uid()) is null
         or not private.has_permission(new.organization_id, 'memory.review') then
        raise exception 'Memory review permission is required'
          using errcode = '42501';
      end if;

      new.reviewed_by_user_id := (select auth.uid());
      new.reviewed_at := now();
    end if;
  end if;

  return new;
end;
$$;

create trigger shared_memories_governance
  before insert or update on public.shared_memories
  for each row execute function private.enforce_memory_governance();

create or replace function private.require_accepted_fact_source()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.truth_classification = 'fact'
     and new.review_status = 'accepted'
     and not exists (
       select 1
       from public.memory_sources as source
       where source.organization_id = new.organization_id
         and source.memory_id = new.id
     ) then
    raise exception 'Accepted factual memory requires provenance'
      using errcode = '23514';
  end if;

  return null;
end;
$$;

create constraint trigger shared_memories_accepted_fact_source
  after insert or update of truth_classification, review_status
  on public.shared_memories
  deferrable initially deferred
  for each row execute function private.require_accepted_fact_source();

create or replace function private.audit_tenant_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_data jsonb;
  organization_id_value uuid;
  resource_id_value text;
  current_user_id uuid := (select auth.uid());
begin
  row_data := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  organization_id_value := (row_data ->> 'organization_id')::uuid;
  resource_id_value := coalesce(row_data ->> 'id', row_data ->> 'member_id', row_data ->> 'role_id');

  insert into public.audit_logs (
    organization_id,
    actor_type,
    actor_user_id,
    action,
    resource_type,
    resource_id,
    metadata
  ) values (
    organization_id_value,
    case when current_user_id is null then 'system'::public.actor_type else 'human'::public.actor_type end,
    current_user_id,
    tg_argv[0] || '.' || lower(tg_op),
    tg_table_name,
    resource_id_value,
    jsonb_build_object('operation', tg_op)
  );

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger audit_organization_members after insert or update or delete on public.organization_members
  for each row execute function private.audit_tenant_change('membership');
create trigger audit_roles after insert or update or delete on public.roles
  for each row execute function private.audit_tenant_change('role');
create trigger audit_role_permissions after insert or update or delete on public.role_permissions
  for each row execute function private.audit_tenant_change('permission_grant');
create trigger audit_member_roles after insert or update or delete on public.member_roles
  for each row execute function private.audit_tenant_change('role_assignment');
create trigger audit_knowledge_documents after insert or update on public.knowledge_documents
  for each row execute function private.audit_tenant_change('knowledge_document');
create trigger audit_shared_memories after insert or update on public.shared_memories
  for each row execute function private.audit_tenant_change('memory');

revoke execute on function private.enforce_memory_governance() from public, anon, authenticated;
revoke execute on function private.require_accepted_fact_source() from public, anon, authenticated;
revoke execute on function private.audit_tenant_change() from public, anon, authenticated;
