import { getOrganizationContext } from "@/lib/auth/context";

export default async function WorkspacePage() {
  const { current, supabase } = await getOrganizationContext();
  const [agents, documents, memories] = await Promise.all([
    supabase.from("agents").select("id", { count: "exact", head: true }).eq("organization_id", current.id),
    supabase.from("knowledge_documents").select("id", { count: "exact", head: true }).eq("organization_id", current.id),
    supabase.from("shared_memories").select("id", { count: "exact", head: true }).eq("organization_id", current.id),
  ]);

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#b9f46b]">Current organization</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">{current.name}</h1>
      <p className="mt-3 max-w-2xl text-[#9bafa7]">Tenant-scoped knowledge and memory foundation. Agent execution remains disabled in Batch 1.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[["Agent identities", agents.count ?? 0], ["Documents", documents.count ?? 0], ["Memories", memories.count ?? 0]].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><p className="text-sm text-[#8da39b]">{label}</p><p className="mt-2 text-3xl font-semibold">{value}</p></div>
        ))}
      </div>
    </section>
  );
}
