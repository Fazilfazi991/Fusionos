"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getEmbeddingConfiguration } from "@/config/embedding";
import { getOrganizationContext } from "@/lib/auth/context";
import { embedContent } from "@/lib/knowledge/embedding";
import { hashContent } from "@/lib/knowledge/hash";
import type { Database } from "@/types/database";

const KNOWLEDGE_BUCKET = "organization-knowledge";
const MAX_FILE_BYTES = 50 * 1024 * 1024;

function safeFileName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "document";
}

export async function registerDocumentAction(formData: FormData) {
  const { current, supabase, userId } = await getOrganizationContext();
  const title = String(formData.get("title") ?? "").trim();
  const sourceUri = String(formData.get("source_uri") ?? "").trim() || null;
  const content = String(formData.get("content") ?? "").trim();
  const ventureId = String(formData.get("venture_id") ?? "").trim() || null;
  const sensitivity = String(formData.get("sensitivity") ?? "internal") as Database["public"]["Enums"]["data_sensitivity"];
  const file = formData.get("file");
  const hasFile = file instanceof File && file.size > 0;

  if (!title || (hasFile && file.size > MAX_FILE_BYTES)) {
    redirect("/knowledge?error=invalid-document");
  }

  const storagePath = hasFile
    ? `${current.id}/${randomUUID()}-${safeFileName(file.name)}`
    : null;

  const { data: document, error: documentError } = await supabase
    .from("knowledge_documents")
    .insert({
      created_by_user_id: userId,
      mime_type: hasFile ? file.type || "application/octet-stream" : "text/plain",
      organization_id: current.id,
      sensitivity,
      source_type: hasFile ? "upload" : sourceUri ? "url" : "manual",
      source_uri: sourceUri,
      status: hasFile ? "processing" : "registered",
      storage_bucket: hasFile ? KNOWLEDGE_BUCKET : null,
      storage_path: storagePath,
      title,
      venture_id: ventureId,
    })
    .select("id")
    .single();

  if (documentError || !document) {
    redirect("/knowledge?error=document-denied");
  }

  if (hasFile && storagePath) {
    const { error: uploadError } = await supabase.storage
      .from(KNOWLEDGE_BUCKET)
      .upload(storagePath, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      await supabase.from("knowledge_documents").update({ status: "failed" }).eq("id", document.id);
      redirect("/knowledge?error=upload-failed");
    }
  }

  if (content) {
    const contentHash = hashContent(content);
    const embeddingConfiguration = getEmbeddingConfiguration();
    let chunk: {
      embedding: string | null;
      embedded_content_hash: string | null;
      embedding_dimensions: number;
      embedding_model: string;
    } = {
      embedding: null,
      embedded_content_hash: null,
      embedding_dimensions: embeddingConfiguration.dimensions,
      embedding_model: embeddingConfiguration.model,
    };

    if (process.env.OPENAI_API_KEY) {
      const embedded = await embedContent(content);
      chunk = {
        embedding: JSON.stringify(embedded.embedding),
        embedded_content_hash: embedded.contentHash,
        embedding_dimensions: embedded.dimensions,
        embedding_model: embedded.model,
      };
    }

    const { error: chunkError } = await supabase.from("knowledge_chunks").insert({
      chunk_index: 0,
      content,
      content_hash: contentHash,
      document_id: document.id,
      organization_id: current.id,
      ...chunk,
    });

    await supabase
      .from("knowledge_documents")
      .update({ status: chunkError ? "failed" : "ready" })
      .eq("id", document.id);

    if (chunkError) {
      redirect("/knowledge?error=chunk-failed");
    }
  } else if (hasFile) {
    await supabase.from("knowledge_documents").update({ status: "registered" }).eq("id", document.id);
  }

  revalidatePath("/knowledge");
  redirect("/knowledge?created=1");
}

export async function archiveDocumentAction(formData: FormData) {
  const { supabase } = await getOrganizationContext();
  const documentId = String(formData.get("document_id") ?? "");
  await supabase
    .from("knowledge_documents")
    .update({ archived_at: new Date().toISOString(), status: "archived" })
    .eq("id", documentId);
  revalidatePath("/knowledge");
}
