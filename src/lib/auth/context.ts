import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export const ORGANIZATION_COOKIE = "fusion_organization_id";

export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || !userId) {
    redirect("/login");
  }

  const email = typeof data.claims.email === "string" ? data.claims.email : "Authenticated user";

  return { email, supabase, userId };
}

export async function getOrganizationContext() {
  const { email, supabase, userId } = await requireUser();
  const { data: organizations, error } = await supabase
    .from("organizations")
    .select("id,name,slug")
    .eq("status", "active")
    .order("name");

  if (error) {
    throw new Error(`Unable to load organizations: ${error.message}`);
  }

  if (!organizations.length) {
    redirect("/login?error=no-organization");
  }

  const cookieStore = await cookies();
  const requestedId = cookieStore.get(ORGANIZATION_COOKIE)?.value;
  const current =
    organizations.find((organization) => organization.id === requestedId) ??
    organizations[0];

  return { current, email, organizations, supabase, userId };
}
