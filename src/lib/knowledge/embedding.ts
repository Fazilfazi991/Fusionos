import "server-only";

import { getEmbeddingConfiguration } from "@/config/embedding";
import { hashContent } from "@/lib/knowledge/hash";
import { getOpenAiClient } from "@/lib/openai";

export async function embedContent(content: string) {
  const normalizedContent = content.trim();

  if (!normalizedContent) {
    throw new Error("Cannot embed empty content.");
  }

  const { dimensions, model } = getEmbeddingConfiguration();
  const response = await getOpenAiClient().embeddings.create({
    dimensions,
    input: normalizedContent,
    model,
  });

  const embedding = response.data[0]?.embedding;

  if (!embedding || embedding.length !== dimensions) {
    throw new Error("Embedding provider returned an unexpected vector shape.");
  }

  return {
    contentHash: hashContent(normalizedContent),
    dimensions,
    embedding,
    model,
  };
}
