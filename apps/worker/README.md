# Fusion AI OS Windows worker

This program executes only the Batch 2 allowlist: `ping`, `system_info`, and `echo_test`. It never accepts a shell command, executable path, browser task, or file upload from Fusion AI OS.

Provision a `workers` row locally first with a unique random token hashed as SHA-256 in `token_hash`. Copy the row UUID and the original token to Laptop 2; the original token is not stored in the database.

On Laptop 2, from the repository checkout:

```powershell
$env:FUSION_WORKER_API_URL = "http://192.168.x.x:3000"
$env:FUSION_WORKER_ID = "worker-row-uuid"
$env:FUSION_WORKER_TOKEN = "the-original-random-token"
npm run worker
```

Laptop 1 must expose only the Fusion AI OS HTTP port (normally `3000`) to the LAN. Do not expose local Supabase ports (`54321` or database ports) to workers, and do not change firewall rules automatically. For development, start Next bound to the LAN interface yourself if needed, e.g. `next dev --hostname 0.0.0.0`.
