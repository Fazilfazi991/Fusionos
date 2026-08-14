import "server-only";

import OpenAI from "openai";

let client: OpenAI | undefined;

export function getOpenAiClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENAI_API_KEY?.trim();

    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required for embedding operations.");
    }

    client = new OpenAI({ apiKey });
  }

  return client;
}
