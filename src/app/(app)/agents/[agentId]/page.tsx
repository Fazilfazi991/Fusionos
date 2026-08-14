import { notFound } from "next/navigation";

import { AgentStatus, EmptyState, PageHeader, SectionHeading, getAgentPresentation } from "@/components/fusion-ui";
import { Icon } from "@/components/fusion-icons";
import { getOrganizationContext } from "@/lib/auth/context";

type AgentDetailPageProps = { params: Promise<{ agentId: string }> };

export default async function AgentDetailPage({ params }: AgentDetailPageProps) {
  const { agentId } = await params;
  const { current, supabase } = await getOrganizationContext();
  const { data: agent } = await supabase.from("agents").select("id,agent_key,name,department,purpose,status,created_at,updated_at,venture_id").eq("organization_id", current.id).eq("id", agentId).neq("status", "archived").maybeSingle();
  if (!agent) notFound();

  const [{ data: configuration }, { data: activity }, { count: documentCount }, { count: memoryCount }] = await Promise.all([
    supabase.from("agent_configurations").select("version,instructions,model,model_settings,retrieval_settings,is_active,created_at").eq("organization_id", current.id).eq("agent_id", agent.id).eq("is_active", true).maybeSingle(),
    supabase.from("audit_logs").select("id,action,resource_type,outcome,occurred_at").eq("organization_id", current.id).eq("actor_agent_id", agent.id).order("occurred_at", { ascending: false }).limit(8),
    supabase.from("knowledge_documents").select("id", { count: "exact", head: true }).eq("organization_id", current.id).is("deleted_at", null),
    supabase.from("shared_memories").select("id", { count: "exact", head: true }).eq("organization_id", current.id).is("archived_at", null),
  ]);
  const visual = getAgentPresentation(agent.agent_key);
  const status = agent.status === "inactive" ? "Idle" : configuration ? "Configured" : "Ready";
  const retrieval = configuration?.retrieval_settings && typeof configuration.retrieval_settings === "object" && !Array.isArray(configuration.retrieval_settings) ? configuration.retrieval_settings : {};
  const retrievalEnabled = "enabled" in retrieval && retrieval.enabled === true;

  return <div className="page-enter space-y-6"><PageHeader eyebrow={`${visual.code} · Agent identity`} title={visual.display} description={agent.purpose} action={<div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2"><span className={`grid size-8 place-items-center rounded-lg ${agent.agent_key === "ceo" ? "bg-[var(--accent)] text-[#07110f]" : "bg-white/[0.05] text-[var(--muted)]"}`}><Icon name={visual.icon} className="size-4" /></span><div><AgentStatus status={status} /><p className="mt-0.5 text-[9px] text-[var(--muted-2)]">{visual.role}</p></div></div>} />
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(330px,.8fr)]">
      <section className="surface p-5"><SectionHeading title="Overview" description="Database-backed identity and current operating state." meta={agent.department} /><dl className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-xl border border-white/[0.06] bg-black/10 p-4"><dt className="text-[9px] uppercase tracking-wider text-[var(--muted-2)]">System name</dt><dd className="mt-2 text-sm font-medium text-white">{agent.name}</dd></div><div className="rounded-xl border border-white/[0.06] bg-black/10 p-4"><dt className="text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Agent key</dt><dd className="mt-2 font-mono text-xs text-[var(--muted)]">{agent.agent_key}</dd></div><div className="rounded-xl border border-white/[0.06] bg-black/10 p-4"><dt className="text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Department</dt><dd className="mt-2 text-sm capitalize text-white">{agent.department}</dd></div><div className="rounded-xl border border-white/[0.06] bg-black/10 p-4"><dt className="text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Last activity</dt><dd className="mt-2 text-sm text-white">{activity?.[0] ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(activity[0].occurred_at)) : "No recorded activity"}</dd></div></dl></section>
      <section className="surface p-5"><SectionHeading title="Configuration" description="Read-only active configuration." meta={configuration ? `Version ${configuration.version}` : "None"} />{configuration ? <dl className="mt-5 space-y-4"><div><dt className="text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Model assignment</dt><dd className="mt-1.5 font-mono text-xs text-[var(--text)]">{configuration.model}</dd></div><div><dt className="text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Instructions</dt><dd className="mt-1.5 rounded-xl border border-white/[0.06] bg-black/10 p-3 text-xs leading-5 text-[var(--muted)]">{configuration.instructions}</dd></div><div><dt className="text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Retrieval</dt><dd className="mt-1.5 text-xs text-[var(--muted)]">{retrievalEnabled ? "Enabled" : "Disabled in current configuration"}</dd></div></dl> : <EmptyState title="No active configuration" description="This identity is ready for a governed configuration record." compact />}</section>
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="surface p-5"><SectionHeading title="Permissions" description="Explicit runtime capabilities." /><div className="mt-5 rounded-xl border border-amber-300/12 bg-amber-300/[0.035] p-4"><p className="text-xs font-medium text-amber-100">No runtime capabilities granted</p><p className="mt-2 text-[10px] leading-5 text-[var(--muted)]">Batch 1.5 exposes no tool gateway or unrestricted API access. Database RLS remains authoritative for this UI.</p></div></section>
      <section className="surface p-5"><SectionHeading title="Knowledge access" description="Context visible inside this organization." /><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl border border-white/[0.06] bg-black/10 p-4"><p className="text-2xl font-semibold text-white">{documentCount ?? 0}</p><p className="mt-1 text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Documents</p></div><div className="rounded-xl border border-white/[0.06] bg-black/10 p-4"><p className="text-2xl font-semibold text-white">{memoryCount ?? 0}</p><p className="mt-1 text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Memories</p></div></div><p className="mt-3 text-[10px] leading-5 text-[var(--muted-2)]">Counts reflect the authenticated member&apos;s RLS-filtered view. Retrieval is not active.</p></section>
      <section className="surface p-5"><SectionHeading title="Activity" description="Audited events attributed to this agent." />{activity?.length ? <ol className="mt-5 space-y-3">{activity.map((item) => <li key={item.id} className="flex gap-3 border-b border-white/[0.06] pb-3 last:border-0"><span className="mt-1 size-1.5 rounded-full bg-[var(--ready)]" /><div><p className="text-xs capitalize text-[var(--text)]">{item.action.replaceAll("_", " ")}</p><p className="mt-1 text-[9px] text-[var(--muted-2)]">{item.resource_type} · {item.outcome}</p></div></li>)}</ol> : <EmptyState icon="activity" title="No agent activity" description="This is expected while autonomous execution is disabled." compact />}</section>
    </div>
  </div>;
}
