import { AgentCard, PageHeader, type AgentView } from "@/components/fusion-ui";
import { getOrganizationContext } from "@/lib/auth/context";

export default async function AgentsPage() {
  const { current, supabase } = await getOrganizationContext();
  const [{ data: agents }, { data: configurations }, { data: activity }] = await Promise.all([
    supabase.from("agents").select("id,agent_key,name,department,purpose,status").eq("organization_id", current.id).neq("status", "archived").order("created_at"),
    supabase.from("agent_configurations").select("agent_id,version,is_active").eq("organization_id", current.id).eq("is_active", true),
    supabase.from("audit_logs").select("actor_agent_id,occurred_at").eq("organization_id", current.id).eq("actor_type", "agent").order("occurred_at", { ascending: false }),
  ]);
  const configByAgent = new Map(configurations?.map((configuration) => [configuration.agent_id, configuration.version]) ?? []);
  const lastActivityByAgent = new Map<string, string>();
  activity?.forEach((item) => { if (item.actor_agent_id && !lastActivityByAgent.has(item.actor_agent_id)) lastActivityByAgent.set(item.actor_agent_id, item.occurred_at); });
  const order = ["ceo", "research", "cmo", "sales", "data_analyst"];
  const agentViews: AgentView[] = (agents ?? []).map((agent) => ({
    id: agent.id,
    key: agent.agent_key,
    name: agent.name,
    department: agent.department,
    purpose: agent.purpose,
    status: (agent.status === "inactive" ? "Idle" : configByAgent.has(agent.id) ? "Configured" : "Ready") as AgentView["status"],
    version: configByAgent.get(agent.id),
    lastActivity: lastActivityByAgent.get(agent.id),
  })).sort((left, right) => order.indexOf(left.key) - order.indexOf(right.key));

  return <div className="page-enter space-y-7"><PageHeader eyebrow="Agent operating layer" title="Agent Network" description={`Configured AI roles for ${current.name}. Identities and configuration are live; autonomous execution remains disabled.`} action={<div className="rounded-full border border-white/[0.07] px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-[var(--muted-2)]">{agentViews.length} configured identities</div>} /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">{agentViews.map((agent) => <AgentCard key={agent.id} agent={agent} />)}</div><section className="surface flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium text-white">Runtime boundary</p><p className="mt-1 max-w-2xl text-xs leading-5 text-[var(--muted)]">These cards reflect database-backed identities and active configuration records. A configured status does not imply that an agent is running or performing work.</p></div><span className="shrink-0 rounded-full border border-amber-300/15 bg-amber-300/[0.05] px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-amber-100">Execution disabled · Batch 1.5</span></section></div>;
}
