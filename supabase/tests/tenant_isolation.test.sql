begin;

select plan(46);

create or replace function private.test_raises(p_statement text, p_state text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  execute p_statement;
  return false;
exception when others then
  return sqlstate = p_state;
end;
$$;

create or replace function private.test_missing_fact_source()
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.shared_memories (
    id, organization_id, memory_type, truth_classification, title, content,
    review_status, created_by_actor_type, created_by_user_id,
    reviewed_by_user_id, reviewed_at
  ) values (
    '56000000-0000-4000-8000-000000000099',
    '00000000-0000-4000-8000-000000000001',
    'test', 'fact', 'Missing source', 'Must fail at constraint check',
    'accepted', 'human', '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001', now()
  );
  set constraints shared_memories_accepted_fact_source immediate;
  return false;
exception when check_violation then
  return true;
end;
$$;

-- Privileged fixture setup. Composite tenant checks are tested separately below.
insert into public.agents (id, organization_id, agent_key, name, department, purpose)
values ('44000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'test_agent', 'Tenant B Agent', 'test', 'Isolation fixture');

insert into public.knowledge_documents (
  id, organization_id, title, source_type, sensitivity, status, created_by_user_id,
  storage_bucket, storage_path
)
values
  ('50000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'A internal', 'manual', 'internal', 'ready', '10000000-0000-4000-8000-000000000001', 'organization-knowledge', '00000000-0000-4000-8000-000000000001/a-internal.txt'),
  ('50000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'A confidential', 'manual', 'confidential', 'ready', '10000000-0000-4000-8000-000000000001', null, null),
  ('50000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'A restricted', 'manual', 'restricted', 'ready', '10000000-0000-4000-8000-000000000001', null, null),
  ('50000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000002', 'B internal', 'manual', 'internal', 'ready', '20000000-0000-4000-8000-000000000001', 'organization-knowledge', '00000000-0000-4000-8000-000000000002/b-internal.txt');

insert into public.knowledge_chunks (
  id, organization_id, document_id, chunk_index, content, content_hash,
  embedding, embedded_content_hash
)
values
  ('51000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 0, 'shared test signal internal', repeat('a', 64), ('[1' || repeat(',0', 1535) || ']')::extensions.vector, repeat('a', 64)),
  ('51000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000003', 0, 'shared test signal restricted', repeat('c', 64), ('[1' || repeat(',0', 1535) || ']')::extensions.vector, repeat('c', 64)),
  ('51000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000004', 0, 'shared test signal tenant b', repeat('d', 64), ('[1' || repeat(',0', 1535) || ']')::extensions.vector, repeat('d', 64));

insert into public.shared_memories (
  id, organization_id, memory_type, truth_classification, sensitivity, title, content,
  review_status, created_by_actor_type, created_by_user_id,
  reviewed_by_user_id, reviewed_at
)
values
  ('52000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'test', 'fact', 'internal', 'A pending fact', 'Review fixture', 'pending_review', 'human', '10000000-0000-4000-8000-000000000001', null, null),
  ('52000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'test', 'fact', 'internal', 'B accepted fact', 'Tenant B memory', 'accepted', 'human', '20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', now());

insert into public.memory_sources (
  id, organization_id, memory_id, source_type, document_id,
  added_by_actor_type, added_by_user_id
)
values
  ('53000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '52000000-0000-4000-8000-000000000001', 'document', '50000000-0000-4000-8000-000000000001', 'human', '10000000-0000-4000-8000-000000000001'),
  ('53000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '52000000-0000-4000-8000-000000000002', 'document', '50000000-0000-4000-8000-000000000004', 'human', '20000000-0000-4000-8000-000000000001');

insert into storage.objects (bucket_id, name, owner_id)
values ('organization-knowledge', '00000000-0000-4000-8000-000000000002/b-internal.txt', '20000000-0000-4000-8000-000000000001');

select is(
  (select count(*)::integer from pg_class where relnamespace = 'public'::regnamespace and relrowsecurity and relname in (
    'organizations', 'organization_members', 'permissions', 'roles', 'role_permissions',
    'member_roles', 'ventures', 'agents', 'agent_configurations', 'knowledge_documents',
    'knowledge_chunks', 'shared_memories', 'memory_sources', 'audit_logs'
  )),
  14,
  'RLS is enabled on every exposed Batch 1 table'
);

select is(
  (select count(distinct tablename)::integer from pg_policies where schemaname = 'public' and tablename in (
    'organizations', 'organization_members', 'permissions', 'roles', 'role_permissions',
    'member_roles', 'ventures', 'agents', 'agent_configurations', 'knowledge_documents',
    'knowledge_chunks', 'shared_memories', 'memory_sources', 'audit_logs'
  )),
  14,
  'Every exposed Batch 1 table has an explicit policy'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select is((select count(*)::integer from public.organizations where id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B organization');
select is((select count(*)::integer from public.organization_members where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B members');
select is((select count(*)::integer from public.roles where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B roles');
select is((select count(*)::integer from public.role_permissions where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B role permissions');
select is((select count(*)::integer from public.member_roles where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B member roles');
select is((select count(*)::integer from public.ventures where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B ventures');
select is((select count(*)::integer from public.agents where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B agents');
select is((select count(*)::integer from public.agent_configurations where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B agent configurations');
select is((select count(*)::integer from public.knowledge_documents where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B documents');
select is((select count(*)::integer from public.knowledge_chunks where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B chunks');
select is((select count(*)::integer from public.shared_memories where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B memories');
select is((select count(*)::integer from public.memory_sources where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B provenance');
select is((select count(*)::integer from public.audit_logs where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot select Tenant B audit history');

select ok(private.test_raises($q$insert into public.ventures (organization_id, name, slug) values ('00000000-0000-4000-8000-000000000002', 'Denied', 'denied')$q$, '42501'), 'Tenant A cannot insert into Tenant B');
select is((with changed as (update public.ventures set name = 'Denied' where organization_id = '00000000-0000-4000-8000-000000000002' returning 1) select count(*)::integer from changed), 0, 'Tenant A cannot update Tenant B');
select is((with removed as (delete from public.ventures where organization_id = '00000000-0000-4000-8000-000000000002' returning 1) select count(*)::integer from removed), 0, 'Tenant A cannot delete Tenant B');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select ok(private.test_raises($q$insert into public.ventures (organization_id, name, slug) values ('00000000-0000-4000-8000-000000000001', 'Viewer denied', 'viewer-denied')$q$, '42501'), 'Viewer cannot perform operator venture changes');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select ok(not private.test_raises($q$insert into public.ventures (organization_id, name, slug, created_by_user_id) values ('00000000-0000-4000-8000-000000000001', 'Operator allowed', 'operator-allowed', '10000000-0000-4000-8000-000000000002')$q$, '42501'), 'Operator can manage ventures');
select ok(private.test_raises($q$insert into public.agents (organization_id, agent_key, name, department, purpose) values ('00000000-0000-4000-8000-000000000001', 'denied_agent', 'Denied', 'test', 'test')$q$, '42501'), 'Operator cannot manage agents');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select ok(private.test_raises($q$select public.review_memory('52000000-0000-4000-8000-000000000001', 'accepted', null)$q$, '42501'), 'Viewer cannot review memory');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select ok(private.test_raises($q$select public.review_memory('52000000-0000-4000-8000-000000000001', 'accepted', null)$q$, '42501'), 'Operator cannot review memory');

reset role;
select ok(private.test_raises($q$insert into public.shared_memories (organization_id, memory_type, truth_classification, title, content, review_status, created_by_actor_type, created_by_agent_id, reviewed_by_user_id, reviewed_at) values ('00000000-0000-4000-8000-000000000001', 'test', 'fact', 'Agent fact', 'Denied', 'accepted', 'agent', '40000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', now())$q$, '42501'), 'Agent factual memory cannot be accepted on insert');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is((select count(*)::integer from public.knowledge_documents where id = '50000000-0000-4000-8000-000000000001'), 1, 'Viewer can read internal knowledge');
select is((select count(*)::integer from public.knowledge_documents where id = '50000000-0000-4000-8000-000000000003'), 0, 'Viewer cannot read restricted knowledge');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is((select count(*)::integer from public.knowledge_documents where id = '50000000-0000-4000-8000-000000000002'), 1, 'Operator can read confidential knowledge');
select is((select count(*)::integer from public.knowledge_documents where id = '50000000-0000-4000-8000-000000000003'), 0, 'Operator cannot read restricted knowledge');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*)::integer from public.knowledge_documents where id = '50000000-0000-4000-8000-000000000003'), 1, 'Owner can read restricted knowledge');

reset role;
select ok(private.test_raises($q$insert into public.knowledge_chunks (organization_id, document_id, chunk_index, content, content_hash) values ('00000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000004', 4, 'cross tenant', repeat('e',64))$q$, '23503'), 'Database blocks Tenant A chunk linked to Tenant B document');
select ok(private.test_raises($q$insert into public.agent_configurations (organization_id, agent_id, version, instructions, model) values ('00000000-0000-4000-8000-000000000001', '44000000-0000-4000-8000-000000000001', 2, 'cross tenant', 'test')$q$, '23503'), 'Database blocks Tenant A config linked to Tenant B agent');
select ok(private.test_raises($q$insert into public.memory_sources (organization_id, memory_id, source_type, document_id, added_by_actor_type, added_by_user_id) values ('00000000-0000-4000-8000-000000000001', '52000000-0000-4000-8000-000000000001', 'document', '50000000-0000-4000-8000-000000000004', 'human', '10000000-0000-4000-8000-000000000001')$q$, '23503'), 'Database blocks Tenant A memory provenance linked to Tenant B document');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is((select count(*)::integer from public.search_knowledge('00000000-0000-4000-8000-000000000001', ('[1' || repeat(',0',1535) || ']')::extensions.vector, null, 50, 0.9) where document_id = '50000000-0000-4000-8000-000000000004'), 0, 'Semantic search never returns Tenant B chunks');
select is((select count(*)::integer from public.search_knowledge('00000000-0000-4000-8000-000000000001', ('[1' || repeat(',0',1535) || ']')::extensions.vector, null, 50, 0.9) where document_id = '50000000-0000-4000-8000-000000000003'), 0, 'Semantic search enforces restricted sensitivity');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select ok(not private.test_raises($q$insert into storage.objects (bucket_id, name, owner_id) values ('organization-knowledge', '00000000-0000-4000-8000-000000000001/a-owner.txt', '10000000-0000-4000-8000-000000000001')$q$, '42501'), 'Tenant A can create an object in its namespace');
select ok(private.test_raises($q$insert into storage.objects (bucket_id, name, owner_id) values ('organization-knowledge', '00000000-0000-4000-8000-000000000002/denied.txt', '10000000-0000-4000-8000-000000000003')$q$, '42501'), 'Tenant A cannot create an object in Tenant B namespace');
select is((select count(*)::integer from storage.objects where name like '00000000-0000-4000-8000-000000000002/%'), 0, 'Tenant A cannot list or read Tenant B objects');
select is((with changed as (update storage.objects set metadata = '{"denied":true}' where name = '00000000-0000-4000-8000-000000000002/b-internal.txt' returning 1) select count(*)::integer from changed), 0, 'Tenant A cannot overwrite Tenant B objects');
select ok(private.test_raises($q$insert into public.audit_logs (organization_id, actor_type, actor_user_id, action, resource_type) values ('00000000-0000-4000-8000-000000000001', 'human', '10000000-0000-4000-8000-000000000003', 'fake', 'fake')$q$, '42501'), 'Authenticated users cannot forge audit records');
select is((with changed as (update public.audit_logs set action = 'tampered' where organization_id = '00000000-0000-4000-8000-000000000001' returning 1) select count(*)::integer from changed), 0, 'Authenticated users cannot edit audit records');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select lives_ok($q$select public.review_memory('52000000-0000-4000-8000-000000000001', 'accepted', null)$q$, 'Owner can accept sourced pending memory');
select is((select review_status::text from public.shared_memories where id = '52000000-0000-4000-8000-000000000001'), 'accepted', 'Accepted memory state is persisted');

reset role;
select ok(private.test_missing_fact_source(), 'Accepted factual memory without provenance is blocked');
select is((select count(*)::integer from public.memory_sources where memory_id = '52000000-0000-4000-8000-000000000001'), 1, 'Accepted factual memory retains provenance');
select is((select count(*)::integer from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public' and table_name in ('organizations','organization_members','roles','role_permissions','member_roles','ventures','agents','agent_configurations','knowledge_documents','knowledge_chunks','shared_memories','memory_sources','audit_logs')), 0, 'Anonymous role has no Batch 1 table grants');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*)::integer from public.permissions), 19, 'Authenticated members can read the bounded permission catalog');

select * from finish();
rollback;
