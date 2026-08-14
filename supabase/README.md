# Supabase workspace

This directory is local-only and is not linked to a hosted project.

```bash
npx supabase start
npx supabase db reset
npx supabase test db --local supabase/tests
npx supabase db lint --local
npx supabase gen types --local --lang=typescript > src/types/database.ts
```

Migrations:

1. `tenant_foundation` — extensions, enums, tables, constraints, indexes, and timestamp triggers.
2. `authorization_and_governance` — permission helpers, explicit grants, RLS, memory governance, provenance constraint, and audit triggers.
3. `storage_and_retrieval` — private Storage policies, semantic retrieval, audit logging, and memory review RPC.

`seed.sql` creates only local/test identities, Fusion Ventures, Tenant B, bounded RBAC grants, a Fusion AI OS venture, five inactive execution identities/configurations, and the private knowledge bucket. Never push this seed to production.

The pgTAP suite under `tests/` contains 46 assertions covering RLS, RBAC, sensitivity, cross-tenant foreign keys, semantic search, Storage namespaces, provenance, and audit immutability.

Docker Desktop or Podman is required. Do not link a production project or place credentials here.
