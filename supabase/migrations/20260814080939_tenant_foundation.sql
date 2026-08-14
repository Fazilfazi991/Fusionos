create schema if not exists private;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;

create type public.organization_status as enum ('active', 'archived');
create type public.member_status as enum ('invited', 'active', 'suspended');
create type public.role_key as enum ('owner', 'admin', 'operator', 'viewer');
create type public.venture_status as enum ('active', 'paused', 'archived');
create type public.agent_status as enum ('active', 'inactive', 'archived');
create type public.data_sensitivity as enum ('public', 'internal', 'confidential', 'restricted');
create type public.document_source_type as enum ('upload', 'url', 'manual', 'integration');
create type public.document_status as enum ('registered', 'processing', 'ready', 'failed', 'archived');
create type public.actor_type as enum ('human', 'agent', 'system');
create type public.memory_truth_classification as enum ('fact', 'inference', 'opinion', 'recommendation');
create type public.memory_review_status as enum ('pending_review', 'accepted', 'rejected');
create type public.memory_source_type as enum ('document', 'document_chunk', 'url', 'business_record', 'human', 'agent_output');

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  status public.organization_status not null default 'active',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint organizations_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint organizations_archive_state check ((status = 'archived') = (archived_at is not null))
);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status public.member_status not null default 'invited',
  invited_by_user_id uuid references auth.users(id) on delete set null,
  invited_at timestamptz,
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id),
  unique (organization_id, id),
  constraint organization_members_joined_state check (
    status <> 'active' or joined_at is not null
  )
);

create table public.permissions (
  key text primary key,
  description text not null,
  created_at timestamptz not null default now(),
  constraint permissions_key_format check (key ~ '^[a-z]+(?:\.[a-z_]+)+$')
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  key public.role_key not null,
  name text not null,
  description text not null,
  is_system boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, key),
  unique (organization_id, id)
);

create table public.role_permissions (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  role_id uuid not null,
  permission_key text not null references public.permissions(key) on delete restrict,
  granted_at timestamptz not null default now(),
  granted_by_user_id uuid references auth.users(id) on delete set null,
  primary key (organization_id, role_id, permission_key),
  foreign key (organization_id, role_id)
    references public.roles(organization_id, id) on delete cascade
);

create table public.member_roles (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  member_id uuid not null,
  role_id uuid not null,
  assigned_at timestamptz not null default now(),
  assigned_by_user_id uuid references auth.users(id) on delete set null,
  expires_at timestamptz,
  primary key (organization_id, member_id, role_id),
  foreign key (organization_id, member_id)
    references public.organization_members(organization_id, id) on delete cascade,
  foreign key (organization_id, role_id)
    references public.roles(organization_id, id) on delete cascade,
  constraint member_roles_expiry check (expires_at is null or expires_at > assigned_at)
);

create table public.ventures (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  status public.venture_status not null default 'active',
  created_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (organization_id, slug),
  unique (organization_id, id),
  constraint ventures_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint ventures_archive_state check ((status = 'archived') = (archived_at is not null))
);

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  venture_id uuid,
  agent_key text not null,
  name text not null,
  department text not null,
  purpose text not null,
  status public.agent_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (organization_id, agent_key),
  unique (organization_id, id),
  foreign key (organization_id, venture_id)
    references public.ventures(organization_id, id) on delete restrict,
  constraint agents_key_format check (agent_key ~ '^[a-z][a-z0-9_]*$'),
  constraint agents_archive_state check ((status = 'archived') = (archived_at is not null))
);

create table public.agent_configurations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  agent_id uuid not null,
  version integer not null,
  instructions text not null,
  model text not null,
  model_settings jsonb not null default '{}'::jsonb,
  retrieval_settings jsonb not null default '{}'::jsonb,
  is_active boolean not null default false,
  created_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  deactivated_at timestamptz,
  unique (organization_id, agent_id, version),
  unique (organization_id, id),
  foreign key (organization_id, agent_id)
    references public.agents(organization_id, id) on delete cascade,
  constraint agent_configurations_version_positive check (version > 0),
  constraint agent_configurations_active_state check (
    (is_active and deactivated_at is null) or (not is_active)
  )
);

create unique index agent_configurations_one_active_idx
  on public.agent_configurations (organization_id, agent_id)
  where is_active;

create table public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  venture_id uuid,
  title text not null,
  source_type public.document_source_type not null,
  source_uri text,
  storage_bucket text,
  storage_path text,
  mime_type text,
  sensitivity public.data_sensitivity not null default 'internal',
  status public.document_status not null default 'registered',
  checksum_sha256 text,
  metadata jsonb not null default '{}'::jsonb,
  created_by_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  deleted_at timestamptz,
  unique (organization_id, id),
  foreign key (organization_id, venture_id)
    references public.ventures(organization_id, id) on delete restrict,
  constraint knowledge_documents_storage_pair check (
    (storage_bucket is null) = (storage_path is null)
  ),
  constraint knowledge_documents_tenant_path check (
    storage_path is null or storage_path like organization_id::text || '/%'
  ),
  constraint knowledge_documents_checksum_format check (
    checksum_sha256 is null or checksum_sha256 ~ '^[0-9a-f]{64}$'
  ),
  constraint knowledge_documents_archive_state check (
    status <> 'archived' or archived_at is not null
  )
);

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  document_id uuid not null,
  chunk_index integer not null,
  content text not null,
  content_hash text not null,
  embedding extensions.vector(1536),
  embedding_model text not null default 'text-embedding-3-small',
  embedding_dimensions integer not null default 1536,
  embedded_content_hash text,
  metadata jsonb not null default '{}'::jsonb,
  search_vector tsvector generated always as (to_tsvector('english', content)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, document_id, chunk_index),
  unique (organization_id, id),
  foreign key (organization_id, document_id)
    references public.knowledge_documents(organization_id, id) on delete restrict,
  constraint knowledge_chunks_index_nonnegative check (chunk_index >= 0),
  constraint knowledge_chunks_content_present check (length(btrim(content)) > 0),
  constraint knowledge_chunks_content_hash_format check (content_hash ~ '^[0-9a-f]{64}$'),
  constraint knowledge_chunks_embedded_hash_format check (
    embedded_content_hash is null or embedded_content_hash ~ '^[0-9a-f]{64}$'
  ),
  constraint knowledge_chunks_embedding_dimensions check (embedding_dimensions = 1536),
  constraint knowledge_chunks_embedding_consistency check (
    (embedding is null and embedded_content_hash is null)
    or (
      embedding is not null
      and embedded_content_hash is not null
      and extensions.vector_dims(embedding) = embedding_dimensions
    )
  )
);

create index knowledge_chunks_search_idx
  on public.knowledge_chunks using gin (search_vector);

create table public.shared_memories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  venture_id uuid,
  department text,
  memory_type text not null,
  truth_classification public.memory_truth_classification not null,
  sensitivity public.data_sensitivity not null default 'internal',
  title text not null,
  content text not null,
  importance numeric(3,2) not null default 0.50,
  confidence numeric(3,2),
  review_status public.memory_review_status not null default 'pending_review',
  created_by_actor_type public.actor_type not null,
  created_by_user_id uuid references auth.users(id) on delete restrict,
  created_by_agent_id uuid,
  reviewed_by_user_id uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz,
  expires_at timestamptz,
  archived_at timestamptz,
  rejection_reason text,
  search_vector tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(content, ''))
  ) stored,
  unique (organization_id, id),
  foreign key (organization_id, venture_id)
    references public.ventures(organization_id, id) on delete restrict,
  foreign key (organization_id, created_by_agent_id)
    references public.agents(organization_id, id) on delete restrict,
  constraint shared_memories_importance_range check (importance between 0 and 1),
  constraint shared_memories_confidence_range check (confidence is null or confidence between 0 and 1),
  constraint shared_memories_confidence_usage check (
    truth_classification in ('fact', 'inference') or confidence is null
  ),
  constraint shared_memories_actor_shape check (
    (created_by_actor_type = 'human' and created_by_user_id is not null and created_by_agent_id is null)
    or (created_by_actor_type = 'agent' and created_by_user_id is null and created_by_agent_id is not null)
    or (created_by_actor_type = 'system' and created_by_user_id is null and created_by_agent_id is null)
  ),
  constraint shared_memories_review_shape check (
    (review_status = 'pending_review' and reviewed_by_user_id is null and reviewed_at is null and rejection_reason is null)
    or (review_status = 'accepted' and reviewed_by_user_id is not null and reviewed_at is not null and rejection_reason is null)
    or (review_status = 'rejected' and reviewed_by_user_id is not null and reviewed_at is not null and rejection_reason is not null)
  ),
  constraint shared_memories_agent_fact_review check (
    not (
      created_by_actor_type = 'agent'
      and truth_classification = 'fact'
      and review_status = 'accepted'
      and reviewed_by_user_id is null
    )
  ),
  constraint shared_memories_expiry check (expires_at is null or expires_at > created_at)
);

create index shared_memories_search_idx
  on public.shared_memories using gin (search_vector);

create table public.memory_sources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  memory_id uuid not null,
  source_type public.memory_source_type not null,
  document_id uuid,
  chunk_id uuid,
  source_uri text,
  source_record_type text,
  source_record_id text,
  excerpt text,
  source_content_hash text,
  added_by_actor_type public.actor_type not null,
  added_by_user_id uuid references auth.users(id) on delete restrict,
  added_by_agent_id uuid,
  created_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, memory_id)
    references public.shared_memories(organization_id, id) on delete cascade,
  foreign key (organization_id, document_id)
    references public.knowledge_documents(organization_id, id) on delete restrict,
  foreign key (organization_id, chunk_id)
    references public.knowledge_chunks(organization_id, id) on delete restrict,
  foreign key (organization_id, added_by_agent_id)
    references public.agents(organization_id, id) on delete restrict,
  constraint memory_sources_pointer_present check (
    document_id is not null
    or chunk_id is not null
    or source_uri is not null
    or source_record_id is not null
    or source_type = 'human'
  ),
  constraint memory_sources_content_hash_format check (
    source_content_hash is null or source_content_hash ~ '^[0-9a-f]{64}$'
  ),
  constraint memory_sources_actor_shape check (
    (added_by_actor_type = 'human' and added_by_user_id is not null and added_by_agent_id is null)
    or (added_by_actor_type = 'agent' and added_by_user_id is null and added_by_agent_id is not null)
    or (added_by_actor_type = 'system' and added_by_user_id is null and added_by_agent_id is null)
  )
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  actor_type public.actor_type not null,
  actor_user_id uuid references auth.users(id) on delete restrict,
  actor_agent_id uuid,
  action text not null,
  resource_type text not null,
  resource_id text,
  purpose text,
  outcome text not null default 'success',
  sensitivity public.data_sensitivity,
  request_id uuid,
  correlation_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  foreign key (organization_id, actor_agent_id)
    references public.agents(organization_id, id) on delete restrict,
  constraint audit_logs_actor_shape check (
    (actor_type = 'human' and actor_user_id is not null and actor_agent_id is null)
    or (actor_type = 'agent' and actor_user_id is null and actor_agent_id is not null)
    or (actor_type = 'system' and actor_user_id is null and actor_agent_id is null)
  ),
  constraint audit_logs_outcome check (outcome in ('success', 'denied', 'failed'))
);

create index organization_members_user_org_idx
  on public.organization_members (user_id, organization_id)
  where status = 'active';
create index role_permissions_role_idx on public.role_permissions (role_id, permission_key);
create index member_roles_member_idx on public.member_roles (member_id, role_id);
create index ventures_org_status_idx on public.ventures (organization_id, status);
create index agents_org_status_idx on public.agents (organization_id, status);
create index knowledge_documents_org_status_idx on public.knowledge_documents (organization_id, status, created_at desc);
create index knowledge_documents_venture_idx on public.knowledge_documents (organization_id, venture_id) where venture_id is not null;
create index knowledge_chunks_document_idx on public.knowledge_chunks (organization_id, document_id, chunk_index);
create index shared_memories_org_review_idx on public.shared_memories (organization_id, review_status, created_at desc);
create index shared_memories_venture_idx on public.shared_memories (organization_id, venture_id) where venture_id is not null;
create index memory_sources_memory_idx on public.memory_sources (organization_id, memory_id);
create index memory_sources_document_idx on public.memory_sources (organization_id, document_id) where document_id is not null;
create index memory_sources_chunk_idx on public.memory_sources (organization_id, chunk_id) where chunk_id is not null;
create index audit_logs_org_time_idx on public.audit_logs (organization_id, occurred_at desc);
create index audit_logs_actor_user_idx on public.audit_logs (actor_user_id, occurred_at desc) where actor_user_id is not null;

create trigger organizations_set_updated_at before update on public.organizations
  for each row execute function private.set_updated_at();
create trigger organization_members_set_updated_at before update on public.organization_members
  for each row execute function private.set_updated_at();
create trigger roles_set_updated_at before update on public.roles
  for each row execute function private.set_updated_at();
create trigger ventures_set_updated_at before update on public.ventures
  for each row execute function private.set_updated_at();
create trigger agents_set_updated_at before update on public.agents
  for each row execute function private.set_updated_at();
create trigger knowledge_documents_set_updated_at before update on public.knowledge_documents
  for each row execute function private.set_updated_at();
create trigger knowledge_chunks_set_updated_at before update on public.knowledge_chunks
  for each row execute function private.set_updated_at();
create trigger shared_memories_set_updated_at before update on public.shared_memories
  for each row execute function private.set_updated_at();
