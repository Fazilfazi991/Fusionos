import type { SupabaseClient } from "@supabase/supabase-js";

import { ApiError, apiErrorResponse, assertSameOrigin, getApiOrganizationContext } from "@/lib/auth/api-context";
import { askCeo, askResearch } from "@/modules/agents/model";
import { assertWithinBudget } from "@/modules/agents/prompts";
import type { CommandResponse, GroundingContext, GroundingSource, ModelUsage, ResearchAnswer } from "@/modules/agents/runtime-types";
import type { Database } from "@/types/database";

export const runtime = "nodejs";
export const maxDuration = 120;

const TIMEOUT_MS = 45_000;
const TOKEN_BUDGET = 20_000;
const OUTPUT_RESERVE = 4_000;

type Db = SupabaseClient<Database>;
type AgentRow = Database["public"]["Tables"]["agents"]["Row"];
type ConfigRow = Database["public"]["Tables"]["agent_configurations"]["Row"];

function addUsage(left: ModelUsage, right: ModelUsage): ModelUsage {
  return { inputTokens: left.inputTokens + right.inputTokens, outputTokens: left.outputTokens + right.outputTokens, totalTokens: left.totalTokens + right.totalTokens };
}

function requireText(value: unknown, name: string, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw new ApiError(400, "INVALID_COMMAND", `${name} must be between 1 and ${max} characters.`);
  }
  return value.trim();
}

async function requireAgents(db: Db, organizationId: string) {
  const { data, error } = await db.from("agents").select("*").eq("organization_id", organizationId).in("agent_key", ["ceo", "research"]).eq("status", "active");
  if (error) throw new Error("AGENT_LOOKUP_FAILED");
  const ceo = data.find((agent) => agent.agent_key === "ceo");
  const research = data.find((agent) => agent.agent_key === "research");
  if (!ceo || !research) throw new ApiError(409, "AGENT_CONFIGURATION_MISSING", "CEO and Research agents must both be active.");
  return { ceo, research };
}

async function requireConfig(db: Db, organizationId: string, agent: AgentRow): Promise<ConfigRow> {
  const { data, error } = await db.from("agent_configurations").select("*").eq("organization_id", organizationId).eq("agent_id", agent.id).eq("is_active", true).maybeSingle();
  if (error || !data) throw new ApiError(409, "AGENT_CONFIGURATION_MISSING", `${agent.name} has no active configuration.`);
  return data;
}

async function getConversation(db: Db, args: { organizationId: string; userId: string; command: string; conversationId?: string }) {
  if (args.conversationId) {
    const { data } = await db.from("agent_conversations").select("id").eq("organization_id", args.organizationId).eq("id", args.conversationId).eq("status", "active").maybeSingle();
    if (!data) throw new ApiError(404, "CONVERSATION_NOT_FOUND", "The conversation is unavailable.");
    return data.id;
  }
  const { data, error } = await db.from("agent_conversations").insert({ organization_id: args.organizationId, created_by_user_id: args.userId, title: args.command.slice(0, 160) }).select("id").single();
  if (error) throw new Error("CONVERSATION_CREATE_FAILED");
  return data.id;
}

async function retrieveContext(db: Db, organizationId: string, command: string): Promise<GroundingContext> {
  const query = command.replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").slice(0, 300);
  const [memoryResult, knowledgeResult] = await Promise.all([
    db.from("shared_memories").select("id,title,content").eq("organization_id", organizationId).eq("review_status", "accepted").is("archived_at", null).textSearch("search_vector", query, { type: "websearch", config: "english" }).limit(6),
    db.from("knowledge_chunks").select("id,document_id,content,knowledge_documents!inner(id,title)").eq("organization_id", organizationId).textSearch("search_vector", query, { type: "websearch", config: "english" }).limit(6),
  ]);
  if (memoryResult.error || knowledgeResult.error) throw new Error("GROUNDING_RETRIEVAL_FAILED");
  return {
    memories: (memoryResult.data ?? []).map((item) => ({ memoryId: item.id, title: item.title, excerpt: item.content.slice(0, 1800) })),
    knowledge: (knowledgeResult.data ?? []).map((item) => ({ chunkId: item.id, documentId: item.document_id, title: item.knowledge_documents.title, excerpt: item.content.slice(0, 1800) })),
  };
}

async function createTask(db: Db, args: { organizationId: string; conversationId: string; userId: string; assignedAgentId: string; title: string; instructions: string; parentTaskId?: string; requestedByAgentId?: string }) {
  const { data, error } = await db.from("agent_tasks").insert({
    organization_id: args.organizationId,
    conversation_id: args.conversationId,
    requested_by_user_id: args.userId,
    requested_by_agent_id: args.requestedByAgentId ?? null,
    assigned_agent_id: args.assignedAgentId,
    parent_task_id: args.parentTaskId ?? null,
    title: args.title,
    instructions: args.instructions,
    token_budget: TOKEN_BUDGET,
    max_attempts: 1,
  }).select("id").single();
  if (error) throw new Error("TASK_CREATE_FAILED");
  return data.id;
}

async function startRun(db: Db, args: { organizationId: string; conversationId: string; taskId: string; agent: AgentRow; config: ConfigRow }) {
  const startedAt = new Date().toISOString();
  const { error: taskError } = await db.from("agent_tasks").update({ status: "running", started_at: startedAt }).eq("organization_id", args.organizationId).eq("id", args.taskId);
  if (taskError) throw new Error("TASK_START_FAILED");
  const { data, error } = await db.from("agent_runs").insert({
    organization_id: args.organizationId,
    conversation_id: args.conversationId,
    task_id: args.taskId,
    agent_id: args.agent.id,
    configuration_id: args.config.id,
    configuration_version: args.config.version,
    model: args.config.model,
    instructions_snapshot: args.config.instructions,
    model_settings_snapshot: args.config.model_settings,
    retrieval_settings_snapshot: args.config.retrieval_settings,
    status: "running",
    attempt: 1,
    timeout_ms: TIMEOUT_MS,
    token_budget: TOKEN_BUDGET,
    started_at: startedAt,
  }).select("id").single();
  if (error) throw new Error("RUN_CREATE_FAILED");
  return data.id;
}

async function isCancelled(db: Db, organizationId: string, taskId: string): Promise<boolean> {
  const { data } = await db.from("agent_tasks").select("status,cancellation_requested_at").eq("organization_id", organizationId).eq("id", taskId).maybeSingle();
  return data?.status === "cancelled" || Boolean(data?.cancellation_requested_at);
}

async function finishRun(db: Db, args: { organizationId: string; taskId: string; runId: string; usage: ModelUsage; status?: "completed" | "failed" | "cancelled" | "budget_exceeded" | "timed_out"; errorCode?: string }) {
  const completedAt = new Date().toISOString();
  const runStatus = args.status ?? "completed";
  const taskStatus = runStatus === "completed" ? "completed" : runStatus === "cancelled" ? "cancelled" : "failed";
  await Promise.all([
    db.from("agent_runs").update({ status: runStatus, completed_at: completedAt, input_tokens: args.usage.inputTokens, output_tokens: args.usage.outputTokens, total_tokens: args.usage.totalTokens, error_code: args.errorCode ?? null }).eq("organization_id", args.organizationId).eq("id", args.runId),
    db.from("agent_tasks").update({ status: taskStatus, completed_at: completedAt, error_code: args.errorCode ?? null }).eq("organization_id", args.organizationId).eq("id", args.taskId),
  ]);
}

async function persistMessage(db: Db, args: { organizationId: string; conversationId: string; role: "user" | "assistant" | "tool"; content: string; modality: "text" | "voice"; userId?: string; agentId?: string; runId?: string; grounded?: boolean; sources?: GroundingSource[] }) {
  const { data, error } = await db.from("agent_messages").insert({
    organization_id: args.organizationId,
    conversation_id: args.conversationId,
    role: args.role,
    content: args.content,
    modality: args.modality,
    created_by_user_id: args.userId ?? null,
    agent_id: args.agentId ?? null,
    run_id: args.runId ?? null,
    is_grounded: args.grounded ?? false,
  }).select("id").single();
  if (error) throw new Error("MESSAGE_PERSIST_FAILED");
  const sources = (args.sources ?? []).slice(0, 30).map((source) => ({
    organization_id: args.organizationId,
    message_id: data.id,
    document_id: source.documentId ?? null,
    chunk_id: source.chunkId ?? null,
    memory_id: source.memoryId ?? null,
    source_uri: source.url ?? null,
    title: source.title,
    excerpt: source.excerpt ?? null,
  }));
  if (sources.length) {
    const { error: sourceError } = await db.from("agent_message_sources").insert(sources);
    if (sourceError) throw new Error("SOURCE_PERSIST_FAILED");
  }
}

async function proposeMemories(db: Db, args: { organizationId: string; agentId: string; runId: string; research: ResearchAnswer; sources: GroundingSource[] }) {
  for (const proposal of args.research.memory_proposals.slice(0, 5)) {
    const { data, error } = await db.from("shared_memories").insert({
      organization_id: args.organizationId,
      memory_type: "research_finding",
      truth_classification: proposal.classification,
      title: proposal.title.slice(0, 240),
      content: proposal.content.slice(0, 12000),
      confidence: proposal.classification === "recommendation" ? null : proposal.confidence,
      review_status: "pending_review",
      created_by_actor_type: "agent",
      created_by_agent_id: args.agentId,
    }).select("id").single();
    if (error) throw new Error("MEMORY_PROPOSAL_FAILED");
    const sourceRows = (args.sources.length ? args.sources : [{ title: "Agent run" }]).slice(0, 10).map((source) => ({
      organization_id: args.organizationId,
      memory_id: data.id,
      source_type: "agent_output" as const,
      source_uri: source.url ?? null,
      source_record_type: "agent_run",
      source_record_id: args.runId,
      excerpt: source.excerpt ?? null,
      added_by_actor_type: "agent" as const,
      added_by_agent_id: args.agentId,
    }));
    const { error: sourceError } = await db.from("memory_sources").insert(sourceRows);
    if (sourceError) throw new Error("MEMORY_SOURCE_FAILED");
  }
}

async function markFailure(db: Db, organizationId: string, taskId: string | undefined, runId: string | undefined, error: unknown) {
  if (!taskId || !runId) return;
  const code = error instanceof Error && /^[A-Z0-9_]+$/.test(error.message) ? error.message : "COMMAND_FAILED";
  const status = code === "MODEL_TIMEOUT" ? "timed_out" : code === "TOKEN_BUDGET_EXCEEDED" ? "budget_exceeded" : "failed";
  await finishRun(db, { organizationId, taskId, runId, usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 }, status, errorCode: code });
}

export async function POST(request: Request) {
  let db: Db | undefined;
  let organizationId: string | undefined;
  let taskId: string | undefined;
  let runId: string | undefined;
  try {
    assertSameOrigin(request);
    const body = await request.json() as { command?: unknown; conversationId?: unknown; modality?: unknown };
    const command = requireText(body.command, "command", 4000);
    const conversationIdInput = body.conversationId === undefined ? undefined : requireText(body.conversationId, "conversationId", 80);
    const modality = body.modality === "voice" ? "voice" : "text";
    const context = await getApiOrganizationContext();
    db = context.supabase;
    organizationId = context.organization.id;
    const agents = await requireAgents(db, organizationId);
    const [ceoConfig, researchConfig] = await Promise.all([requireConfig(db, organizationId, agents.ceo), requireConfig(db, organizationId, agents.research)]);
    const conversationId = await getConversation(db, { organizationId, userId: context.userId, command, conversationId: conversationIdInput });
    await persistMessage(db, { organizationId, conversationId, role: "user", content: command, modality, userId: context.userId });

    taskId = await createTask(db, { organizationId, conversationId, userId: context.userId, assignedAgentId: agents.ceo.id, title: `CEO: ${command.slice(0, 190)}`, instructions: command });
    runId = await startRun(db, { organizationId, conversationId, taskId, agent: agents.ceo, config: ceoConfig });
    const grounding = await retrieveContext(db, organizationId, command);
    let ceoResult = await askCeo({ command, context: grounding, model: ceoConfig.model, maxOutputTokens: OUTPUT_RESERVE, timeoutMs: TIMEOUT_MS });
    let usage = ceoResult.usage;
    let researchResponse: CommandResponse["research"];

    if (ceoResult.data.needs_research) {
      assertWithinBudget(usage.totalTokens, TOKEN_BUDGET, OUTPUT_RESERVE * 2);
      const researchTitle = ceoResult.data.research_title.trim() || "Bounded CEO research";
      const researchQuery = ceoResult.data.research_query.trim();
      if (!researchQuery) throw new Error("RESEARCH_QUERY_MISSING");
      const researchTaskId = await createTask(db, { organizationId, conversationId, userId: context.userId, assignedAgentId: agents.research.id, requestedByAgentId: agents.ceo.id, parentTaskId: taskId, title: researchTitle.slice(0, 200), instructions: researchQuery });
      const researchRunId = await startRun(db, { organizationId, conversationId, taskId: researchTaskId, agent: agents.research, config: researchConfig });
      const researchResult = await askResearch({ query: researchQuery, model: researchConfig.model, maxOutputTokens: OUTPUT_RESERVE, timeoutMs: TIMEOUT_MS });
      await persistMessage(db, { organizationId, conversationId, role: "assistant", content: JSON.stringify(researchResult.data), modality: "text", agentId: agents.research.id, runId: researchRunId, grounded: researchResult.sources.length > 0, sources: researchResult.sources });
      await proposeMemories(db, { organizationId, agentId: agents.research.id, runId: researchRunId, research: researchResult.data, sources: researchResult.sources });
      await finishRun(db, { organizationId, taskId: researchTaskId, runId: researchRunId, usage: researchResult.usage });
      usage = addUsage(usage, researchResult.usage);
      if (await isCancelled(db, organizationId, taskId)) throw new Error("COMMAND_CANCELLED");
      assertWithinBudget(usage.totalTokens, TOKEN_BUDGET, OUTPUT_RESERVE);
      ceoResult = await askCeo({ command, context: grounding, research: researchResult.data, model: ceoConfig.model, maxOutputTokens: OUTPUT_RESERVE, timeoutMs: TIMEOUT_MS });
      usage = addUsage(usage, ceoResult.usage);
      researchResponse = { taskId: researchTaskId, status: "completed", result: researchResult.data, sources: researchResult.sources };
    }

    if (usage.totalTokens > TOKEN_BUDGET) throw new Error("TOKEN_BUDGET_EXCEEDED");
    if (await isCancelled(db, organizationId, taskId)) throw new Error("COMMAND_CANCELLED");
    const allSources = [...grounding.memories, ...grounding.knowledge, ...(researchResponse?.sources ?? [])];
    await persistMessage(db, { organizationId, conversationId, role: "assistant", content: JSON.stringify(ceoResult.data), modality, agentId: agents.ceo.id, runId, grounded: allSources.length > 0, sources: allSources });
    await finishRun(db, { organizationId, taskId, runId, usage });
    return Response.json({ conversationId, answer: ceoResult.data, research: researchResponse, sources: allSources, usage } satisfies CommandResponse);
  } catch (error) {
    if (db && organizationId) await markFailure(db, organizationId, taskId, runId, error);
    return apiErrorResponse(error);
  }
}
