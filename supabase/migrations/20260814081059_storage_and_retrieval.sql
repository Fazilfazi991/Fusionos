create or replace function private.search_knowledge(
  p_organization_id uuid,
  p_query_embedding extensions.vector(1536),
  p_venture_id uuid default null,
  p_match_count integer default 10,
  p_min_similarity double precision default 0.50
)
returns table (
  chunk_id uuid,
  document_id uuid,
  venture_id uuid,
  document_title text,
  content text,
  similarity double precision,
  sensitivity public.data_sensitivity,
  content_hash text,
  embedding_model text,
  embedding_dimensions integer
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;

  if not private.has_permission(p_organization_id, 'knowledge.read') then
    raise exception 'Knowledge read permission is required' using errcode = '42501';
  end if;

  if p_query_embedding is null
     or extensions.vector_dims(p_query_embedding) <> 1536 then
    raise exception 'A 1536-dimension query embedding is required' using errcode = '22023';
  end if;

  if p_match_count < 1 or p_match_count > 50 then
    raise exception 'match_count must be between 1 and 50' using errcode = '22023';
  end if;

  if p_min_similarity < -1 or p_min_similarity > 1 then
    raise exception 'min_similarity must be between -1 and 1' using errcode = '22023';
  end if;

  if p_venture_id is not null and not exists (
    select 1
    from public.ventures as venture
    where venture.organization_id = p_organization_id
      and venture.id = p_venture_id
      and private.has_permission(venture.organization_id, 'ventures.read')
  ) then
    raise exception 'Venture is not available in this organization' using errcode = '42501';
  end if;

  insert into public.audit_logs (
    organization_id,
    actor_type,
    actor_user_id,
    action,
    resource_type,
    resource_id,
    purpose,
    sensitivity,
    metadata
  ) values (
    p_organization_id,
    'human',
    (select auth.uid()),
    'knowledge.retrieve',
    'knowledge_chunks',
    null,
    'semantic_search',
    null,
    jsonb_build_object(
      'venture_id', p_venture_id,
      'match_count', p_match_count,
      'min_similarity', p_min_similarity
    )
  );

  return query
  select
    chunk.id,
    document.id,
    document.venture_id,
    document.title,
    chunk.content,
    (1 - (chunk.embedding operator(extensions.<=>) p_query_embedding))::double precision,
    document.sensitivity,
    chunk.content_hash,
    chunk.embedding_model,
    chunk.embedding_dimensions
  from public.knowledge_chunks as chunk
  join public.knowledge_documents as document
    on document.organization_id = chunk.organization_id
   and document.id = chunk.document_id
  where chunk.organization_id = p_organization_id
    and chunk.embedding is not null
    and chunk.embedded_content_hash = chunk.content_hash
    and document.status = 'ready'
    and document.archived_at is null
    and document.deleted_at is null
    and (
      p_venture_id is null
      or document.venture_id is null
      or document.venture_id = p_venture_id
    )
    and private.can_read_sensitivity(
      document.organization_id,
      document.sensitivity,
      'knowledge'
    )
    and (1 - (chunk.embedding operator(extensions.<=>) p_query_embedding)) >= p_min_similarity
  order by chunk.embedding operator(extensions.<=>) p_query_embedding
  limit p_match_count;
end;
$$;

revoke execute on function private.search_knowledge(uuid, extensions.vector, uuid, integer, double precision)
  from public, anon;
grant execute on function private.search_knowledge(uuid, extensions.vector, uuid, integer, double precision)
  to authenticated;

create or replace function public.search_knowledge(
  p_organization_id uuid,
  p_query_embedding extensions.vector(1536),
  p_venture_id uuid default null,
  p_match_count integer default 10,
  p_min_similarity double precision default 0.50
)
returns table (
  chunk_id uuid,
  document_id uuid,
  venture_id uuid,
  document_title text,
  content text,
  similarity double precision,
  sensitivity public.data_sensitivity,
  content_hash text,
  embedding_model text,
  embedding_dimensions integer
)
language sql
volatile
security invoker
set search_path = ''
as $$
  select *
  from private.search_knowledge(
    p_organization_id,
    p_query_embedding,
    p_venture_id,
    p_match_count,
    p_min_similarity
  );
$$;

revoke all on function public.search_knowledge(uuid, extensions.vector, uuid, integer, double precision)
  from public, anon;
grant execute on function public.search_knowledge(uuid, extensions.vector, uuid, integer, double precision)
  to authenticated;

create or replace function public.review_memory(
  p_memory_id uuid,
  p_decision public.memory_review_status,
  p_rejection_reason text default null
)
returns setof public.shared_memories
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_decision not in ('accepted', 'rejected') then
    raise exception 'Decision must be accepted or rejected' using errcode = '22023';
  end if;

  if p_decision = 'rejected' and nullif(btrim(p_rejection_reason), '') is null then
    raise exception 'A rejection reason is required' using errcode = '22023';
  end if;

  return query
  update public.shared_memories
  set
    review_status = p_decision,
    rejection_reason = case
      when p_decision = 'rejected' then btrim(p_rejection_reason)
      else null
    end
  where id = p_memory_id
    and review_status = 'pending_review'
  returning *;
end;
$$;

revoke all on function public.review_memory(uuid, public.memory_review_status, text)
  from public, anon;
grant execute on function public.review_memory(uuid, public.memory_review_status, text)
  to authenticated;

create policy organization_knowledge_objects_select
  on storage.objects for select to authenticated
  using (
    bucket_id = 'organization-knowledge'
    and exists (
      select 1
      from public.knowledge_documents as document
      where document.storage_bucket = storage.objects.bucket_id
        and document.storage_path = storage.objects.name
        and document.archived_at is null
        and document.deleted_at is null
        and private.can_read_sensitivity(
          document.organization_id,
          document.sensitivity,
          'knowledge'
        )
    )
  );

create policy organization_knowledge_objects_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'organization-knowledge'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    and private.has_permission(
      ((storage.foldername(name))[1])::uuid,
      'knowledge.manage'
    )
  );

create policy organization_knowledge_objects_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'organization-knowledge'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    and private.has_permission(
      ((storage.foldername(name))[1])::uuid,
      'knowledge.manage'
    )
  )
  with check (
    bucket_id = 'organization-knowledge'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    and private.has_permission(
      ((storage.foldername(name))[1])::uuid,
      'knowledge.manage'
    )
  );
