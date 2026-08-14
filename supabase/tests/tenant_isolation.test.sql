begin;

select plan(67);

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

create or replace function private.test_affected_rows(p_statement text)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  affected integer;
begin
  execute p_statement;
  get diagnostics affected = row_count;
  return affected;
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
  set constraints public.shared_memories_accepted_fact_source immediate;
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
select is(private.test_affected_rows($q$update public.ventures set name = 'Denied' where organization_id = '00000000-0000-4000-8000-000000000002'$q$), 0, 'Tenant A cannot update Tenant B');
select is(private.test_affected_rows($q$delete from public.ventures where organization_id = '00000000-0000-4000-8000-000000000002'$q$), 0, 'Tenant A cannot delete Tenant B');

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
select is((select count(*)::integer from public.review_memory('52000000-0000-4000-8000-000000000001', 'accepted', null)), 0, 'Viewer cannot review memory');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is((select count(*)::integer from public.review_memory('52000000-0000-4000-8000-000000000001', 'accepted', null)), 0, 'Operator cannot review memory');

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
select is(private.test_affected_rows($q$update storage.objects set metadata = '{"denied":true}' where name = '00000000-0000-4000-8000-000000000002/b-internal.txt'$q$), 0, 'Tenant A cannot overwrite Tenant B objects');
select ok(private.test_raises($q$insert into public.audit_logs (organization_id, actor_type, actor_user_id, action, resource_type) values ('00000000-0000-4000-8000-000000000001', 'human', '10000000-0000-4000-8000-000000000003', 'fake', 'fake')$q$, '42501'), 'Authenticated users cannot forge audit records');
select ok(private.test_raises($q$update public.audit_logs set action = 'tampered' where organization_id = '00000000-0000-4000-8000-000000000001'$q$, '42501'), 'Authenticated users cannot edit audit records');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select lives_ok($q$select public.review_memory('52000000-0000-4000-8000-000000000001', 'accepted', null)$q$, 'Owner can accept sourced pending memory');
select is((select review_status::text from public.shared_memories where id = '52000000-0000-4000-8000-000000000001'), 'accepted', 'Accepted memory state is persisted');

reset role;
select ok(private.test_missing_fact_source(), 'Accepted factual memory without provenance is blocked');
select is((select count(*)::integer from public.memory_sources where memory_id = '52000000-0000-4000-8000-000000000001'), 1, 'Accepted factual memory retains provenance');
select is((select count(*)::integer from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public' and table_name in ('organizations','organization_members','roles','role_permissions','member_roles','ventures','agents','agent_configurations','knowledge_documents','knowledge_chunks','shared_memories','memory_sources','audit_logs','agent_conversations','agent_tasks','agent_runs','agent_messages','agent_message_sources','commercial_research_outputs','agent_task_handoffs','content_outputs','leads','opportunities','sales_objections','lead_activities','commercial_events')), 0, 'Anonymous role has no application table grants');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*)::integer from public.permissions), 22, 'Authenticated members can read the bounded permission catalog');

reset role;
insert into public.agent_conversations (id, organization_id, created_by_user_id, title)
values
  ('60000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Tenant A runtime'),
  ('60000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'Tenant B runtime');
insert into public.agent_tasks (id, organization_id, conversation_id, requested_by_user_id, assigned_agent_id, title, instructions)
values
  ('61000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'A task', 'A command'),
  ('61000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', '44000000-0000-4000-8000-000000000001', 'B task', 'B command');
insert into public.agent_runs (id, organization_id, conversation_id, task_id, agent_id, model, instructions_snapshot, status, token_budget)
values
  ('62000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', '61000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'test', 'snapshot', 'queued', 1000),
  ('62000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000002', '61000000-0000-4000-8000-000000000002', '44000000-0000-4000-8000-000000000001', 'test', 'snapshot', 'queued', 1000);
insert into public.agent_messages (id, organization_id, conversation_id, role, content, created_by_user_id)
values
  ('63000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', 'user', 'A message', '10000000-0000-4000-8000-000000000001'),
  ('63000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000002', 'user', 'B message', '20000000-0000-4000-8000-000000000001');
insert into public.agent_message_sources (id, organization_id, message_id, source_uri, title)
values
  ('64000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '63000000-0000-4000-8000-000000000001', 'https://example.com/a', 'A source'),
  ('64000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '63000000-0000-4000-8000-000000000002', 'https://example.com/b', 'B source');

insert into public.agent_tasks (id, organization_id, conversation_id, requested_by_user_id, assigned_agent_id, title, instructions)
values ('61000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', '44000000-0000-4000-8000-000000000001', 'B target task', 'B handoff target');
insert into public.leads (id, organization_id, company, industry, country, status, created_by_user_id)
values ('65000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'Tenant B Clinic', 'Healthcare', 'UAE', 'qualified', '20000000-0000-4000-8000-000000000001');
insert into public.opportunities (id, organization_id, lead_id, estimated_value, probability, stage, created_by_user_id)
values ('66000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '65000000-0000-4000-8000-000000000002', 10000, 40, 'qualified', '20000000-0000-4000-8000-000000000001');
insert into public.sales_objections (id, organization_id, lead_id, opportunity_id, objection, stage, recorded_by_user_id)
values ('67000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '65000000-0000-4000-8000-000000000002', '66000000-0000-4000-8000-000000000002', 'Implementation time', 'qualified', '20000000-0000-4000-8000-000000000001');
insert into public.content_outputs (id, organization_id, task_id, run_id, created_by_agent_id, output_type, title, body)
values ('68000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '61000000-0000-4000-8000-000000000002', '62000000-0000-4000-8000-000000000002', '44000000-0000-4000-8000-000000000001', 'brief', 'Tenant B brief', '{"content":"private"}');
insert into public.agent_task_handoffs (id, organization_id, conversation_id, source_task_id, source_run_id, target_task_id, created_by_agent_id, handoff_type, objective, context_snapshot)
values ('69000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000002', '61000000-0000-4000-8000-000000000002', '62000000-0000-4000-8000-000000000002', '61000000-0000-4000-8000-000000000003', '44000000-0000-4000-8000-000000000001', 'ceo_to_specialist', 'Tenant B objective', '{"private":true}');

select is((select count(*)::integer from pg_class where relnamespace = 'public'::regnamespace and relrowsecurity and relname in ('commercial_research_outputs','agent_task_handoffs','content_outputs','leads','opportunities','sales_objections','lead_activities','commercial_events')), 8, 'RLS is enabled on every Batch 3 tenant table');
select is((select count(distinct tablename)::integer from pg_policies where schemaname = 'public' and tablename in ('commercial_research_outputs','agent_task_handoffs','content_outputs','leads','opportunities','sales_objections','lead_activities','commercial_events')), 8, 'Every Batch 3 tenant table has an explicit RLS policy');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*)::integer from public.agent_conversations where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B conversations');
select is((select count(*)::integer from public.agent_tasks where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B tasks');
select is((select count(*)::integer from public.agent_runs where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B runs');
select is((select count(*)::integer from public.agent_messages where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B messages');
select is((select count(*)::integer from public.agent_message_sources where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B message sources');
select is((select count(*)::integer from public.leads where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B leads');
select is((select count(*)::integer from public.content_outputs where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B content outputs');
select is((select count(*)::integer from public.opportunities where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B opportunities');
select is((select count(*)::integer from public.sales_objections where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B objections');
select is((select count(*)::integer from public.agent_task_handoffs where organization_id = '00000000-0000-4000-8000-000000000002'), 0, 'Tenant A cannot read Tenant B task handoffs');
select ok(private.test_raises($q$insert into public.agent_tasks (organization_id, conversation_id, requested_by_user_id, assigned_agent_id, title, instructions) values ('00000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '44000000-0000-4000-8000-000000000001', 'Cross tenant', 'Denied')$q$, '23503'), 'Composite foreign key blocks a cross-tenant assigned agent');

reset role;
select ok(private.test_raises($q$insert into public.content_outputs (organization_id, task_id, run_id, created_by_agent_id, output_type, title, body) values ('00000000-0000-4000-8000-000000000001', '61000000-0000-4000-8000-000000000002', '62000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000003', 'brief', 'Cross tenant', '{}')$q$, '23503'), 'Composite foreign keys block Tenant B Research or run context from Tenant A content');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select ok(private.test_raises($q$insert into public.agent_conversations (organization_id, created_by_user_id, title) values ('00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003', 'Viewer denied')$q$, '42501'), 'Viewer cannot execute the CEO runtime');
select is(public.can_execute_agents('00000000-0000-4000-8000-000000000001'), false, 'Viewer cannot mint an agent execution session');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is(public.can_execute_agents('00000000-0000-4000-8000-000000000001'), true, 'Operator can execute governed agents');
select ok(not private.test_raises($q$insert into public.agent_conversations (organization_id, created_by_user_id, title) values ('00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Operator command')$q$, '42501'), 'Operator can create a governed conversation');
select ok(not private.test_raises($q$insert into public.shared_memories (organization_id, memory_type, truth_classification, title, content, review_status, created_by_actor_type, created_by_agent_id) values ('00000000-0000-4000-8000-000000000001', 'research_finding', 'inference', 'Research proposal', 'Requires review', 'pending_review', 'agent', '40000000-0000-4000-8000-000000000004')$q$, '42501'), 'Operator runtime can persist an agent memory proposal for review');

reset role;
select ok(private.test_raises($q$update public.agent_tasks set status = 'completed' where id = '61000000-0000-4000-8000-000000000001'$q$, '23514'), 'Task state constraint blocks terminal status without completion time');
select ok(private.test_raises($q$insert into public.shared_memories (organization_id, memory_type, truth_classification, title, content, review_status, created_by_actor_type, created_by_agent_id, reviewed_by_user_id, reviewed_at) values ('00000000-0000-4000-8000-000000000001', 'research_finding', 'fact', 'Silent fact', 'Must remain pending', 'accepted', 'agent', '40000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', now())$q$, '42501'), 'Research factual memory cannot be silently accepted');

select * from finish();
rollback;
