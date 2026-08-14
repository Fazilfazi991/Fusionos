# Batch 0 decisions and open questions

## Locked by Batch 1

- Tenant creation is admin/onboarding-only; public self-service tenancy is disabled.
- Human roles are Owner, Admin, Operator, and Viewer. Executive/department labels belong to agents, not human RBAC.
- Sensitivity levels are public, internal, confidential, and restricted; organizational memory defaults to internal.
- Human-authored facts may be accepted only with provenance and review authority. Agent-authored facts always begin pending review.
- Embeddings default to `text-embedding-3-small` at 1536 dimensions, with centralized configuration and per-chunk model/dimension/hash metadata.
- V1 authentication is email/password without MFA. Signup is disabled in local configuration.
- No automated destructive retention exists in Batch 1; document and memory history favors archive semantics.
- Shared-database tenancy and local Supabase remain the only Batch 1 topology.

## Decisions

1. **Modular monolith first.** One Next.js/Vercel application and one Supabase project are the V1 unit. This minimizes operational surface while modules preserve future extraction paths.
2. **Logical multi-tenancy from the first migration.** All tenant data carries `organization_id`, with RLS and composite foreign keys. Fusion is seed data, not a special code path.
3. **Database authorization is canonical.** RBAC lives in membership/role/permission tables. JWT app metadata may optimize later but is not the canonical source because claims can be stale.
4. **Shared memory is governed data, not chat history.** Assertions, sources, chunks, and run messages are distinct. Facts and agent judgments remain distinguishable.
5. **Agent runs snapshot configuration.** Reproducing a result must not depend on whatever prompt/model is active later.
6. **Capability gateway, deny by default.** Agents see explicit tools, not raw SQL, integration tokens, or unrestricted API clients.
7. **Approval and execution are separate records.** High-risk actions always need human approval bound to the exact payload; medium defaults to approval; low only auto-runs under an explicit grant.
8. **One canonical source plus event spine.** Use flexible business entities/events initially, then introduce strongly typed domain tables when workflows stabilize.
9. **Embeddings are derived indexes.** Canonical text/provenance remain independent so models and embedding dimensions can change.
10. **No distributed infrastructure yet.** Add queues/workers only from measured reliability or latency needs.

## Tradeoffs

- Shared-database tenancy is cheaper and simpler than database-per-tenant, but requires exceptional RLS testing and disciplined privileged code.
- Flexible JSON attributes accelerate early learning but sacrifice some compile-time/schema guarantees; core identities, relationships, state, money, and permission fields remain typed columns.
- Audit of sensitive reads is most reliable through controlled server retrieval functions; direct browser table access should be limited where read-purpose auditing is required.
- Time-ordered UUIDs improve index locality, but extension availability must be confirmed locally before choosing them. UUID v4 is an acceptable V1 fallback; changing primary-key strategy later is expensive.
- HNSW improves large vector search but adds write/storage cost. Start without an ANN index until representative corpus/query plans justify it.

## Must decide before or during Batch 1

1. Organization onboarding: owner-created tenants, admin-created tenants, or invitation-only for the Fusion pilot?
2. Human RBAC: confirm initial roles and which permissions owners/admins may delegate.
3. Data classification: define public/internal/confidential/restricted and department visibility rules.
4. Embeddings: confirm provider/model, dimension, acceptable data processing region, and re-embedding policy.
5. Memory governance: which fact source types can auto-accept, if any, and who reviews proposed memories?
6. Retention: raw agent messages, uploaded documents, audit logs, expired memory, and deleted-tenant timelines.
7. Tenant topology promise: is shared infrastructure acceptable for initial external customers, and what conditions require a dedicated project?
8. Initial authentication: email magic link, password, Google/Microsoft SSO, and whether MFA is required for approvers.

These Batch 0 questions were resolved by the locked Batch 1 brief. Remaining implementation choices were made conservatively: Admin can manage members, ventures, agents, knowledge, memory review, and audit but cannot change organization/RBAC definitions; Operator can manage ventures and knowledge and create memory but cannot review memory or manage agents; Viewer is non-sensitive read-only.

## Must decide before external actions or production

- Exact actions in each risk class and approver separation-of-duty rules.
- First external integration, scopes, credential store, and incident revocation process.
- Legal/privacy terms, subprocessors, data residency, backup RPO/RTO, export/deletion, and customer audit access.
- Budget limits per organization/agent/run and who can override them.
- Production domain, email/SMTP, monitoring, support access, and incident ownership.
