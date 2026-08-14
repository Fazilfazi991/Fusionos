import { getOrganizationContext } from "@/lib/auth/context";
import { embedContent } from "@/lib/knowledge/embedding";

type SearchPageProps = {
  searchParams: Promise<{ q?: string; venture?: string }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { current, supabase } = await getOrganizationContext();
  const { q = "", venture = "" } = await searchParams;
  const query = q.trim();
  const { data: ventures } = await supabase
    .from("ventures")
    .select("id,name")
    .eq("organization_id", current.id)
    .eq("status", "active")
    .order("name");

  let memories: Array<{
    id: string;
    title: string;
    content: string;
    truth_classification: string;
    sensitivity: string;
  }> = [];
  let chunks: Array<{
    chunk_id: string;
    document_id: string;
    document_title: string;
    content: string;
    similarity: number;
    sensitivity: string;
  }> = [];
  let semanticUnavailable = false;

  if (query) {
    const memoryRequest = supabase
      .from("shared_memories")
      .select("id,title,content,truth_classification,sensitivity")
      .eq("organization_id", current.id)
      .eq("review_status", "accepted")
      .is("archived_at", null)
      .textSearch("search_vector", query, { config: "english", type: "websearch" })
      .limit(20);
    const { data } = venture
      ? await memoryRequest.or(`venture_id.is.null,venture_id.eq.${venture}`)
      : await memoryRequest;
    memories = data ?? [];

    if (process.env.OPENAI_API_KEY) {
      const embedded = await embedContent(query);
      const { data: semanticData } = await supabase.rpc("search_knowledge", {
        p_match_count: 10,
        p_min_similarity: 0.5,
        p_organization_id: current.id,
        p_query_embedding: JSON.stringify(embedded.embedding),
        p_venture_id: venture || null,
      });
      chunks = semanticData ?? [];
    } else {
      semanticUnavailable = true;
    }
  }

  return (
    <section className="space-y-8">
      <div><h1 className="text-3xl font-semibold">Organizational search</h1><p className="mt-2 text-sm text-[#92a69e]">Accepted memories use full-text search. Embedded document chunks use the audited tenant-scoped semantic RPC when an OpenAI key is configured.</p></div>
      <form className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-[1fr_240px_auto]">
        <input name="q" defaultValue={query} required placeholder="Search accepted knowledge" className="rounded-lg border border-white/10 bg-black/20 px-3 py-2" />
        <select name="venture" defaultValue={venture} className="rounded-lg border border-white/10 bg-[#10201b] px-3 py-2"><option value="">All authorized ventures</option>{ventures?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <button className="rounded-lg bg-[#b9f46b] px-5 py-2 font-semibold text-[#07110f]">Search</button>
      </form>
      {semanticUnavailable && query ? <p className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">Semantic document search is inactive because no local OpenAI key is configured. Accepted-memory search remains available.</p> : null}
      <div className="grid gap-8 lg:grid-cols-2">
        <div><h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#8da39b]">Accepted memories</h2>{memories.length ? memories.map((memory) => <article key={memory.id} className="mb-3 rounded-xl border border-white/10 p-4"><p className="font-medium">{memory.title}</p><p className="mt-2 text-sm text-[#a9bbb4]">{memory.content}</p><p className="mt-3 text-xs text-[#73877f]">{memory.truth_classification} · {memory.sensitivity} · memory {memory.id}</p></article>) : <p className="text-sm text-[#73877f]">No matching accepted memories.</p>}</div>
        <div><h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#8da39b]">Source chunks</h2>{chunks.length ? chunks.map((chunk) => <article key={chunk.chunk_id} className="mb-3 rounded-xl border border-white/10 p-4"><p className="font-medium">{chunk.document_title}</p><p className="mt-2 text-sm text-[#a9bbb4]">{chunk.content}</p><p className="mt-3 text-xs text-[#73877f]">similarity {chunk.similarity.toFixed(3)} · {chunk.sensitivity} · document {chunk.document_id} · chunk {chunk.chunk_id}</p></article>) : <p className="text-sm text-[#73877f]">No matching semantic chunks.</p>}</div>
      </div>
    </section>
  );
}
