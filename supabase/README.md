# Supabase workspace

No Supabase project or production resource is created in Batch 0.

Batch 1 should initialize the CLI using the installed version's `--help`, create migrations through `supabase migration new`, and keep schema changes under `migrations/`. Add pgTAP or integration isolation tests under `tests/`. Before committing a migration, run it against a local database, run database advisors, inspect grants/RLS, generate application types, and prove two-tenant isolation.

Do not link a production project or place credentials/configuration secrets here.
