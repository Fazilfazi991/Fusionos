import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader, SectionHeading } from "@/components/fusion-ui";
import { getOrganizationContext } from "@/lib/auth/context";

type Job = { id: string; job_type: string; status: string; created_at: string; claimed_at: string | null; started_at: string | null; completed_at: string | null; failed_at: string | null; result: unknown; error: unknown; assigned_worker_id: string | null };
type Event = { id: number; event_type: string; created_at: string };
type Query = { eq: (column: string, value: string) => Query; maybeSingle: () => Promise<{ data: unknown | null }>; order: (column: string) => Promise<{ data: unknown[] | null }> };
type WorkerDatabase = { from: (table: string) => { select: (columns: string) => Query } };

export default async function WorkerJobPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params; const { current, supabase } = await getOrganizationContext();
  const db = supabase as unknown as WorkerDatabase;
  const jobQuery = db.from("worker_jobs").select("*").eq("id", jobId).eq("organization_id", current.id).maybeSingle();
  const eventsQuery = db.from("worker_job_events").select("*").eq("job_id", jobId).eq("organization_id", current.id).order("created_at");
  const [{ data: rawJob }, { data: rawEvents }] = await Promise.all([jobQuery, eventsQuery]); const job = rawJob as Job | null; if (!job) notFound(); const events = (rawEvents ?? []) as Event[];
  const stamp = (value: string | null) => value ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "medium" }).format(new Date(value)) : "—";
  return <div className="page-enter space-y-7"><PageHeader eyebrow="Operate · Worker job" title={`JOB-${job.id.slice(0, 8)}`} description="Tenant-scoped worker execution record. Tokens and credentials are never included in this view." action={<Link href="/workers" className="rounded-xl border border-white/[0.08] px-3 py-2 text-xs text-[var(--muted)] hover:text-white">Back to workers</Link>} />
    <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]"><section className="surface p-5"><SectionHeading title="Execution record" meta={job.status} /><dl className="mt-5 grid gap-4 sm:grid-cols-2 text-xs">{[["Type", job.job_type], ["Status", job.status], ["Created", stamp(job.created_at)], ["Claimed", stamp(job.claimed_at)], ["Started", stamp(job.started_at)], ["Completed", stamp(job.completed_at)], ["Failed", stamp(job.failed_at)], ["Worker", job.assigned_worker_id ? `WORKER-${job.assigned_worker_id.slice(0, 8)}` : "Awaiting claim"]].map(([label, value]) => <div key={label}><dt className="text-[9px] uppercase tracking-wider text-[var(--muted-2)]">{label}</dt><dd className="mt-1 capitalize text-[var(--text)]">{value}</dd></div>)}</dl><div className="mt-6 border-t border-white/[0.06] pt-5"><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-2)]">Result</p><pre className="mt-3 max-h-[420px] overflow-auto rounded-xl border border-white/[0.06] bg-black/20 p-4 text-[11px] leading-5 text-emerald-100">{JSON.stringify(job.result ?? job.error ?? { pending: true }, null, 2)}</pre></div></section>
      <section className="surface p-5"><SectionHeading title="Event timeline" description="Every state transition is recorded by the worker service." /><ol className="mt-5 space-y-0">{events.map((event, index) => <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">{index < events.length - 1 ? <span className="absolute left-[7px] top-4 h-[calc(100%-1rem)] w-px bg-white/[0.08]" /> : null}<span className="relative z-10 mt-1 size-3 rounded-full bg-[var(--accent)]" /><div><p className="text-xs font-medium capitalize text-white">{event.event_type.replaceAll("_", " ")}</p><p className="mt-1 text-[9px] text-[var(--muted-2)]">{stamp(event.created_at)}</p></div></li>)}{!events.length ? <li className="text-xs text-[var(--muted)]">No events have been retained yet.</li> : null}</ol></section></div></div>;
}
