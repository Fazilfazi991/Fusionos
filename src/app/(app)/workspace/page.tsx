import { CommandCenter } from "@/components/command-center";
import { PageHeader } from "@/components/fusion-ui";
import { getOrganizationContext } from "@/lib/auth/context";
import type { CeoAnswer } from "@/modules/agents/runtime-types";

function isCeoAnswer(value: Record<string, unknown>): value is CeoAnswer {
  return typeof value.answer === "string"
    && Array.isArray(value.facts)
    && Array.isArray(value.retrieved_knowledge)
    && Array.isArray(value.inferences)
    && Array.isArray(value.recommendations)
    && Array.isArray(value.missing_information)
    && typeof value.needs_research === "boolean"
    && typeof value.research_title === "string"
    && typeof value.research_query === "string";
}

export default async function WorkspacePage() {
  const { current, supabase } = await getOrganizationContext();
  const { data: conversation } = await supabase.from("agent_conversations").select("id").eq("organization_id", current.id).eq("status", "active").order("updated_at", { ascending: false }).limit(1).maybeSingle();
  const [{ data: messageRows }, { data: taskRows }] = await Promise.all([
    conversation ? supabase.from("agent_messages").select("id,role,content,modality,created_at,agent_message_sources(title,source_uri)").eq("organization_id", current.id).eq("conversation_id", conversation.id).in("role", ["user", "assistant"]).order("created_at").limit(40) : Promise.resolve({ data: [] }),
    supabase.from("agent_tasks").select("id,title,status,created_at,error_code,agents!agent_tasks_organization_id_assigned_agent_id_fkey(name)").eq("organization_id", current.id).order("created_at", { ascending: false }).limit(12),
  ]);

  const messages = (messageRows ?? []).map((message) => {
    let content = message.content;
    let answer;
    if (message.role === "assistant") {
      try {
        const parsed = JSON.parse(message.content) as Record<string, unknown>;
        if (isCeoAnswer(parsed)) {
          answer = parsed;
          content = parsed.answer;
        }
      } catch { /* Preserve legacy and specialist messages. */ }
    }
    return { id: message.id, role: message.role as "user" | "assistant", content, answer, sources: message.agent_message_sources.map((source) => ({ title: source.title ?? "Source", url: source.source_uri ?? undefined })), modality: message.modality, createdAt: message.created_at };
  });
  const tasks = (taskRows ?? []).map((task) => ({ id: task.id, title: task.title, status: task.status, createdAt: task.created_at, errorCode: task.error_code, agentName: task.agents.name }));

  return (
    <div className="page-enter space-y-5">
      <PageHeader eyebrow="CEO · Command layer" title="Command Center" description="One governed interface for decisions, context, and bounded agent work." action={<div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-[var(--muted-2)]"><span className="size-1.5 rounded-full bg-[var(--ready)]" />Runtime governed</div>} />
      <CommandCenter initialConversationId={conversation?.id} initialMessages={messages} initialTasks={tasks} organizationName={current.name} />
    </div>
  );
}
