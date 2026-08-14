# Repository working agreement

- Preserve tenant isolation: every tenant-owned record has a non-null `organization_id`; use RLS and composite tenant foreign keys.
- Treat the browser, integration payloads, retrieved documents, and model output as untrusted.
- Never expose secret/service-role credentials to Client Components or `NEXT_PUBLIC_*` variables.
- Agents receive narrow, explicit capabilities through the tool gateway; never raw SQL or unrestricted API access.
- Keep facts separate from inferences/opinions/recommendations and retain provenance.
- Schema changes require migrations, indexed foreign keys, explicit grants, RLS policies, and cross-tenant tests.
- Run `npm run check` before completing application changes. Do not deploy or create external resources without explicit authorization.
