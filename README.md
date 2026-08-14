# Fusion AI OS

Tenant, authorization, knowledge, and governed-memory foundation for Fusion Ventures' multi-tenant AI Business Operating System. Batch 1 remains local-only: it does **not** create or link a hosted Supabase project, run autonomous agents, connect external integrations, or deploy infrastructure.

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS
- Supabase PostgreSQL, Auth, Storage, and pgvector (planned in Batch 1+)
- OpenAI API through a server-only orchestrator (planned in Batch 2)
- Vercel and GitHub when deployment work is explicitly authorized

## Local setup

Prerequisites: Node.js 22+, npm, and Docker Desktop or Podman for the local Supabase stack.

```bash
npm install
copy .env.example .env.local
npx supabase start
npx supabase db reset
npm run dev
```

Use the local values printed by `supabase status` in `.env.local`. Do not place real secrets in `.env.example` or any committed file. Public signup is disabled; local-only login fixtures are defined in `supabase/seed.sql`.

## Quality gates

```bash
npm run typecheck
npm run lint
npm run test
npm run test:db
npm run build
# or all three
npm run check
```

## Documentation

- [Architecture](docs/architecture.md)
- [Proposed data model](docs/data-model.md)
- [Security and RLS](docs/security.md)
- [Phased development plan](docs/development-plan.md)
- [Batch 0 decisions](docs/decisions.md)
- [Batch 1 handoff](docs/batch-1-handoff.md)

## Current repository boundaries

Domain behavior belongs under `src/modules`; infrastructure adapters belong under `src/lib`; cross-domain types belong under `src/types`. Database changes are reviewed migrations under `supabase/migrations`, paired with tenant-isolation tests under `supabase/tests`. Frontend filtering, route middleware, organization cookies, and model prompts are never authorization boundaries.

## Batch 2 local worker

Workers communicate only with the Fusion AI OS HTTP server using a unique machine token; they have no Supabase credentials. Batch 2 supports only `ping`, `system_info`, and `echo_test`—never raw commands or executable paths. See [the Windows worker guide](apps/worker/README.md) for provisioning and LAN port guidance.

## Batch 1 routes

- `/login` — email/password authentication
- `/workspace` — authenticated organization context and summary
- `/knowledge` — document registration/upload, metadata, and archival
- `/memory` — manual sourced memory creation and review
- `/search` — accepted-memory full-text and governed semantic retrieval
