import { apiErrorResponse } from "@/lib/auth/api-context";
import { authenticateWorker } from "@/lib/workers/server";
export async function POST(request: Request) { try { const { client, worker } = await authenticateWorker(request); const { error } = await client.from("workers").update({ last_heartbeat_at: new Date().toISOString(), status: "online" }).eq("id", worker.id).eq("organization_id", worker.organization_id); if (error) throw new Error("HEARTBEAT_FAILED"); return Response.json({ ok: true }); } catch (error) { return apiErrorResponse(error); } }
