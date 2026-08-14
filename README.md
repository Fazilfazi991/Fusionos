# Fusion AI OS

Production-oriented Batch 0 foundation for Fusion Ventures' multi-tenant AI Business Operating System. This repository currently contains the application shell and implementation-ready architecture. It does **not** create Supabase projects, connect production credentials, run agents, or deploy infrastructure.

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS
- Supabase PostgreSQL, Auth, Storage, and pgvector (planned in Batch 1+)
- OpenAI API through a server-only orchestrator (planned in Batch 2)
- Vercel and GitHub when deployment work is explicitly authorized

## Local setup

Prerequisites: Node.js 22+ and npm.

```bash
npm install
copy .env.example .env.local
npm run dev
```

The Batch 0 landing page does not require valid service credentials. Do not place real secrets in `.env.example` or any committed file.

## Quality gates

```bash
npm run typecheck
npm run lint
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

## Current repository boundaries

Domain behavior belongs under `src/modules`; infrastructure adapters belong under `src/lib`; cross-domain types belong under `src/types`. Database changes must be reviewed migrations under `supabase/migrations`, paired with tenant-isolation tests under `supabase/tests`. Frontend filtering, route middleware, and model prompts are never authorization boundaries.
