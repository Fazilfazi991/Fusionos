# Phased development plan

Each batch must end with typecheck, lint, tests appropriate to the change, and a production build. Security-sensitive database batches also require RLS/advisor review and explicit cross-tenant tests.

## Batch 1 — Tenant and memory foundation (implemented, database acceptance pending)

Build only the trustworthy substrate:

- initialize local Supabase configuration (no production project);
- migrate organizations, members, roles, permissions, role grants, member roles, ventures, agents, versioned agent configurations, knowledge documents/chunks, shared memories, and memory sources;
- enable `vector` without version pinning and select the embedding dimension only after confirming the embedding model;
- add composite tenant foreign keys, indexes, explicit grants, RLS, private helper functions where justified, and private Storage bucket policies;
- seed Fusion Ventures and the five agent definitions in local/test data only;
- implement Supabase browser/server clients using cookie-based SSR and a minimal sign-in, organization chooser, and authenticated shell;
- implement manual document metadata ingestion and manual memory CRUD/review—no autonomous agents yet;
- generate database TypeScript types;
- add pgTAP/integration tests proving isolation between two organizations and assertion/source validation.

Acceptance: two test tenants cannot cross-read/write/link/search; an authorized member can create a source-backed fact and a labeled inference; source provenance and creator attribution survive retrieval; no secret-key client reaches browser code.

Implementation is present in migrations, seed data, application routes, and pgTAP tests. Application checks pass. Database acceptance remains pending because the current machine lacks Docker/Podman and cannot start local Supabase.

## Proposed Batch 2 — First governed agent loop

- implement tasks, runs, messages, structured outputs, usage/cost tracking, and run cancellation;
- implement OpenAI server adapter and configuration snapshots;
- implement permission-filtered hybrid memory retrieval with audit reads;
- launch Research Agent first, producing proposed memories that require human review;
- add prompt-injection defenses, token budgets, timeouts, and evaluation fixtures;
- then add CEO read/recommend/delegate behavior without external side effects.

Before any Batch 2 implementation, finish the Batch 1 local gate: reset migrations/seeds, run all 46 database tests, run advisors, regenerate TypeScript database types from the running schema, and fix every finding.

Acceptance: a Research run has reproducible configuration/provenance, cannot access another tenant, cannot call ungranted tools, and can only propose—not silently canonize—facts.

## Batch 3 — Tool gateway and human approvals

- migrate tool catalog, agent tool grants, action requests, approvals, and executions;
- enforce low/medium/high risk and payload-bound approvals;
- add action inbox, reviewer separation, idempotent execution, redaction, and full audit chains;
- add one narrow, reversible internal tool before any external integration.

Acceptance: high-risk actions cannot execute without a distinct valid human approval; changing payload invalidates approval; every request/decision/execution is attributable.

## Batch 4 — Fusion go-to-market operating loop

- add stable sales/marketing/research entity views over the business entity/event spine;
- implement CMO, Sales, and Analyst configurations and purpose-built tools;
- connect research insight -> content/campaign -> opportunity -> revenue measurement -> CEO decision;
- validate the implementation-time objection example end to end;
- add dashboards for outcomes, confidence, freshness, and memory use.

Acceptance: one source-backed learning moves across authorized agents, creates governed work, and is measured against a business outcome without losing provenance.

## Batch 5 — Workflows and carefully chosen integrations

- implement versioned workflows/runs/steps and reliable retry semantics;
- integrate the single highest-value external system using encrypted credentials and least scopes;
- add notifications, failure recovery, rate limits, and retention jobs;
- introduce a queue only if actual workload/reliability measurements require it.

## Batch 6 — Commercial multi-tenant readiness

- tenant onboarding, templates, agent/tool configuration UI, usage limits, and exports;
- billing/entitlements if required;
- support/admin impersonation controls and customer-visible audit access;
- backup/restore drills, incident response, privacy deletion/export, residency/retention decisions;
- performance tests, security review, model evaluations, cost controls, and deployment runbooks.

Dedicated Supabase projects per enterprise tenant remain an optional topology after requirements justify the operational cost.
