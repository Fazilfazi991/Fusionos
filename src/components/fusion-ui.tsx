import Link from "next/link";
import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/fusion-icons";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="eyebrow">{eyebrow}</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-white sm:text-[34px]">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{description}</p></div>{action}</header>;
}

export function SectionHeading({ title, description, meta }: { title: string; description?: string; meta?: string }) {
  return <div className="flex items-start justify-between gap-4"><div><h2 className="text-sm font-semibold tracking-[-0.01em] text-[var(--text)]">{title}</h2>{description ? <p className="mt-1 text-xs leading-5 text-[var(--muted-2)]">{description}</p> : null}</div>{meta ? <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--muted-2)]">{meta}</span> : null}</div>;
}

export function AgentStatus({ status }: { status: "Configured" | "Ready" | "Idle" }) {
  const tone = status === "Idle" ? "bg-slate-400" : "bg-[var(--ready)]";
  return <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[var(--muted)]"><span className={`size-1.5 rounded-full ${tone}`} />{status}</span>;
}

export function MetricCard({ label, value, detail, icon, tone = "neutral" }: { label: string; value: number | string; detail: string; icon: IconName; tone?: "neutral" | "accent" | "warning" }) {
  const iconTone = tone === "accent" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : tone === "warning" ? "bg-amber-300/10 text-amber-200" : "bg-white/[0.045] text-[var(--muted)]";
  return <article className="metric-card group"><div className={`grid size-9 place-items-center rounded-xl ${iconTone}`}><Icon name={icon} className="size-4" /></div><div className="mt-5 flex items-end justify-between gap-3"><div><p className="text-[11px] font-medium text-[var(--muted)]">{label}</p><p className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-white">{value}</p></div><p className="mb-1 text-right text-[9px] uppercase tracking-[0.12em] text-[var(--muted-2)]">{detail}</p></div></article>;
}

export function EmptyState({ icon = "spark", title, description, compact = false }: { icon?: IconName; title: string; description: string; compact?: boolean }) {
  return <div className={`flex flex-col items-center justify-center text-center ${compact ? "min-h-36 px-5 py-7" : "min-h-52 px-7 py-10"}`}><span className="grid size-10 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-[var(--muted-2)]"><Icon name={icon} className="size-[18px]" /></span><p className="mt-4 text-sm font-medium text-[var(--text)]">{title}</p><p className="mt-1.5 max-w-sm text-xs leading-5 text-[var(--muted-2)]">{description}</p></div>;
}

export function PriorityCard({ count }: { count: number }) {
  if (!count) return <EmptyState icon="tasks" title="No active priorities yet" description="The CEO layer will surface decisions and priorities here when the governed agent runtime is enabled." compact />;
  return <Link href="/knowledge#pending-review" className="group flex items-center gap-4 rounded-2xl border border-amber-300/15 bg-amber-200/[0.045] p-4 transition hover:border-amber-300/25 hover:bg-amber-200/[0.07]"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-300/10 text-amber-200"><Icon name="tasks" className="size-[18px]" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-white">Review {count} memory {count === 1 ? "assertion" : "assertions"}</span><span className="mt-1 block text-xs text-[var(--muted)]">Governance review is required before pending organizational knowledge becomes accepted.</span></span><Icon name="arrow" className="size-4 text-[var(--muted-2)] transition group-hover:translate-x-1 group-hover:text-white" /></Link>;
}

export type AgentView = { id: string; key: string; name: string; department: string; purpose: string; status: "Configured" | "Ready" | "Idle"; version?: number | null; lastActivity?: string | null };

const agentPresentation: Record<string, { display: string; role: string; icon: IconName; code: string }> = {
  ceo: { display: "CEO", role: "Orchestrator", icon: "spark", code: "EXEC" },
  research: { display: "Research", role: "Market intelligence", icon: "research", code: "R&D" },
  cmo: { display: "CMO", role: "Marketing strategy", icon: "content", code: "MKT" },
  sales: { display: "Sales", role: "Revenue operations", icon: "sales", code: "REV" },
  data_analyst: { display: "Data Analyst", role: "Business intelligence", icon: "analytics", code: "DATA" },
};

export function getAgentPresentation(key: string) { return agentPresentation[key] ?? { display: key, role: "Configured agent", icon: "agents" as IconName, code: "AI" }; }

export function AgentCard({ agent }: { agent: AgentView }) {
  const visual = getAgentPresentation(agent.key);
  const primary = agent.key === "ceo";
  return <article className={`agent-card group ${primary ? "agent-card-primary" : ""}`}><div className="flex items-start justify-between gap-3"><span className={`grid size-11 place-items-center rounded-2xl ${primary ? "bg-[var(--accent)] text-[#07110f]" : "bg-white/[0.045] text-[var(--muted)]"}`}><Icon name={visual.icon} className="size-5" /></span><span className="font-mono text-[9px] tracking-[0.18em] text-[var(--muted-2)]">{visual.code}–{agent.id.slice(0, 4)}</span></div><div className="mt-7"><div className="flex items-center gap-2"><h2 className="text-lg font-semibold tracking-[-0.03em] text-white">{visual.display}</h2>{primary ? <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-[var(--accent)]">Primary</span> : null}</div><p className="mt-1 text-xs text-[var(--muted-2)]">{visual.role}</p><p className="mt-4 min-h-12 text-xs leading-5 text-[var(--muted)]">{agent.purpose}</p><p className="mt-3 text-[9px] text-[var(--muted-2)]">Last activity · {agent.lastActivity ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(agent.lastActivity)) : "No recorded activity"}</p></div><div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4"><div><AgentStatus status={agent.status} /><p className="mt-1 text-[9px] text-[var(--muted-2)]">Config v{agent.version ?? "—"}</p></div><Link href={`/agents/${agent.id}`} className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] font-medium text-[var(--muted)] transition hover:bg-white/5 hover:text-white">View agent<Icon name="arrow" className="size-3" /></Link></div></article>;
}

export function AgentNetwork({ agents }: { agents: AgentView[] }) {
  const ceo = agents.find((agent) => agent.key === "ceo");
  const connected = agents.filter((agent) => agent.key !== "ceo");
  if (!ceo) return <EmptyState icon="agents" title="No orchestrator configured" description="The agent network appears when a CEO agent is available to this organization." />;
  return <div className="network-canvas"><div className="network-lines" aria-hidden="true"><span /><span /><span /><span /></div><Link href={`/agents/${ceo.id}`} className="network-node network-node-primary"><span className="grid size-10 place-items-center rounded-xl bg-[var(--accent)] text-[#07110f]"><Icon name="spark" className="size-[18px]" /></span><span><span className="block text-xs font-semibold text-white">CEO</span><span className="mt-0.5 block text-[9px] text-[var(--muted-2)]">Orchestrator · {ceo.status}</span></span></Link><div className="network-children">{connected.map((agent) => { const visual = getAgentPresentation(agent.key); return <Link href={`/agents/${agent.id}`} key={agent.id} className="network-node"><span className="grid size-8 place-items-center rounded-lg bg-white/[0.045] text-[var(--muted)]"><Icon name={visual.icon} className="size-3.5" /></span><span><span className="block text-[11px] font-medium text-[var(--text)]">{visual.display}</span><span className="mt-0.5 block text-[8px] text-[var(--muted-2)]">{agent.status}</span></span></Link>; })}</div></div>;
}

export type ActivityItem = { id: number; action: string; actorType: string; resourceType: string; outcome: string; occurredAt: string };

export function ActivityTimeline({ items }: { items: ActivityItem[] }) {
  if (!items.length) return <EmptyState icon="activity" title="No recorded activity yet" description="Governed human, agent, and system events will appear here when audit records are created." compact />;
  return <ol className="mt-4 space-y-0">{items.map((item, index) => <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">{index < items.length - 1 ? <span className="absolute left-[15px] top-8 h-[calc(100%-1.6rem)] w-px bg-white/[0.07]" /> : null}<span className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full border border-white/[0.08] bg-[var(--surface-1)] text-[9px] font-bold uppercase ${item.actorType === "agent" ? "text-[var(--accent)]" : item.actorType === "system" ? "text-[#9baaf5]" : "text-[var(--muted)]"}`}>{item.actorType.slice(0, 1)}</span><div className="min-w-0 flex-1 pt-0.5"><p className="truncate text-xs text-[var(--text)]"><span className="font-medium capitalize">{item.action.replaceAll("_", " ")}</span><span className="text-[var(--muted-2)]"> · {item.resourceType.replaceAll("_", " ")}</span></p><p className="mt-1 text-[9px] uppercase tracking-[0.1em] text-[var(--muted-2)]">{item.actorType} · {item.outcome} · {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(item.occurredAt))}</p></div></li>)}</ol>;
}

export type MemoryNode = { id: string; title: string; classification: string; reviewStatus: string };

export function MemoryGraph({ counts, memories, sourceCount }: { counts: Record<string, number>; memories: MemoryNode[]; sourceCount: number }) {
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  if (!total) return <EmptyState icon="knowledge" title="Your organizational memory will appear here as the system learns" description="Facts, inferences, opinions, recommendations, and their sources will remain visibly separated." />;
  const kinds = ["fact", "inference", "opinion", "recommendation"];
  return <div className="memory-map"><div className="memory-hub"><Icon name="database" className="size-4" /><span>{total}</span><small>memories</small></div><div className="memory-orbits">{kinds.map((kind, index) => <div key={kind} className={`memory-orbit memory-orbit-${index + 1}`}><span>{counts[kind] ?? 0}</span><small>{kind}</small></div>)}</div><div className="mt-6 grid gap-2 sm:grid-cols-2">{memories.slice(0, 4).map((memory) => <div key={memory.id} className="rounded-xl border border-white/[0.06] bg-black/10 px-3 py-2"><p className="truncate text-[10px] font-medium text-[var(--text)]">{memory.title}</p><p className="mt-1 text-[8px] uppercase tracking-wider text-[var(--muted-2)]">{memory.classification} · {memory.reviewStatus}</p></div>)}</div><p className="mt-3 text-[9px] text-[var(--muted-2)]">{sourceCount} provenance {sourceCount === 1 ? "link" : "links"} visible</p></div>;
}

export function CommandPanel() {
  return <section className="command-panel"><div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[var(--accent)] text-[#07110f]"><Icon name="spark" className="size-4" /></span><div><p className="text-xs font-semibold text-white">CEO / Orchestrator</p><p className="mt-0.5 text-[9px] text-[var(--muted-2)]">Command interface · Runtime offline</p></div></div><span className="rounded-full border border-white/[0.08] px-2 py-1 text-[8px] uppercase tracking-[0.14em] text-[var(--muted-2)]">Batch 2</span></div><div className="flex min-h-40 flex-col items-center justify-center px-6 text-center"><span className="grid size-10 place-items-center rounded-full border border-white/[0.07] bg-white/[0.025] text-[var(--muted-2)]"><Icon name="command" className="size-[17px]" /></span><p className="mt-3 text-sm font-medium text-white">Talk to CEO</p><p className="mt-1 max-w-sm text-xs leading-5 text-[var(--muted-2)]">The reasoning engine is intentionally unavailable until the governed agent runtime is implemented.</p></div><div className="border-t border-white/[0.06] p-3"><div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/15 p-2 pl-3"><input disabled placeholder="Ask the CEO what needs attention..." className="min-w-0 flex-1 bg-transparent text-xs text-[var(--muted)] outline-none placeholder:text-[var(--muted-2)] disabled:cursor-not-allowed" /><button disabled className="rounded-lg bg-white/[0.055] px-3 py-2 text-[9px] font-semibold uppercase tracking-wider text-[var(--muted-2)] disabled:cursor-not-allowed">Runtime coming in Batch 2</button></div></div></section>;
}

export function KnowledgeCard({ title, meta, status, href }: { title: string; meta: string; status: string; href?: string }) {
  const body = <><div className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-[var(--muted)]"><Icon name="document" className="size-4" /></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-[var(--text)]">{title}</p><p className="mt-1 truncate text-[9px] uppercase tracking-[0.1em] text-[var(--muted-2)]">{meta}</p></div><span className="rounded-full border border-white/[0.08] px-2 py-1 text-[8px] capitalize text-[var(--muted)]">{status}</span></>;
  return href ? <Link href={href} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.018] p-3 transition hover:border-white/[0.11] hover:bg-white/[0.035]">{body}</Link> : <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.018] p-3">{body}</div>;
}

export function MemoryCard({ title, content, classification, sensitivity, reviewStatus, source }: { title: string; content: string; classification: string; sensitivity: string; reviewStatus: string; source?: string | null }) {
  const colors: Record<string, string> = { fact: "text-emerald-200 bg-emerald-300/8 border-emerald-300/15", inference: "text-sky-200 bg-sky-300/8 border-sky-300/15", opinion: "text-violet-200 bg-violet-300/8 border-violet-300/15", recommendation: "text-amber-200 bg-amber-300/8 border-amber-300/15" };
  return <article className="rounded-2xl border border-white/[0.07] bg-white/[0.018] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-medium text-white">{title}</p><div className="mt-2 flex flex-wrap gap-1.5"><span className={`rounded-md border px-2 py-1 text-[8px] font-semibold uppercase tracking-wider ${colors[classification] ?? colors.opinion}`}>{classification}</span><span className="rounded-md border border-white/[0.07] px-2 py-1 text-[8px] uppercase tracking-wider text-[var(--muted)]">{sensitivity}</span></div></div><span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[8px] uppercase tracking-wider ${reviewStatus === "pending_review" ? "border-amber-300/20 bg-amber-300/8 text-amber-200" : "border-white/[0.08] text-[var(--muted)]"}`}><span className={`size-1 rounded-full ${reviewStatus === "pending_review" ? "bg-amber-300" : "bg-[var(--ready)]"}`} />{reviewStatus.replaceAll("_", " ")}</span></div><p className="mt-4 line-clamp-3 text-xs leading-5 text-[var(--muted)]">{content}</p><p className="mt-4 border-t border-white/[0.06] pt-3 text-[9px] text-[var(--muted-2)]">Source · {source ?? "Human-authored context"}</p></article>;
}
