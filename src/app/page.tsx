import Link from "next/link";

export default function Home() {
  const agents = ["CEO", "Research", "CMO", "Sales", "Analyst"];

  return (
    <main className="min-h-screen overflow-hidden bg-[#07110f] text-[#eff8f3]">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8 sm:px-10 lg:px-16">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-[#b9f46b] font-mono text-sm font-bold text-[#07110f]">F</span>
            <span className="text-sm font-semibold tracking-[0.18em]">FUSION AI OS</span>
          </div>
          <span className="rounded-full border border-[#b9f46b]/30 bg-[#b9f46b]/10 px-3 py-1.5 font-mono text-xs text-[#b9f46b]">BATCH 0 · FOUNDATION</span>
        </header>

        <section className="grid flex-1 items-center gap-14 py-20 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="mb-5 font-mono text-xs uppercase tracking-[0.25em] text-[#8da39b]">Multi-tenant by design · Human-governed by default</p>
            <h1 className="max-w-4xl text-5xl font-semibold leading-[1.02] tracking-[-0.05em] sm:text-7xl">
              One operating memory.<br />A team of <span className="text-[#b9f46b]">AI specialists.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-[#a9bbb4]">
              The architectural foundation for Fusion Ventures&apos; AI Business Operating System—built to turn research, go-to-market work, measurement, and executive decisions into a governed learning loop.
            </p>
            <div className="mt-10 flex flex-wrap gap-2">
              {agents.map((agent, index) => (
                <span key={agent} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-[#dce8e2]">
                  <span className="mr-2 font-mono text-[#6c837a]">0{index + 1}</span>{agent}
                </span>
              ))}
            </div>
            <Link href="/login" className="mt-8 inline-flex rounded-xl bg-[#b9f46b] px-5 py-3 text-sm font-semibold text-[#07110f]">Open secure workspace</Link>
          </div>

          <div className="relative rounded-3xl border border-white/10 bg-[#0d1a17] p-6 shadow-2xl shadow-black/30 sm:p-8">
            <div className="absolute -right-20 -top-20 size-56 rounded-full bg-[#b9f46b]/10 blur-3xl" />
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#b9f46b]">Operating loop</p>
            <ol className="mt-7 space-y-3">
              {["Research finds signal", "CMO shapes the narrative", "Sales converts demand", "Analyst measures outcomes", "CEO sets the next priority"].map((step, index) => (
                <li key={step} className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.06] font-mono text-xs text-[#b9f46b]">{index + 1}</span>
                  <span className="text-sm font-medium">{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-5 rounded-2xl border border-dashed border-[#b9f46b]/35 bg-[#b9f46b]/[0.06] px-5 py-4 text-sm text-[#cfe8d9]">
              Verified learnings return to shared memory—with provenance, permissions, and a complete audit trail.
            </div>
          </div>
        </section>

        <footer className="flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-[#6f857d] sm:flex-row sm:justify-between">
          <span>Architecture bootstrap only. No production resources connected.</span>
          <span className="font-mono">NEXT.JS · SUPABASE · OPENAI</span>
        </footer>
      </div>
    </main>
  );
}
