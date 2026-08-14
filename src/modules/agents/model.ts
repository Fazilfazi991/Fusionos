import "server-only";

import type { Response as OpenAIResponse } from "openai/resources/responses/responses";

import { getOpenAiClient } from "@/lib/openai";

import { buildCeoInput, buildResearchInput, buildSpecialistInput, buildSynthesisInput, CEO_POLICY, CEO_RESPONSE_SCHEMA, CMO_POLICY, CMO_RESPONSE_SCHEMA, RESEARCH_POLICY, RESEARCH_RESPONSE_SCHEMA, SALES_POLICY, SALES_RESPONSE_SCHEMA } from "./prompts";
import type { CeoAnswer, CmoAnswer, GroundingContext, GroundingSource, ModelResult, ResearchAnswer, SalesAnswer } from "./runtime-types";

type ResponseLike = OpenAIResponse;

function usageOf(response: ResponseLike) {
  return {
    inputTokens: response.usage?.input_tokens ?? 0,
    outputTokens: response.usage?.output_tokens ?? 0,
    totalTokens: response.usage?.total_tokens ?? 0,
  };
}

function parseJson<T>(response: ResponseLike): T {
  if (!response.output_text) {
    throw new Error("MODEL_EMPTY_RESPONSE");
  }
  return JSON.parse(response.output_text) as T;
}

function webSourcesOf(response: ResponseLike): GroundingSource[] {
  const urls = new Set<string>();
  for (const item of response.output) {
    if (item.type !== "web_search_call" || item.action.type !== "search") continue;
    for (const source of item.action.sources ?? []) urls.add(source.url);
  }
  return [...urls].map((url) => ({ title: new URL(url).hostname, url }));
}

async function withTimeout<T>(operation: (signal: AbortSignal) => Promise<T>, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await operation(controller.signal);
  } catch (error) {
    if (controller.signal.aborted) throw new Error("MODEL_TIMEOUT");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function askCeo(args: { command: string; context: GroundingContext; model: string; maxOutputTokens: number; timeoutMs: number; research?: ResearchAnswer }): Promise<ModelResult<CeoAnswer>> {
  const response = await withTimeout(
    (signal) => getOpenAiClient().responses.create({
      model: args.model,
      instructions: CEO_POLICY,
      input: args.research ? buildSynthesisInput(args.command, args.context, args.research) : buildCeoInput(args.command, args.context),
      reasoning: { effort: "low" },
      max_output_tokens: args.maxOutputTokens,
      text: { format: { type: "json_schema", name: "ceo_command_response", strict: true, schema: CEO_RESPONSE_SCHEMA } },
    }, { signal, timeout: args.timeoutMs, maxRetries: 0 }),
    args.timeoutMs,
  );
  return { data: parseJson<CeoAnswer>(response), sources: [], usage: usageOf(response) };
}

export async function askResearch(args: { query: string; model: string; maxOutputTokens: number; timeoutMs: number }): Promise<ModelResult<ResearchAnswer>> {
  const response = await withTimeout(
    (signal) => getOpenAiClient().responses.create({
      model: args.model,
      instructions: RESEARCH_POLICY,
      input: buildResearchInput(args.query),
      reasoning: { effort: "low" },
      include: ["web_search_call.action.sources"],
      tools: [{ type: "web_search", search_context_size: "medium" }],
      max_output_tokens: args.maxOutputTokens,
      text: { format: { type: "json_schema", name: "research_result", strict: true, schema: RESEARCH_RESPONSE_SCHEMA } },
    }, { signal, timeout: args.timeoutMs, maxRetries: 0 }),
    args.timeoutMs,
  );
  return { data: parseJson<ResearchAnswer>(response), sources: webSourcesOf(response), usage: usageOf(response) };
}

async function askStructuredSpecialist<T>(args: { objective: string; context: unknown; model: string; maxOutputTokens: number; timeoutMs: number; instructions: string; schemaName: string; schema: Record<string, unknown> }): Promise<ModelResult<T>> {
  const response = await withTimeout(
    (signal) => getOpenAiClient().responses.create({ model: args.model, instructions: args.instructions, input: buildSpecialistInput(args.objective, args.context), reasoning: { effort: "low" }, max_output_tokens: args.maxOutputTokens, text: { format: { type: "json_schema", name: args.schemaName, strict: true, schema: args.schema } } }, { signal, timeout: args.timeoutMs, maxRetries: 0 }),
    args.timeoutMs,
  );
  return { data: parseJson<T>(response), sources: [], usage: usageOf(response) };
}

export function askCmo(args: { objective: string; context: unknown; model: string; maxOutputTokens: number; timeoutMs: number }) {
  return askStructuredSpecialist<CmoAnswer>({ ...args, instructions: CMO_POLICY, schemaName: "cmo_draft_outputs", schema: CMO_RESPONSE_SCHEMA });
}

export function askSales(args: { objective: string; context: unknown; model: string; maxOutputTokens: number; timeoutMs: number }) {
  return askStructuredSpecialist<SalesAnswer>({ ...args, instructions: SALES_POLICY, schemaName: "sales_strategy_output", schema: SALES_RESPONSE_SCHEMA });
}
