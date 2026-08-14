import { getOrganizationContext } from "@/lib/auth/context";

import { archiveDocumentAction, registerDocumentAction } from "./actions";

type KnowledgePageProps = { searchParams: Promise<{ created?: string; error?: string }> };

export default async function KnowledgePage({ searchParams }: KnowledgePageProps) {
  const { current, supabase } = await getOrganizationContext();
  const params = await searchParams;
  const [{ data: documents }, { data: ventures }] = await Promise.all([
    supabase.from("knowledge_documents").select("id,title,source_type,sensitivity,status,created_at,storage_path").eq("organization_id", current.id).is("deleted_at", null).order("created_at", { ascending: false }),
    supabase.from("ventures").select("id,name").eq("organization_id", current.id).eq("status", "active").order("name"),
  ]);

  return (
    <section className="space-y-8">
      <div><h1 className="text-3xl font-semibold">Knowledge documents</h1><p className="mt-2 text-sm text-[#92a69e]">Register metadata, upload to the private tenant bucket, and optionally create a searchable text chunk.</p></div>
      {params.created ? <p className="rounded-xl bg-[#b9f46b]/10 px-4 py-3 text-sm text-[#cceea0]">Document registered.</p> : null}
      {params.error ? <p className="rounded-xl bg-red-400/10 px-4 py-3 text-sm text-red-200">The document operation was denied or could not be completed.</p> : null}
      <form action={registerDocumentAction} className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">Title<input name="title" required className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <label className="text-sm">Sensitivity<select name="sensitivity" defaultValue="internal" className="mt-2 w-full rounded-lg border border-white/10 bg-[#10201b] px-3 py-2">{["public", "internal", "confidential", "restricted"].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="text-sm">Venture<select name="venture_id" defaultValue="" className="mt-2 w-full rounded-lg border border-white/10 bg-[#10201b] px-3 py-2"><option value="">Corporate / all ventures</option>{ventures?.map((venture) => <option key={venture.id} value={venture.id}>{venture.name}</option>)}</select></label>
        <label className="text-sm sm:col-span-2">Source URL (optional)<input name="source_uri" type="url" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <label className="text-sm sm:col-span-2">Private file (optional)<input name="file" type="file" className="mt-2 block w-full text-sm text-[#9eb0a8]" /></label>
        <label className="text-sm sm:col-span-2">Extracted/plain text (optional)<textarea name="content" rows={6} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2" /></label>
        <button className="rounded-lg bg-[#b9f46b] px-4 py-2 font-semibold text-[#07110f] sm:col-span-2">Register document</button>
      </form>
      <div className="overflow-hidden rounded-2xl border border-white/10">
        {documents?.length ? documents.map((document) => (
          <article key={document.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 last:border-0">
            <div><h2 className="font-medium">{document.title}</h2><p className="mt-1 text-xs text-[#84978f]">{document.source_type} · {document.sensitivity} · {document.status}</p></div>
            {document.status !== "archived" ? <form action={archiveDocumentAction}><input type="hidden" name="document_id" value={document.id} /><button className="text-xs text-[#9eb0a8]">Archive</button></form> : null}
          </article>
        )) : <p className="px-5 py-8 text-sm text-[#84978f]">No visible documents.</p>}
      </div>
    </section>
  );
}
