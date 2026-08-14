import { apiErrorResponse } from "@/lib/auth/api-context";
import { authenticateWorker, readWorkerBody, safeText } from "@/lib/workers/server";

export async function POST(request: Request) {
  try {
    const { client, worker } = await authenticateWorker(request); const body = await readWorkerBody(request);
    const ramMb = typeof body.ramMb === "number" && Number.isInteger(body.ramMb) && body.ramMb > 0 ? body.ramMb : null;
    const updates = { hostname: safeText(body.hostname), operating_system: safeText(body.operatingSystem), architecture: safeText(body.architecture), cpu: safeText(body.cpu), ram_mb: ramMb, last_heartbeat_at: new Date().toISOString(), status: "online" };
    const { error } = await client.from("workers").update(updates).eq("id", worker.id).eq("organization_id", worker.organization_id); if (error) throw new Error("WORKER_REGISTRATION_FAILED");
    const capabilities = Array.isArray(body.capabilities) ? body.capabilities : [];
    for (const item of capabilities.slice(0, 20)) { if (!item || typeof item !== "object") continue; const capability = safeText((item as Record<string, unknown>).capability, 64); if (!capability || !/^[a-z][a-z0-9_]{1,63}$/.test(capability)) continue; await client.from("worker_capabilities").upsert({ organization_id: worker.organization_id, worker_id: worker.id, capability, version: safeText((item as Record<string, unknown>).version, 128), enabled: true, detected_at: new Date().toISOString() }, { onConflict: "organization_id,worker_id,capability" }); }
    return Response.json({ ok: true });
  } catch (error) { return apiErrorResponse(error); }
}
