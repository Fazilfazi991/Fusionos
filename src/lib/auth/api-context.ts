import "server-only";

import { cookies } from "next/headers";

import { ORGANIZATION_COOKIE } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
  }
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(request.url).host) {
    throw new ApiError(403, "INVALID_ORIGIN", "The request origin was not accepted.");
  }
}

export async function getApiOrganizationContext() {
  const supabase = await createClient();
  const { data: claims, error } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (error || !userId) throw new ApiError(401, "UNAUTHENTICATED", "Sign in is required.");

  const requestedId = (await cookies()).get(ORGANIZATION_COOKIE)?.value;
  let organization: { id: string; name: string } | null = null;
  if (requestedId) {
    const result = await supabase.from("organizations").select("id,name").eq("id", requestedId).eq("status", "active").maybeSingle();
    organization = result.data;
  } else {
    const result = await supabase.from("organizations").select("id,name").eq("status", "active").order("name").limit(1).maybeSingle();
    organization = result.data;
  }
  if (!organization) throw new ApiError(403, "ORGANIZATION_DENIED", "Organization access was denied.");
  return { organization, supabase, userId };
}

export function apiErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json({ error: error.code, message: error.message }, { status: error.status });
  }
  const code = error instanceof Error ? error.message : "COMMAND_FAILED";
  const safeCode = /^[A-Z0-9_]+$/.test(code) ? code : "COMMAND_FAILED";
  return Response.json({ error: safeCode, message: "The command could not be completed. The failed run was retained for review." }, { status: safeCode === "MODEL_TIMEOUT" ? 504 : 503 });
}
