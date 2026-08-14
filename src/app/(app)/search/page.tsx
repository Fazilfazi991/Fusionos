import { EmptyState, PageHeader, SectionHeading } from "@/components/fusion-ui";
import { Icon } from "@/components/fusion-icons";
import { getOrganizationContext } from "@/lib/auth/context";
import { embedContent } from "@/lib/knowledge/embedding";

type SearchPageProps = { searchParams: Promise<{ q?: string; venture?: string }> };

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { current, supabase } = await getOrganizationContext();
  const { q = "", venture = "" } = await searchParams;
  const query = q.trim().slice(0, 240);
  const { data: ventures } = await supabase.from("ventures").select("id,name").eq("organization_id", current.id).eq("status", "active").order("name");
  const ventureNames = new Map(ventures?.map((item) => [item.id, item.name]) ?? []);
  const ventureId = ventures?.some((item) => item.id === venture) ? venture : "";

  let memories: Array<{ id: string; title: string; content: string; truth_classification: string; sensitivity: string; venture_id: string | null; review_status: string }> = [];
  let documents: Array<{ id: string; title: string; source_type: string; source_uri: string | null; sensitivity: string; status: string; venture_id: string | null }> = [];
  let chunks: Array<{ chunk_id: string; document_id: string; venture_id: string | null; document_title: string; content: string; similarity: number; sensitivity: string }> = [];
  let textChunks: Array<{ id: string; document_id: string; content: string }> = [];
  let chunkDocuments: Array<{ id: string; title: string; sensitivity: string; venture_id: string | null }> = [];
  let sources: Array<{ memory_id: string; source_type: string; document_id: string | null; source_uri: string | null }> = [];
  let semanticUnavailable = false;

  if (query) {
    let memoryRequest = supabase.from("shared_memories").select("id,title,content,truth_classification,sensitivity,venture_id,review_status").eq("organization_id", current.id).eq("review_status", "accepted").is("archived_at", null).textSearch("search_vector", query, { config: "english", type: "websearch" }).limit(20);
    let documentRequest = supabase.from("knowledge_documents").select("id,title,source_type,source_uri,sensitivity,status,venture_id").eq("organization_id", current.id).is("deleted_at", null).ilike("title", `%${query}%`).limit(20);
    const chunkRequest = supabase.from("knowledge_chunks").select("id,document_id,content").eq("organization_id", current.id).textSearch("search_vector", query, { config: "english", type: "websearch" }).limit(20);
    if (ventureId) {
      memoryRequest = memoryRequest.or(`venture_id.is.null,venture_id.eq.${ventureId}`);
      documentRequest = documentRequest.or(`venture_id.is.null,venture_id.eq.${ventureId}`);
    }
    const [memoryResult, documentResult, chunkResult] = await Promise.all([memoryRequest, documentRequest, chunkRequest]);
    memories = memoryResult.data ?? [];
    documents = documentResult.data ?? [];
    textChunks = chunkResult.data ?? [];
    if (textChunks.length) {
      const chunkDocumentResult = await supabase.from("knowledge_documents").select("id,title,sensitivity,venture_id").eq("organization_id", current.id).in("id", [...new Set(textChunks.map((chunk) => chunk.document_id))]);
      chunkDocuments = chunkDocumentResult.data ?? [];
      if (ventureId) textChunks = textChunks.filter((chunk) => { const document = chunkDocuments.find((item) => item.id === chunk.document_id); return document && (!document.venture_id || document.venture_id === ventureId); });
    }
    if (memories.length) {
      const sourceResult = await supabase.from("memory_sources").select("memory_id,source_type,document_id,source_uri").eq("organization_id", current.id).in("memory_id", memories.map((memory) => memory.id));
      sources = sourceResult.data ?? [];
    }
    if (process.env.OPENAI_API_KEY) {
      const embedded = await embedContent(query);
      const { data } = await supabase.rpc("search_knowledge", { p_match_count: 10, p_min_similarity: 0.5, p_organization_id: current.id, p_query_embedding: JSON.stringify(embedded.embedding), p_venture_id: ventureId || undefined });
      chunks = data ?? [];
    } else {
      semanticUnavailable = true;
    }
  }

  const documentById = new Map(documents.map((document) => [document.id, document]));
  const chunkDocumentById = new Map(chunkDocuments.map((document) => [document.id, document]));
  const totalResults = memories.length + documents.length + textChunks.length + chunks.length;
  const sourceForMemory = (memoryId: string) => sources.find((source) => source.memory_id === memoryId);

  return <div className="page-enter space-y-7"><PageHeader eyebrow="Unified retrieval" title="Organizational Search" description="Search accepted memory, registered documents, and tenant-scoped knowledge without moving vector queries into the browser." />
    <form className="surface p-3" role="search"><div className="flex flex-col gap-2 md:flex-row"><label className="relative min-w-0 flex-1"><span className="sr-only">Search organizational knowledge</span><Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--muted-2)]" /><input name="q" defaultValue={query} required maxLength={240} placeholder="Search knowledge, documents, and memory..." className="field h-11 pl-10 text-sm" /></label><select name="venture" defaultValue={ventureId} aria-label="Filter by venture" className="field h-11 md:w-56"><option value="">All authorized ventures</option>{ventures?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button className="primary-button h-11 px-6">Search</button></div></form>
    {semanticUnavailable && query ? <div className="flex gap-3 rounded-xl border border-sky-300/12 bg-sky-300/[0.035] px-4 py-3"><Icon name="spark" className="mt-0.5 size-4 shrink-0 text-sky-200" /><div><p className="text-xs font-medium text-sky-100">Semantic ranking is inactive</p><p className="mt-1 text-[10px] leading-5 text-[var(--muted)]">No local OpenAI key is configured. Full-text memory, chunk, and document-title search remain available.</p></div></div> : null}
    {!query ? <section className="surface"><EmptyState icon="search" title="Search the organization&apos;s governed context" description="Results retain their document, venture, sensitivity, review state, and provenance boundaries." /></section> : totalResults === 0 ? <section className="surface"><EmptyState icon="search" title={`No results for “${query}”`} description="Try a broader term or choose a different authorized venture. No cross-tenant results are searched." /></section> : <div className="space-y-6"><div className="flex items-center justify-between"><p className="text-xs text-[var(--muted)]"><span className="font-medium text-white">{totalResults}</span> visible results for <span className="text-white">“{query}”</span></p><p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[var(--muted-2)]">RLS-filtered · {current.name}</p></div>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="surface overflow-hidden"><div className="border-b border-white/[0.06] px-5 py-4"><SectionHeading title="Accepted memory" description="Governed organizational statements." meta={`${memories.length} results`} /></div>{memories.length ? <div className="divide-y divide-white/[0.055]">{memories.map((memory) => { const source = sourceForMemory(memory.id); return <article key={memory.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-medium text-white">{memory.title}</p><p className="mt-2 text-xs leading-5 text-[var(--muted)]">{memory.content}</p></div><span className="rounded-md border border-white/[0.08] px-2 py-1 text-[8px] uppercase tracking-wider text-[var(--muted)]">{memory.truth_classification}</span></div><div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-white/[0.055] pt-3 text-[9px] text-[var(--muted-2)]"><span>Sensitivity · {memory.sensitivity}</span><span>Venture · {memory.venture_id ? ventureNames.get(memory.venture_id) ?? "Scoped" : "Corporate"}</span><span>Source · {source?.document_id ? documentById.get(source.document_id)?.title ?? "Document" : source?.source_uri ?? source?.source_type ?? "Not visible"}</span></div></article>; })}</div> : <EmptyState icon="database" title="No accepted memory matches" description="Pending and rejected memories are intentionally excluded from search results." compact />}</section>
        <section className="surface overflow-hidden"><div className="border-b border-white/[0.06] px-5 py-4"><SectionHeading title="Documents" description="Registered source records matching by title." meta={`${documents.length} results`} /></div>{documents.length ? <div className="divide-y divide-white/[0.055]">{documents.map((document) => <article key={document.id} className="flex gap-3 p-5"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-[var(--muted)]"><Icon name="document" className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-3"><p className="truncate text-sm font-medium text-white">{document.title}</p><span className="rounded-md border border-white/[0.08] px-2 py-1 text-[8px] capitalize text-[var(--muted)]">{document.status}</span></div><p className="mt-2 text-[9px] uppercase tracking-wider text-[var(--muted-2)]">{document.source_type} · {document.sensitivity} · {document.venture_id ? ventureNames.get(document.venture_id) ?? "Scoped venture" : "Corporate"}</p>{document.source_uri ? <p className="mt-2 truncate text-[10px] text-[var(--muted)]">{document.source_uri}</p> : null}</div></article>)}</div> : <EmptyState icon="document" title="No document title matches" description="Content matches may still appear in source chunks." compact />}</section>
      </div>
      <section className="surface overflow-hidden"><div className="border-b border-white/[0.06] px-5 py-4"><SectionHeading title="Knowledge source chunks" description={chunks.length ? "Semantic results ranked server-side by vector similarity." : "Full-text matches from extracted document content."} meta={`${chunks.length + textChunks.length} results`} /></div>{chunks.length || textChunks.length ? <div className="grid gap-3 p-4 md:grid-cols-2">{chunks.map((chunk) => <article key={`semantic-${chunk.chunk_id}`} className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4"><div className="flex items-start justify-between gap-3"><p className="text-xs font-medium text-white">{chunk.document_title}</p><span className="rounded-full bg-[var(--accent)] px-2 py-1 font-mono text-[8px] font-semibold text-[#07110f]">{chunk.similarity.toFixed(3)}</span></div><p className="mt-3 line-clamp-5 text-xs leading-5 text-[var(--muted)]">{chunk.content}</p><p className="mt-4 border-t border-white/[0.06] pt-3 text-[9px] text-[var(--muted-2)]">Semantic · {chunk.sensitivity} · {chunk.venture_id ? ventureNames.get(chunk.venture_id) ?? "Scoped" : "Corporate"}</p></article>)}{textChunks.filter((chunk) => !chunks.some((semantic) => semantic.chunk_id === chunk.id)).map((chunk) => { const document = chunkDocumentById.get(chunk.document_id); return <article key={`text-${chunk.id}`} className="rounded-2xl border border-white/[0.07] bg-white/[0.018] p-4"><p className="text-xs font-medium text-white">{document?.title ?? "Visible knowledge document"}</p><p className="mt-3 line-clamp-5 text-xs leading-5 text-[var(--muted)]">{chunk.content}</p><p className="mt-4 border-t border-white/[0.06] pt-3 text-[9px] uppercase tracking-wider text-[var(--muted-2)]">Full-text · {document?.sensitivity ?? "visible"} · {document?.venture_id ? ventureNames.get(document.venture_id) ?? "Scoped" : "Corporate"}</p></article>; })}</div> : <EmptyState icon="knowledge" title="No source chunk matches" description="Register extracted text in the Knowledge Vault to make source content searchable." compact />}</section>
    </div>}
  </div>;
}
