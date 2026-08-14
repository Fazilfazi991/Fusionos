import "server-only";

import OpenAI from "openai";

import { getServerEnvironment } from "@/config/env";

let client: OpenAI | undefined;

export function getOpenAiClient(): OpenAI {
  if (!client) {
    client = new OpenAI({ apiKey: getServerEnvironment().openAiApiKey });
  }

  return client;
}
