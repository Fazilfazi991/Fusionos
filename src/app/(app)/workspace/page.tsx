import Link from "next/link";

import {
  ActivityTimeline,
  AgentNetwork,
  CommandPanel,
  MemoryGraph,
  MetricCard,
  PageHeader,
  PriorityCard,
  SectionHeading,
  type ActivityItem,
  type AgentView,
} from "@/components/fusion-ui";
import { Icon } from "@/components/fusion-icons";
import { getOrganizationContext } from "@/lib/auth/context";

export default async function WorkspacePage() {
  const { current, organizations, supabase } = await getOrganizationContext();
  const [
    { data: agents },
    { data: configurations },
    { count: ventureCount },
    { count: documentCount },
    { data: memories },
    { count: sourceCount },
    { data: activity },
  ] = await Promise.all([
    supabase.from("agents").select("id,agent_key,name,department,purpose,status").eq("organization_id", current.id).neq("status", "archived").order("created_at"),
    supabase.from("agent_configurations").select("agent_id,version,is_active").eq("organization_id", current.id).eq("is_active", true),
    supabase.from("ventures").select("id", { count: "exact", head: true }).eq("organization_id", current.id).eq("status", "active"),
    supabase.from("knowledge_documents").select("id", { count: "exact", head: true }).eq("organization_id", current.id).is("deleted_at", null),
    supabase.from("shared_memories").select("id,title,truth_classification,review_status,created_at").eq("organization_id", current.id).is("archived_at", null).order("created_at", { ascending: false }),
    supabase.from("memory_sources").select("id", { count: "exact", head: true }).eq("organization_id", current.id),
    supabase.from("audit_logs").select("id,action,actor_type,resource_type,outcome,occurred_at").eq("organization_id", current.id).order("occurred_at", { ascending: false }).limit(6),
  ]);

  const configByAgent = new Map(configurations?.map((configuration) => [configuration.agent_id, configuration.version]) ?? []);
  const agentViews: AgentView[] = (agents ?? []).map((agent) => ({
    id: agent.id,
    key: agent.agent_key,
    name: agent.name,
    department: agent.department,
    purpose: agent.purpose,
    status: (agent.status === "inactive" ? "Idle" : configByAgent.has(agent.id) ? "Configured" : "Ready") as AgentView["status"],
    version: configByAgent.get(agent.id),
  })).sort((left, right) => ["ceo", "research", "cmo", "sales", "data_analyst"].indexOf(left.key) - ["ceo", "research", "cmo", "sales", "data_analyst"].indexOf(right.key));

  const pendingCount = memories?.filter((memory) => memory.review_status === "pending_review").length ?? 0;
  const classificationCounts = (memories ?? []).reduce<Record<string, number>>((counts, memory) => {
    counts[memory.truth_classification] = (counts[memory.truth_classification] ?? 0) + 1;
    return counts;
  }, {});
  const activityItems: ActivityItem[] = (activity ?? []).map((item) => ({
    id: item.id,
    action: item.action,
    actorType: item.actor_type,
    resourceType: item.resource_type,
    outcome: item.outcome,
    occurredAt: item.occurred_at,
  }));

  return (
    <div className="page-enter space-y-6">
      <PageHeader
        eyebrow="CEO · Command layer"
        title="Command Center"
        description="Your command center for decisions, priorities, and business context."
        action={<div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-[var(--muted-2)]"><span className="size-1.5 rounded-full bg-[var(--ready)]" />System foundation ready</div>}
      />

      <section aria-labelledby="signals-heading">
        <div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">Live organization</p><h2 id="signals-heading" className="mt-1 text-base font-semibold text-white">What&apos;s happening across {current.name}?</h2></div><Link href="/search" className="secondary-button"><Icon name="search" className="size-3.5" />Search context</Link></div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
          <MetricCard label="Organizations" value={organizations.length} detail="Authorized" icon="sales" />
          <MetricCard label="Ventures" value={ventureCount ?? 0} detail="Active" icon="leads" />
          <MetricCard label="Agents" value={agentViews.length} detail="Configured" icon="agents" tone="accent" />
          <MetricCard label="Documents" value={documentCount ?? 0} detail="Visible" icon="document" />
          <MetricCard label="Memories" value={memories?.length ?? 0} detail="Governed" icon="database" />
          <MetricCard label="Pending reviews" value={pendingCount} detail="Attention" icon="tasks" tone={pendingCount ? "warning" : "neutral"} />
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(330px,.75fr)]">
        <section id="priorities" className="surface p-4 sm:p-5">
          <SectionHeading title="Priorities" description="Decisions and governance items requiring human attention." meta={pendingCount ? `${pendingCount} open` : "Clear"} />
          <div className="mt-4"><PriorityCard count={pendingCount} /></div>
        </section>
        <CommandPanel />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,.85fr)]">
        <section className="surface overflow-hidden">
          <div className="border-b border-white/[0.06] px-5 py-4"><SectionHeading title="Agent network" description="Configured roles around the CEO orchestration layer." meta={`${agentViews.length} identities`} /></div>
          <AgentNetwork agents={agentViews} />
        </section>
        <section className="surface p-5">
          <SectionHeading title="Recent activity" description="Audited human, agent, and system events." meta="Audit log" />
          <ActivityTimeline items={activityItems} />
        </section>
      </div>

      <section className="surface overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-white/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><SectionHeading title="Shared organizational memory" description="Fact, inference, opinion, and recommendation stay visibly distinct with provenance." meta="Governed context" /><Link href="/knowledge" className="secondary-button">Open knowledge vault<Icon name="arrow" className="size-3" /></Link></div>
        <MemoryGraph counts={classificationCounts} memories={(memories ?? []).map((memory) => ({ id: memory.id, title: memory.title, classification: memory.truth_classification, reviewStatus: memory.review_status }))} sourceCount={sourceCount ?? 0} />
      </section>
    </div>
  );
}
