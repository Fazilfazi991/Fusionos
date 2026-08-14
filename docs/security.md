# Security, RLS, and audit model

## Trust boundaries

- The browser and all model-generated text/tool arguments are untrusted.
- Supabase Auth proves human identity; membership and permissions in Postgres authorize access.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is browser-safe only because RLS and grants restrict it.
- `SUPABASE_SECRET_KEY`, OpenAI keys, integration credentials, and encryption keys are server-only. A privileged Supabase client must never be imported into a Client Component.
- Service/secret-role access bypasses RLS and is restricted to narrow server functions that re-check actor, organization, permission, and purpose and emit audit records.

## RLS baseline

1. Enable and force RLS on every tenant-owned table in exposed schemas.
2. Deny by default; no policy means no access.
3. Policies target `authenticated` and pair that role with an active membership/permission predicate. `TO authenticated` alone is not authorization.
4. Use `(select auth.uid())` so the identity function is evaluated once, and index `organization_members(user_id, organization_id)` plus every policy/filter column.
5. Create separate select/insert/update/delete policies. Update policies require both `using` and `with check`, plus a select policy.
6. Never use user-editable `user_metadata` for authorization. Database membership is canonical; app metadata may be a cache but JWT claims can be stale.
7. Use composite tenant foreign keys to prevent cross-organization references even when a privileged path writes data.
8. Views exposed to users must use `security_invoker = true`. Privileged functions live in an unexposed schema, set `search_path = ''`, validate `auth.uid()`, and have execute privileges explicitly revoked/granted.
9. Explicitly grant only required tables/functions to `authenticated`. Current Supabase defaults no longer guarantee that newly created public tables are exposed to the Data API. Grant and RLS are separate controls.
10. Storage buckets are private. Object keys start with immutable organization ID; storage policies verify active membership and document-level permission. Upsert needs select, insert, and update policies.

Illustrative membership predicate (the migration may factor this into a carefully reviewed private helper):

```sql
exists (
  select 1
  from public.organization_members member
  where member.organization_id = target.organization_id
    and member.user_id = (select auth.uid())
    and member.status = 'active'
)
```

RLS tests must create two organizations and prove that a member, admin, agent service path, and unauthenticated client cannot read, insert, update, delete, link, search, or subscribe across the boundary. Test guessed IDs, cross-tenant foreign keys, vector-search RPCs, views, Storage paths, and Realtime if enabled.

Batch 1 explicitly grants authenticated access table by table and grants no Batch 1 public-table privileges to `anon`. All 14 exposed tables have RLS enabled. The global `permissions` catalog has an authenticated read-only policy; every tenant-owned table uses membership/permission predicates. The private helper schema is not exposed through the Data API.

## Final Batch 1 RBAC

| Permission | Owner | Admin | Operator | Viewer |
| --- | :---: | :---: | :---: | :---: |
| `organization.read` | ✓ | ✓ | ✓ | ✓ |
| `organization.manage` | ✓ |  |  |  |
| `members.read` | ✓ | ✓ | ✓ |  |
| `members.manage` | ✓ | ✓ |  |  |
| `ventures.read` | ✓ | ✓ | ✓ | ✓ |
| `ventures.manage` | ✓ | ✓ | ✓ |  |
| `agents.read` | ✓ | ✓ | ✓ | ✓ |
| `agents.manage` | ✓ | ✓ |  |  |
| `knowledge.read` | ✓ | ✓ | ✓ | ✓ |
| `knowledge.read_confidential` | ✓ | ✓ | ✓ |  |
| `knowledge.read_restricted` | ✓ | ✓ |  |  |
| `knowledge.manage` | ✓ | ✓ | ✓ |  |
| `memory.read` | ✓ | ✓ | ✓ | ✓ |
| `memory.read_confidential` | ✓ | ✓ | ✓ |  |
| `memory.read_restricted` | ✓ | ✓ |  |  |
| `memory.create` | ✓ | ✓ | ✓ |  |
| `memory.review` | ✓ | ✓ |  |  |
| `memory.manage` | ✓ | ✓ |  |  |
| `audit.read` | ✓ | ✓ |  |  |

Pending memories are visible only to their human creator or members with `memory.review`/`memory.manage`, subject to sensitivity permission. Accepted memories follow normal memory-read sensitivity rules.

## Agent authorization

Agents are principals with delegated capabilities, not database users with broad credentials. The orchestrator supplies only tools present in an active `agent_tool_grant`. Each tool has a fixed server-side executor and JSON input schema. Every invocation checks:

1. agent/run/task are active and in the same organization;
2. the grant covers the operation, venture, department, data sensitivity, and volume;
3. organization policy and system risk classification permit it;
4. an unexpired approval exists when required;
5. idempotency and rate/budget limits pass;
6. request and response are redacted and audited.

Database access is exposed as task-specific capabilities (for example `memory.search` or `sales.opportunity.update_stage`), never `execute_sql`. External APIs receive similarly narrow operations. Prompt instructions cannot grant permission.

## Approval policy

Low risk can auto-run only when an administrator explicitly enables it for that tool/grant. Medium risk defaults to approval and can be configured per tenant within system limits. High risk always requires a distinct active human approver; the requester/agent cannot approve its own action. Approval binds to a canonical payload hash, scope, and expiry so payload changes invalidate it. Execution records link the action, approval, executor, idempotency key, and result.

## Memory integrity and privacy

- Facts require provenance. Unsupported model output is stored as inference/opinion/recommendation, never fact.
- Source text, citation locator, source timestamp, creator, originating run, model/config version, and transformation chain are retained.
- Retrieval enforces organization, permission, venture/department, sensitivity, validity, and expiry before semantic ranking.
- Prompt-injection content inside documents is treated as data, not instruction. Tools are never enabled by retrieved text.
- Sensitive source text is minimized in model context; logs store redacted summaries/hashes where full payloads are unnecessary.
- Memories can be superseded while preserving history. Deletion/retention requests cascade through chunks, embeddings, derived memory, caches, and exports according to policy.

## Audit requirements

Log who or what read sensitive data; created, changed, accepted, rejected, or superseded memory; made a recommendation; requested an action; approved/rejected it; and executed it. Actor attribution supports user, agent+run, system service, and impersonating administrator. Include organization, resource, purpose, outcome, correlation/causation, timestamps, and policy/config version. Application roles receive insert-only access through a controlled function; they cannot update or delete audit records.

Batch 1 audit triggers record membership, role, permission-grant, role-assignment, document, and memory changes. The governed semantic retrieval function records retrieval purpose and scope. Authenticated roles have no audit insert/update/delete grants; Owner and Admin can read their own tenant audit rows. Supabase Auth's own logs remain the source for low-level login events.

## Operational assumptions

- No anonymous product access in V1.
- Human invitations verify email ownership and expire.
- Sessions are short enough for risk profile; sensitive operations revalidate current identity/membership rather than trusting stale claims.
- Secrets are rotated and production logs never contain raw tokens, prompts with secrets, or full third-party payloads by default.
- Backups, recovery objectives, residency, retention, legal hold, and customer export/deletion obligations must be chosen before production onboarding.

## Known Batch 1 verification constraint

The SQL files pass PostgreSQL parser validation, but local migration/RLS/Storage execution requires Docker Desktop or Podman. Neither runtime is installed in the current environment, so the 46-test pgTAP suite is checked in but not yet accepted as passing. Batch 1 must not be treated as security-complete until `supabase db reset`, `supabase test db`, and database advisors pass locally.
