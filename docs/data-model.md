# Proposed database and domain model

This document now reflects the Batch 1 migration model. The implementation uses UUID v4 locally, lowercase snake_case, `timestamptz`, explicit check constraints, indexed foreign keys, and non-null `organization_id` on tenant-owned tables.

## Tenancy and RBAC

| Table | Purpose and key fields |
| --- | --- |
| `organizations` | Tenant root: `id`, `name`, `slug`, `status`, `settings`, timestamps. This table is the sole exception to owning itself. |
| `organization_members` | Human membership: `organization_id`, `user_id`, `status`, `joined_at`, inviter. Unique on organization/user. |
| `roles` | Organization-defined or system role: `organization_id`, `key`, `name`, `is_system`. |
| `permissions` | Platform permission catalog such as `memory.read` or `agent.run`; global, not tenant-owned. |
| `role_permissions` | Tenant grant joining a role and permission; includes `organization_id` to make tenant checks direct and auditable. |
| `member_roles` | Assigns roles to members with optional venture/department scope and expiry. |

Recommended initial human roles: owner, admin, executive, manager, contributor, reviewer, viewer. Permission checks should be capability-based; role names are configuration, not authorization code.

## Ventures and agents

| Table | Purpose and key fields |
| --- | --- |
| `ventures` | Project/venture/workspace: `organization_id`, `name`, `slug`, `status`, owner, strategy metadata. |
| `agents` | Installed organization agent: `organization_id`, optional `venture_id`, stable `agent_key`, name, department, status. |
| `agent_configurations` | Versioned configuration: agent, prompt/instructions, model, temperature/reasoning settings, retrieval policy, budgets, version, active flag. Never overwrite a config referenced by a run. |
| `agent_tasks` | Durable objective: venture, assigned agent, creator, priority, status, input, due date, parent task. |
| `agent_runs` | One task attempt: configuration snapshot/version, status, model/provider, token/cost/latency metrics, initiator, timestamps, error summary. |
| `agent_messages` | Ordered run transcript: role, content parts, structured output, tool call/result envelope, creator actor, sequence. Sensitive raw content may need retention limits. |

## Tool authorization and actions

| Table | Purpose and key fields |
| --- | --- |
| `tools` | Global tool catalog: stable key, description, input/output schema, default risk, executor key, active flag. No credentials. |
| `agent_tool_grants` | Explicit tenant grant: organization, agent, tool, allowed operations/scopes, maximum risk, constraints, expiry, grantor. Absence means deny. |
| `action_requests` | Proposed side effect: organization, venture, agent/run/tool, risk, payload hash and redacted summary, status, requester, required approval policy. |
| `approvals` | Human decision: organization, action request, approver, decision, reason, policy snapshot, decided_at. Keep approval separate from execution. |
| `action_executions` | Execution attempt: action, approval link, executor actor, idempotency key, status, sanitized request/result, timestamps. |

Risk policy:

- Low: read-only or safely reversible within defined scope; may eventually auto-run when a grant explicitly permits it.
- Medium: meaningful but bounded side effect; tenant policy can require approval. Default to approval until configured.
- High: external communication, money, contracts, destructive changes, sensitive exports, permission/security changes, or irreversible effects; human approval is mandatory and cannot be disabled.

Risk is computed from the catalog baseline plus operation, data sensitivity, destination, volume, and reversibility. An agent may raise risk but never lower the system result.

## Shared memory and knowledge

| Table | Purpose and key fields |
| --- | --- |
| `shared_memories` | Governed assertion: organization, optional venture, department, title/content, `assertion_type`, memory type, importance, confidence, sensitivity, status, creator actor, originating run, valid/observed timestamps, expiry, superseded link. |
| `memory_sources` | Provenance edge: organization, memory, source type, source table/id or URL, document/chunk/message/event link, citation locator/quote hash, observed_at, added_by. One memory may have many sources. |
| `knowledge_documents` | Source document metadata: organization, venture, storage object path, title, MIME type, checksum, source system, owner, processing status, retention/expiry, timestamps. Store files in organization-prefixed private buckets. |
| `knowledge_chunks` | Search unit: organization, document, venture, department, ordinal, text, token count, metadata, embedding model/version, `halfvec(1536)` or model-compatible vector, timestamps. |
| `memory_access_policies` | Deferred. Batch 1 uses role permissions and sensitivity-specific read capabilities rather than adding a second policy language. |

`assertion_type` is one of fact, inference, opinion, recommendation. Facts must have at least one acceptable source and source-backed language. Inferences and opinions must retain their originating facts/sources but remain visibly classified. `confidence` means evidential/model confidence; `importance` means business relevance. They are independent values between 0 and 1.

Embedding is an index, not the canonical memory. Changing embedding models creates a new embedding version and re-index operation, never a rewrite of source text. Begin with hybrid keyword/vector retrieval and add HNSW only after representative scale; include `organization_id` in retrieval filtering before ranking.

The Batch 1 vector column is `extensions.vector(1536)`, matching the locked `text-embedding-3-small` default. Application defaults are centralized in `src/config/embedding.ts`; each chunk persists `embedding_model`, `embedding_dimensions`, `content_hash`, and `embedded_content_hash`. Retrieval excludes embeddings whose embedded hash no longer matches canonical content.

## Business, decisions, and workflow

| Table | Purpose and key fields |
| --- | --- |
| `business_entities` | Flexible tenant entity registry: organization, venture, entity type, external key, canonical name, structured attributes, status. Initial types include company, contact, lead, opportunity, campaign, content_asset, competitor, market, pain_point. |
| `business_events` | Append-oriented event spine: organization, venture, entity, event type, occurred_at, source, actor, payload, correlation/causation IDs. Supports analytics without turning audit logs into business reporting. |
| `decisions` | Decision record: organization, venture, title/context, decision, rationale, status, owner, decider, supporting memory/event references, review date, timestamps. |
| `workflows` | Versioned workflow definition: organization, venture, key, trigger, steps/config, status, version, creator. |
| `workflow_runs` | Workflow execution: organization, workflow/version, trigger actor/event, status, input/output, correlation ID, timestamps. |
| `workflow_run_steps` | Per-step execution and retry state, linked agent run/action request, status, input/output, timestamps. |

## Integrations, notification, and audit

| Table | Purpose and key fields |
| --- | --- |
| `integrations` | Organization integration installation: provider, status, scopes, external account reference, configuration. Secrets are encrypted server-side or stored in a secrets manager; never readable by agents or browser clients. |
| `integration_credentials` | Server-only credential reference/version and rotation metadata. Prefer a vault reference over raw token columns and exclude this table from the public Data API. |
| `notifications` | In-app notification: organization, recipient user, type, title/body, resource reference, read_at, timestamps. |
| `activity_logs` | Human-facing timeline: organization, venture, actor, verb, object type/id, summary, metadata, occurred_at. |
| `audit_logs` | Append-only security trail: organization, actor type/id, impersonator, action, resource, purpose, outcome, request/run/correlation IDs, IP/user agent where relevant, redacted metadata, occurred_at. No update/delete for application roles. |

## Cross-tenant integrity

A plain foreign key on `venture_id` does not prove that the venture belongs to the row's organization. Tenant-owned relationships should use composite uniqueness on `(organization_id, id)` and composite foreign keys such as `(organization_id, venture_id) -> ventures(organization_id, id)`. Apply this pattern to agent, task, run, memory, document, workflow, integration, and business-entity relationships. Index every foreign key and common RLS/filter prefix, typically `(organization_id, ...)`.

Soft deletion is appropriate only where recovery or legal retention requires it. Operational/event/audit records should be immutable or terminal-state records, not casually deleted. Define explicit retention by data class rather than adding `deleted_at` everywhere.

## Implemented Batch 1 tables

`organizations`, `organization_members`, `permissions`, `roles`, `role_permissions`, `member_roles`, `ventures`, `agents`, `agent_configurations`, `knowledge_documents`, `knowledge_chunks`, `shared_memories`, `memory_sources`, and `audit_logs` are created by the three Batch 1 migrations. Tasks, runs, messages, tools, actions, workflows, integrations, notifications, business entities/events, and decisions remain deliberately deferred.
