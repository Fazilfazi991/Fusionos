# Batch 1 handoff

Status: implementation complete at source level; local database acceptance blocked by missing Docker/Podman. Do not begin Batch 2 or treat Batch 1 as security-complete until the database gate below passes.

## Git baseline

- Starting commit: `89ce066974319a9ef6511bab02906b114a711e6d` (`chore: bootstrap Fusion AI OS architecture`)
- Branch: `main`
- No Git remotes are configured.
- The ending implementation commit is recorded in the final task report/Git history.

## Migrations

- `20260814080939_tenant_foundation.sql`
- `20260814081051_authorization_and_governance.sql`
- `20260814081059_storage_and_retrieval.sql`

They create 14 exposed Batch 1 tables, 12 enums, composite tenant foreign keys, indexes for every authorization/filter relationship, generated full-text vectors, pgvector support without an extension version pin, three permission helpers, memory governance/provenance triggers, generic tenant audit triggers, a private semantic search function with a public invoker wrapper, a public memory-review function, and three private-bucket Storage policies.

## Tenant and seed details

Local fixtures only:

- Fusion Ventures: `00000000-0000-4000-8000-000000000001`
- Tenant B Test Company: `00000000-0000-4000-8000-000000000002`
- Fusion roles: Owner, Admin, Operator, Viewer
- Fusion agents: CEO, Sales, CMO, Research, Data Analyst
- Agent configurations are identity placeholders, version 1, with retrieval/execution disabled.
- Local accounts: `owner@fusion.local`, `operator@fusion.local`, `viewer@fusion.local`, `owner@tenant-b.local`
- Local-only shared password: `LocalOnly!123`

Public signup is disabled. These fixtures are intentionally non-production and must never be pushed to a hosted production database.

## Memory governance

- Truth classifications: fact, inference, opinion, recommendation.
- Review states: pending_review, accepted, rejected.
- Sensitivity: public, internal, confidential, restricted; default internal.
- Actor types: human, agent, system, with mutually exclusive user/agent identifiers.
- Creator and tenant attribution become immutable after insert.
- Agent-authored facts are rejected unless initially pending review.
- Accepted/rejected transitions require `memory.review`; reviewer/timestamp are assigned from validated `auth.uid()`.
- A deferred constraint prevents accepted facts from committing without at least one `memory_sources` row.
- Pending memory is visible only to its creator or a reviewer/manager, subject to sensitivity.
- Documents are archived rather than destructively deleted through the application.

## Semantic retrieval

`private.search_knowledge` is `SECURITY DEFINER` only because it must produce a complete audit record while applying one controlled retrieval query. It is in the unexposed `private` schema, has an empty search path, validates `auth.uid()`, permission, venture ownership, vector dimensions, similarity range, sensitivity, freshness hash, and organization before ranking. `public.search_knowledge` is a security-invoker wrapper granted only to `authenticated`.

Results include chunk ID, document ID/title, venture ID, content, sensitivity, similarity, content hash, embedding model, and embedding dimensions. The function does not generate answers. HNSW is intentionally deferred until representative corpus/query plans justify its write/storage cost.

## Storage

- Bucket: `organization-knowledge`, private, 50 MiB maximum.
- Allowed seed MIME types: PDF, plain text, Markdown, CSV, and DOCX.
- Object path: `<organization-uuid>/<generated-id>-<safe-filename>`.
- Insert/update require `knowledge.manage` for the organization extracted from the path.
- Read/list requires a non-archived document row matching bucket/path plus sensitivity-aware `knowledge.read`.
- There is no authenticated delete policy in Batch 1.

## Application routes

- `/login`: email/password sign-in only.
- `/workspace`: authenticated organization selector and counts.
- `/knowledge`: document registration/upload, metadata list, optional text chunk/embedding, and archive action.
- `/memory`: sourced manual memory creation and pending review actions.
- `/search`: accepted-memory full-text search and optional semantic chunk search.

Organization cookies are preferences only. The selected ID must appear in an RLS-filtered organization query before it is stored or used.

## Test matrix

`supabase/tests/tenant_isolation.test.sql` defines 46 assertions covering:

- RLS enabled and policies present for all exposed Batch 1 tables.
- Tenant A cannot select Tenant B rows in every tenant table.
- Cross-tenant insert/update/delete denial.
- Viewer and Operator capability boundaries.
- Memory review authorization and agent-fact governance.
- Public/internal/confidential/restricted visibility.
- Privileged-SQL cross-tenant chunk/document, configuration/agent, and memory/source constraints.
- Semantic search tenant and sensitivity isolation.
- Storage create/read/list/overwrite namespace isolation.
- Audit forgery/update denial.
- Accepted-fact provenance and anonymous grant denial.

The SQL migration, seed, and test files pass PostgreSQL syntax parsing. They have not executed because `supabase start` reports `docker: command not found (podman also not found)`. Required acceptance commands after installing a runtime:

```bash
npx supabase start
npx supabase db reset
npx supabase test db --local supabase/tests
npx supabase db lint --local
npx supabase gen types --local --lang=typescript > src/types/database.ts
npm run check
```

Review generated types before replacing the checked-in migration-aligned type file. Run database/security advisors and fix all findings.

## Verification completed

- TypeScript: pass
- ESLint with zero warnings: pass
- Vitest: 2 files, 4 tests pass
- Next.js production build: pass
- npm audit: zero known vulnerabilities
- PostgreSQL syntax parse: pass for all migration/seed/test SQL
- Secret scan: pending final handoff run
- Local migrations/RLS/Storage/pgTAP/advisors: blocked by missing container runtime

## Security findings

- Blocking environment issue: no Docker/Podman, so database acceptance is unverified.
- Pending memory visibility was tightened during review so Viewer cannot read unaccepted organizational assertions.
- No service-role client exists in application code; semantic retrieval uses caller identity and a narrowly scoped private function.
- No real credentials or hosted project reference were introduced.
- `src/types/database.ts` is migration-aligned but must be regenerated from the running local schema before Batch 1 acceptance.

## Deviations from Batch 0 architecture

- No material architectural deviation. `shared_memories` remains the canonical table name from Batch 0 rather than shortening it to `memories`.
- UUID v4 remains the V1 identifier choice because extension availability was not validated against a running local database.
- HNSW remains deferred as planned.
- Direct human-created memory begins pending review in the UI, even though authorized reviewers can accept sourced human facts immediately in a transaction. This keeps the two-step manual interface unambiguous.

## Exact proposed Batch 2 scope

Only after Batch 1 database acceptance:

1. Add agent tasks, immutable configuration snapshots, runs, messages, cancellation, and usage/cost metrics.
2. Implement a server-only OpenAI Responses adapter with budgets, timeouts, redaction, and evaluation fixtures.
3. Give the Research Agent read-only, permission-filtered memory retrieval and structured proposed-memory output.
4. Require human review for all Research factual claims; preserve citations, model/config version, and originating run.
5. Add CEO read/recommend/delegate behavior limited to internal tasks, with no external side effects.
6. Add prompt-injection tests, run reproducibility tests, tenant isolation for every new table/RPC, and audit reads/writes.

Do not add external integrations, autonomous schedules, tool execution, workflows, outbound communication, or other agents' business automation in Batch 2.
