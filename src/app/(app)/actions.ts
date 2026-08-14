"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ORGANIZATION_COOKIE, requireUser } from "@/lib/auth/context";

export async function selectOrganizationAction(formData: FormData) {
  const organizationId = String(formData.get("organization_id") ?? "");
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("organizations")
    .select("id")
    .eq("id", organizationId)
    .eq("status", "active")
    .maybeSingle();

  if (!data) {
    redirect("/workspace?error=organization-denied");
  }

  const cookieStore = await cookies();
  cookieStore.set(ORGANIZATION_COOKIE, data.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  redirect("/workspace");
}
