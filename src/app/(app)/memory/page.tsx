import { getOrganizationContext } from "@/lib/auth/context";

import { createMemoryAction, reviewMemoryAction } from "./actions";

type MemoryPageProps = { searchParams: Promise<{ created?: string; error?: string; reviewed?: string }> };

export default async function MemoryPage({ searchParams }: MemoryPageProps) {
  const { current, supabase } = await getOrganizationContext();
  const params = await searchParams;
  const [{ data: memories }, { data: documents }, { data: ventures }] = await Promise.all([
    supabase.from("shared_memories").select("id,title,truth_classification,sensitivity,review_status,content,created_at,rejection_reason").eq("organization_id", current.id).is("archived_at", null).order("created_at", { ascending: false }),
    supabase.from("knowledge_documents").select("id,title").eq("organization_id", current.id).neq("status", "archived").order("title"),
    supabase.from("ventures").select("id,name").eq("organization_id", current.id).eq("status", "active").order("name"),
  ]);

  return (
    <section className="space-y-8">
      <div><h1 className="text-3xl font-semibold">Governed shared memory</h1><p className="mt-2 text-sm text-[#92a69e]">Manual assertions remain classified, sourced, and reviewable. Agent-authored facts cannot enter accepted state directly.</p></div>
      {params.created || params.reviewed ? <p className="rounded-xl bg-[#b9f46b]/10 px-4 py-3 text-sm text-[#cceea0]">Memory state saved.</p> : null}
      {params.error ? <p className="rounded-xl bg-red-400/10 px-4 py-3 text-sm text-red-200">The memory operation was denied or invalid.</p> : null}
      <form action={createMemoryAction} className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">Title<input name="title" required className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <label className="text-sm">Truth classification<select name="truth_classification" className="mt-2 w-full rounded-lg border border-white/10 bg-[#10201b] px-3 py-2">{["fact", "inference", "opinion", "recommendation"].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="text-sm">Sensitivity<select name="sensitivity" defaultValue="internal" className="mt-2 w-full rounded-lg border border-white/10 bg-[#10201b] px-3 py-2">{["public", "internal", "confidential", "restricted"].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="text-sm">Memory type<input name="memory_type" defaultValue="insight" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <label className="text-sm">Department/context<input name="department" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <label className="text-sm">Importance (0–1)<input name="importance" type="number" min="0" max="1" step="0.01" defaultValue="0.5" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <label className="text-sm">Confidence (fact/inference)<input name="confidence" type="number" min="0" max="1" step="0.01" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <label className="text-sm">Venture<select name="venture_id" defaultValue="" className="mt-2 w-full rounded-lg border border-white/10 bg-[#10201b] px-3 py-2"><option value="">Corporate / all ventures</option>{ventures?.map((venture) => <option key={venture.id} value={venture.id}>{venture.name}</option>)}</select></label>
        <label className="text-sm">Document provenance<select name="document_id" defaultValue="" className="mt-2 w-full rounded-lg border border-white/10 bg-[#10201b] px-3 py-2"><option value="">Human-authored source</option>{documents?.map((document) => <option key={document.id} value={document.id}>{document.title}</option>)}</select></label>
        <label className="text-sm sm:col-span-2">Source URL (optional)<input name="source_uri" type="url" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <label className="text-sm sm:col-span-2">Content<textarea name="content" required rows={6} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <button className="rounded-lg bg-[#b9f46b] px-4 py-2 font-semibold text-[#07110f] sm:col-span-2">Create pending memory</button>
      </form>
      <div className="space-y-3">
        {memories?.length ? memories.map((memory) => (
          <article key={memory.id} className="rounded-2xl border border-white/10 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-medium">{memory.title}</h2><p className="mt-1 text-xs text-[#84978f]">{memory.truth_classification} · {memory.sensitivity} · {memory.review_status}</p></div></div>
            <p className="mt-3 text-sm leading-6 text-[#b8c7c1]">{memory.content}</p>
            {memory.review_status === "pending_review" ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <form action={reviewMemoryAction}><input type="hidden" name="memory_id" value={memory.id} /><input type="hidden" name="decision" value="accepted" /><button className="rounded-lg bg-[#b9f46b]/15 px-3 py-2 text-xs text-[#cceea0]">Accept</button></form>
                <form action={reviewMemoryAction} className="flex gap-2"><input type="hidden" name="memory_id" value={memory.id} /><input type="hidden" name="decision" value="rejected" /><input name="rejection_reason" required placeholder="Rejection reason" className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs" /><button className="rounded-lg bg-red-400/10 px-3 py-2 text-xs text-red-200">Reject</button></form>
              </div>
            ) : null}
          </article>
        )) : <p className="text-sm text-[#84978f]">No visible memories.</p>}
      </div>
    </section>
  );
}
