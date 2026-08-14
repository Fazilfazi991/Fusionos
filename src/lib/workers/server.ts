import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { ApiError } from "@/lib/auth/api-context";

export function workerTokenHash(token: string) { return createHash("sha256").update(token, "utf8").digest("hex"); }

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) throw new Error("WORKER_SERVER_CONFIG_MISSING");
  return createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function authenticateWorker(request: Request) {
  const authorization = request.headers.get("authorization");
  const workerId = request.headers.get("x-fusion-worker-id");
  if (!authorization?.startsWith("Bearer ") || !workerId) throw new ApiError(401, "WORKER_UNAUTHENTICATED", "Worker credentials are required.");
  const tokenHash = workerTokenHash(authorization.slice(7));
  const client = admin();
  const { data: worker, error } = await client.from("workers").select("id,organization_id,token_hash,status,disabled_at").eq("id", workerId).maybeSingle();
  if (error || !worker || worker.status === "disabled" || worker.disabled_at) throw new ApiError(403, "WORKER_DENIED", "Worker access was denied.");
  const actual = Buffer.from(worker.token_hash, "hex"); const expected = Buffer.from(tokenHash, "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new ApiError(403, "WORKER_DENIED", "Worker access was denied.");
  return { client, worker: worker as { id: string; organization_id: string } };
}

export async function readWorkerBody(request: Request) {
  try { return await request.json() as Record<string, unknown>; } catch { throw new ApiError(400, "INVALID_WORKER_PAYLOAD", "The worker request body must be JSON."); }
}

export function safeText(value: unknown, maximum = 256) { return typeof value === "string" && value.length <= maximum ? value : null; }
