"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getOrganizationContext } from "@/lib/auth/context";
import type { Database } from "@/types/database";

export async function createMemoryAction(formData: FormData) {
  const { current, supabase, userId } = await getOrganizationContext();
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const truthClassification = String(formData.get("truth_classification") ?? "fact") as Database["public"]["Enums"]["memory_truth_classification"];
  const sensitivity = String(formData.get("sensitivity") ?? "internal") as Database["public"]["Enums"]["data_sensitivity"];
  const sourceUri = String(formData.get("source_uri") ?? "").trim() || null;
  const documentId = String(formData.get("document_id") ?? "").trim() || null;
  const ventureId = String(formData.get("venture_id") ?? "").trim() || null;
  const confidenceValue = String(formData.get("confidence") ?? "").trim();
  const confidence = confidenceValue ? Number(confidenceValue) : null;

  if (!title || !content || (confidence !== null && (confidence < 0 || confidence > 1))) {
    redirect("/memory?error=invalid-memory");
  }

  const { data: memory, error: memoryError } = await supabase
    .from("shared_memories")
    .insert({
      confidence: ["fact", "inference"].includes(truthClassification) ? confidence : null,
      content,
      created_by_actor_type: "human",
      created_by_user_id: userId,
      department: String(formData.get("department") ?? "").trim() || null,
      importance: Number(formData.get("importance") ?? 0.5),
      memory_type: String(formData.get("memory_type") ?? "insight").trim() || "insight",
      organization_id: current.id,
      review_status: "pending_review",
      sensitivity,
      title,
      truth_classification: truthClassification,
      venture_id: ventureId,
    })
    .select("id")
    .single();

  if (memoryError || !memory) {
    redirect("/memory?error=memory-denied");
  }

  const { error: sourceError } = await supabase.from("memory_sources").insert({
    added_by_actor_type: "human",
    added_by_user_id: userId,
    document_id: documentId,
    memory_id: memory.id,
    organization_id: current.id,
    source_type: documentId ? "document" : sourceUri ? "url" : "human",
    source_uri: sourceUri,
  });

  if (sourceError) {
    redirect("/memory?error=source-denied");
  }

  revalidatePath("/memory");
  redirect("/memory?created=1");
}

export async function reviewMemoryAction(formData: FormData) {
  const { supabase } = await getOrganizationContext();
  const memoryId = String(formData.get("memory_id") ?? "");
  const decision = String(formData.get("decision") ?? "") as "accepted" | "rejected";
  const rejectionReason = String(formData.get("rejection_reason") ?? "").trim() || null;

  const { data, error } = await supabase.rpc("review_memory", {
    p_decision: decision,
    p_memory_id: memoryId,
    p_rejection_reason: rejectionReason ?? undefined,
  });

  if (error || !data?.length) {
    redirect("/memory?error=review-denied");
  }

  revalidatePath("/memory");
  redirect("/memory?reviewed=1");
}
