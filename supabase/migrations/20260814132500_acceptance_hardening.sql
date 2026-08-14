-- Batch 1 acceptance hardening: support every foreign key that was reported by
-- the local Supabase performance advisor. Nullable attribution relationships
-- use partial indexes to avoid indexing rows that cannot participate in joins.

create index agent_configurations_created_by_user_idx
  on public.agent_configurations (created_by_user_id)
  where created_by_user_id is not null;

create index agents_venture_idx
  on public.agents (organization_id, venture_id)
  where venture_id is not null;

create index audit_logs_actor_agent_idx
  on public.audit_logs (organization_id, actor_agent_id)
  where actor_agent_id is not null;

create index knowledge_documents_created_by_user_idx
  on public.knowledge_documents (created_by_user_id)
  where created_by_user_id is not null;

create index member_roles_assigned_by_user_idx
  on public.member_roles (assigned_by_user_id)
  where assigned_by_user_id is not null;

create index member_roles_org_role_idx
  on public.member_roles (organization_id, role_id);

create index memory_sources_added_by_user_idx
  on public.memory_sources (added_by_user_id)
  where added_by_user_id is not null;

create index memory_sources_added_by_agent_idx
  on public.memory_sources (organization_id, added_by_agent_id)
  where added_by_agent_id is not null;

create index organization_members_invited_by_user_idx
  on public.organization_members (invited_by_user_id)
  where invited_by_user_id is not null;

create index role_permissions_granted_by_user_idx
  on public.role_permissions (granted_by_user_id)
  where granted_by_user_id is not null;

create index role_permissions_permission_idx
  on public.role_permissions (permission_key);

create index shared_memories_created_by_user_idx
  on public.shared_memories (created_by_user_id)
  where created_by_user_id is not null;

create index shared_memories_created_by_agent_idx
  on public.shared_memories (organization_id, created_by_agent_id)
  where created_by_agent_id is not null;

create index shared_memories_reviewed_by_user_idx
  on public.shared_memories (reviewed_by_user_id)
  where reviewed_by_user_id is not null;

create index ventures_created_by_user_idx
  on public.ventures (created_by_user_id)
  where created_by_user_id is not null;
