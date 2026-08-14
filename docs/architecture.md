# Fusion AI OS architecture

Status: Updated for the Batch 1 local implementation. No hosted database or integration exists.

## Product boundary

Fusion AI OS is a multi-tenant business operating system, not a collection of unrelated chatbots. Fusion Ventures is the first organization, and every durable business record is scoped to one `organization_id`. The initial operating loop is:

1. Research produces source-backed market and prospect signals.
2. CMO turns authorized signals into positioning, content, and campaigns.
3. Sales manages opportunities and records objections and outcomes.
4. Analyst connects activities to qualified opportunities and revenue.
5. CEO evaluates evidence, records decisions, and delegates tasks.
6. Validated learnings return to shared memory for future authorized work.

## Safe V1 shape

Use a modular monolith: one Next.js application and one Supabase Postgres database. Keep user-facing reads on the normal authenticated Supabase client so RLS remains in force. Put agent orchestration, OpenAI calls, tool execution, integration tokens, and secret-key database access in server-only modules. Long agent jobs can begin as explicitly invoked server work; introduce a durable queue only when measured execution time or reliability requires it.

```text
Browser / React UI
  -> Next.js server boundary (auth, input validation, request context)
    -> Supabase Auth (identity)
    -> Postgres + RLS (tenant data, control plane, audit)
    -> Supabase Storage (tenant document objects)
    -> Agent orchestrator (server-only)
       -> Memory retrieval (authorized SQL/RPC + vector search)
       -> OpenAI Responses API
       -> Tool gateway (allowlist + risk + approval check)
       -> Structured outputs / tasks / proposed memories
       -> Append-only activity and audit events
```

## Major components

### Web application

The Next.js App Router hosts the management UI, server-rendered tenant context, route handlers, and server actions. Feature code belongs under `src/modules/<domain>`; reusable infrastructure belongs under `src/lib`. Browser modules never import server secrets or privileged clients.

### Identity, tenancy, and authorization

Supabase Auth owns human identities. `organization_members` maps `auth.users.id` to organizations. RBAC uses roles, permissions, role-permission grants, and member-role assignments rather than a single hard-coded role column. Resource-specific scope can later be added to a member-role assignment without replacing the model.

Postgres RLS is the primary tenant boundary. UI route guards improve experience but are not a security control. Organization context is derived from a row the user can access, never accepted as proof merely because the client supplied an ID.

### Agent control plane

`agents` represents an organization-specific installed agent; `agent_configurations` versions its prompt, model, limits, and retrieval policy. Tasks are durable units of intent. Runs are immutable execution attempts. Messages contain the run transcript and tool-call envelopes.

The tool gateway resolves effective permission from the agent's explicit grants, validates organization and venture scope, classifies the requested action, checks approval requirements, executes with a narrowly scoped server function, and records request/result audit events. Model output is never treated as authorization.

### Shared organizational memory

Shared memory is a governed knowledge layer. `shared_memories` contains the human-readable assertion and classification; `memory_sources` links every claim to documents, events, messages, runs, users, or external URLs. Document text is stored in `knowledge_documents` and `knowledge_chunks`; embeddings live only on chunks.

Facts require source provenance. Inferences, opinions, and recommendations are explicitly labeled and cannot silently become facts. An agent can propose a memory from structured output; a policy determines whether it is accepted automatically, reviewed, or rejected. Authorized agents retrieve memory through an organization-scoped service that applies venture, department, sensitivity, expiry, and confidence filters before hybrid search.

Batch 1 implements this as `shared_memories`, `memory_sources`, `knowledge_documents`, and `knowledge_chunks`. Accepted facts are protected by a deferred database constraint requiring provenance. Agent-authored facts must begin `pending_review`; actor identity and tenant attribution are immutable. Embeddings are stored only on chunks with their model, dimensions, canonical content hash, and embedded-content hash.

### Work and governance

`decisions` records executive conclusions and their supporting evidence. `action_requests` represents a proposed side effect. `approvals` captures human decisions independently from action execution. `workflows` and `workflow_runs` model repeatable orchestration. Business entities/events form a flexible operational event spine for leads, companies, opportunities, campaigns, and measurements while dedicated domain tables can be added when behavior stabilizes.

### Observability and audit

Activity logs are user-facing timeline events. Audit logs are security/compliance records and should be append-only to application roles. Important reads are logged by the server-side retrieval/tool boundary, including actor, tenant, purpose, resource, run, and correlation ID. All writes carry the initiating actor and, when applicable, agent run, approval, and execution identifiers.

## Primary data flow

1. The server verifies the Supabase session and selected organization membership.
2. A user or workflow creates an `agent_task` with tenant, venture, objective, and creator attribution.
3. The orchestrator snapshots the active agent configuration and creates an `agent_run`.
4. The memory service performs permission-filtered retrieval and writes audit read events.
5. The model receives the task, approved context, and only the schemas of tools granted to that agent.
6. Tool requests pass through risk classification and policy checks. High-risk work always creates an action request and waits for human approval.
7. Structured output is persisted as messages, recommendations, business events, or proposed memories with provenance.
8. A memory acceptance policy validates assertion type, sources, confidence, sensitivity, and expiry before making it retrievable.
9. Outcomes feed business events and analytics, closing the learning loop.

## Batch 1 request flow

1. The Next.js Proxy refreshes Supabase cookies and validates JWT claims with `getClaims()`.
2. The authenticated layout queries organizations through RLS. The organization cookie is only a preference; it is accepted only if the RLS-filtered query returns that organization.
3. Knowledge and memory server actions use the caller-scoped SSR client. They never use a secret/service-role client.
4. Document uploads use `organization-knowledge/<organization-id>/...`; Storage RLS independently verifies `knowledge.manage` for that path.
5. Semantic search embeds a query server-side and calls the tenant-scoped `search_knowledge` RPC. The private definer function revalidates identity, permission, venture, sensitivity, embedding shape, and result count before filtering by organization and ranking.
6. Retrieval returns chunk/document/provenance identifiers and writes an audit event. It does not generate an AI answer.

## Repository structure

```text
docs/                  Architecture, data model, security, and roadmap
supabase/migrations/   Ordered, reviewed database migrations (Batch 1)
supabase/tests/        pgTAP/RLS isolation tests (Batch 1)
src/app/               Next.js routes, layouts, and route handlers
src/config/            Typed environment and application configuration
src/lib/               Server/client infrastructure adapters
src/modules/           Domain modules with explicit boundaries
src/types/             Cross-domain contracts only
```

## Deployment topology later

Start with one Vercel project and one Supabase project hosting many logically isolated organizations. This keeps operations understandable while preserving tenant portability through `organization_id`. Enterprise requirements may later justify a dedicated Supabase project per customer; application domain boundaries and organization-scoped exports should make that a deployment choice, not a rewrite.

## Deliberately deferred

- Autonomous recurring agents, queue infrastructure, and parallel distributed workers.
- Live CRM/email/calendar integrations and token storage.
- Billing, tenant provisioning automation, and per-tenant infrastructure.
- Final embedding model and ANN index tuning before representative data exists.
- A generic workflow DSL before the initial Fusion loop is proven.
