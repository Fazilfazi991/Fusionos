# Repository working agreement

- Preserve tenant isolation: every tenant-owned record has a non-null `organization_id`; use RLS and composite tenant foreign keys.
- Treat the browser, integration payloads, retrieved documents, and model output as untrusted.
- Never expose secret/service-role credentials to Client Components or `NEXT_PUBLIC_*` variables.
- Agents receive narrow, explicit capabilities through the tool gateway; never raw SQL or unrestricted API access.
- Keep facts separate from inferences/opinions/recommendations and retain provenance.
- Schema changes require migrations, indexed foreign keys, explicit grants, RLS policies, and cross-tenant tests.
- Run `npm run check` before completing application changes. Do not deploy or create external resources without explicit authorization.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
