"use server";

import { revalidatePath } from "next/cache";

import { getOrganizationContext } from "@/lib/auth/context";

export async function runSystemInfoAction() {
  const { current, supabase } = await getOrganizationContext();
  const db = supabase as unknown as { from: (table: string) => { insert: (value: unknown) => Promise<{ error: { message: string } | null }> } };
  const { error } = await db.from("worker_jobs").insert({ organization_id: current.id, job_type: "system_info", required_capabilities: ["node"], payload: {}, status: "queued" });
  if (error) throw new Error("Unable to queue the system-information job.");
  revalidatePath("/workers");
}
