"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Icon, FusionMark, type IconName } from "@/components/fusion-icons";

type ShellAgent = {
  id: string;
  key: string;
  name: string;
  department: string;
  status: "Configured" | "Ready" | "Idle";
};

type Organization = { id: string; name: string };

type AppShellProps = {
  agents: ShellAgent[];
  children: ReactNode;
  currentOrganization: Organization;
  organizations: Organization[];
  selectOrganizationAction: (formData: FormData) => void | Promise<void>;
  logoutAction: () => void | Promise<void>;
  userEmail: string;
};

const primaryNav: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/workspace", label: "Command Center", icon: "command" },
  { href: "/agents", label: "Agents", icon: "agents" },
];

const operatingNav: Array<{ href?: string; label: string; icon: IconName }> = [
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/workers", label: "Compute", icon: "compute" },
  { label: "Schedule", icon: "calendar" },
  { label: "Tools", icon: "tools" },
];

const businessNav: Array<{ href?: string; label: string; icon: IconName }> = [
  { href: "/leads", label: "Lead Pipeline", icon: "leads" },
  { label: "Content Analytics", icon: "analytics" },
  { href: "/content", label: "Content", icon: "content" },
];

const knowledgeNav: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/knowledge", label: "Knowledge Vault", icon: "knowledge" },
  { href: "/search", label: "Search", icon: "search" },
];

const agentVisuals: Record<string, { shortName: string; icon: IconName }> = {
  ceo: { shortName: "CEO", icon: "spark" },
  research: { shortName: "Research", icon: "research" },
  cmo: { shortName: "CMO", icon: "content" },
  sales: { shortName: "Sales", icon: "sales" },
  data_analyst: { shortName: "Data Analyst", icon: "analytics" },
};

function NavGroup({ label, items, pathname, onNavigate }: { label?: string; items: Array<{ href?: string; label: string; icon: IconName }>; pathname: string; onNavigate: () => void }) {
  return (
    <div className="space-y-1">
      {label ? <p className="px-3 pb-2 pt-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--muted-2)]">{label}</p> : null}
      {items.map((item) => {
        const active = item.href ? pathname === item.href || (item.href !== "/workspace" && pathname.startsWith(item.href)) : false;
        const className = `group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? "bg-[var(--accent-soft)] text-[var(--text)]" : "text-[var(--muted)] hover:bg-white/[0.045] hover:text-[var(--text)]"}`;
        const content = <><Icon name={item.icon} className={`size-[17px] ${active ? "text-[var(--accent)]" : "text-[var(--muted-2)] group-hover:text-[var(--muted)]"}`} /><span className="truncate">{item.label}</span>{!item.href ? <span className="ml-auto rounded-full border border-white/8 px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-[var(--muted-2)]">Soon</span> : null}</>;
        return item.href ? <Link key={item.label} href={item.href} onClick={onNavigate} className={className}>{content}</Link> : <span key={item.label} aria-disabled="true" className={`${className} cursor-not-allowed opacity-70`}>{content}</span>;
      })}
    </div>
  );
}

export function AppShell({ agents, children, currentOrganization, organizations, selectOrganizationAction, logoutAction, userEmail }: AppShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const userInitials = userEmail.split("@")[0]?.split(/[._-]/).map((part) => part[0]?.toUpperCase()).join("").slice(0, 2) || "U";

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text)]">
      <a href="#main-content" className="sr-only z-[100] rounded-md bg-white px-4 py-2 text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <div className="fixed inset-x-0 top-0 z-50 flex h-16 items-center border-b border-white/[0.07] bg-[rgba(6,10,19,.9)] px-4 backdrop-blur-xl lg:hidden">
        <button type="button" onClick={() => setSidebarOpen(true)} className="focus-ring mr-3 rounded-lg p-2 text-[var(--muted)]" aria-label="Open navigation"><Icon name="menu" className="size-5" /></button>
        <Link href="/workspace" className="flex items-center gap-2.5"><FusionMark className="size-7 text-[var(--accent)]" /><span className="text-sm font-semibold tracking-[0.13em]">FUSION AI OS</span></Link>
      </div>

      {sidebarOpen ? <button className="fixed inset-0 z-[55] bg-black/70 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close navigation overlay" /> : null}

      <aside className={`fixed inset-y-0 left-0 z-[60] flex w-[248px] flex-col border-r border-white/[0.07] bg-[var(--sidebar)] transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[74px] items-center justify-between border-b border-white/[0.06] px-5">
          <Link href="/workspace" onClick={() => setSidebarOpen(false)} className="flex items-center gap-3"><FusionMark className="size-8 text-[var(--accent)]" /><div><p className="text-[13px] font-semibold tracking-[0.14em]">FUSION AI</p><p className="text-[9px] uppercase tracking-[0.32em] text-[var(--muted-2)]">Operating System</p></div></Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="rounded-lg p-2 text-[var(--muted)] lg:hidden" aria-label="Close navigation"><Icon name="x" className="size-4" /></button>
        </div>

        <nav aria-label="Primary navigation" className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <NavGroup items={primaryNav} pathname={pathname} onNavigate={() => setSidebarOpen(false)} />
          <NavGroup label="Operate" items={operatingNav} pathname={pathname} onNavigate={() => setSidebarOpen(false)} />
          <NavGroup label="Business" items={businessNav} pathname={pathname} onNavigate={() => setSidebarOpen(false)} />
          <NavGroup label="Intelligence" items={knowledgeNav} pathname={pathname} onNavigate={() => setSidebarOpen(false)} />
          <NavGroup label="System" items={[{ label: "Settings", icon: "settings" }]} pathname={pathname} onNavigate={() => setSidebarOpen(false)} />
        </nav>

        <div className="border-t border-white/[0.07] p-3">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3">
            <form action={selectOrganizationAction} className="space-y-2">
              <label htmlFor="organization_id" className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--muted-2)]"><span className="size-1.5 rounded-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]" />Current organization</label>
              <div className="relative"><select id="organization_id" name="organization_id" defaultValue={currentOrganization.id} onChange={(event) => event.currentTarget.form?.requestSubmit()} className="focus-ring w-full appearance-none bg-transparent pr-7 text-sm font-medium text-[var(--text)] outline-none">{organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}</select><Icon name="arrow" className="pointer-events-none absolute right-1 top-1/2 size-3 -translate-y-1/2 rotate-90 text-[var(--muted-2)]" /></div>
            </form>
            <div className="mt-3 flex items-center gap-3 border-t border-white/[0.06] pt-3">
              <div className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#9af4c5] to-[#6f8df4] text-[10px] font-bold text-[#071017]">{userInitials}</div>
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{userEmail}</p><p className="mt-0.5 text-[10px] text-[var(--muted-2)]">Authenticated member</p></div>
              <form action={logoutAction}><button className="focus-ring rounded-lg p-1.5 text-[var(--muted-2)] transition hover:bg-white/5 hover:text-white" aria-label="Log out"><Icon name="arrow" className="size-4" /></button></form>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-40 hidden h-[74px] items-center border-b border-white/[0.07] bg-[rgba(7,11,20,.86)] px-6 backdrop-blur-xl lg:flex xl:px-8">
          <nav aria-label="Agent navigation" className="flex w-full items-center gap-2 overflow-x-auto py-2">
            <p className="mr-2 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--muted-2)]">Agent network</p>
            {agents.map((agent) => {
              const visual = agentVisuals[agent.key] ?? { shortName: agent.name, icon: "agents" as IconName };
              const active = pathname === `/agents/${agent.id}`;
              return <Link key={agent.id} href={`/agents/${agent.id}`} className={`group flex min-w-[132px] items-center gap-2.5 rounded-xl border px-3 py-2 transition ${agent.key === "ceo" ? "border-[var(--accent-border)] bg-[var(--accent-soft)]" : active ? "border-white/15 bg-white/[0.06]" : "border-transparent hover:border-white/[0.08] hover:bg-white/[0.035]"}`}><span className={`grid size-8 shrink-0 place-items-center rounded-lg ${agent.key === "ceo" ? "bg-[var(--accent)] text-[#07110f]" : "bg-white/[0.055] text-[var(--muted)]"}`}><Icon name={visual.icon} className="size-4" /></span><span className="min-w-0"><span className="block truncate text-xs font-medium">{visual.shortName}</span><span className="mt-0.5 flex items-center gap-1.5 text-[9px] text-[var(--muted-2)]"><span className="size-1 rounded-full bg-[var(--ready)]" />{agent.status}</span></span></Link>;
            })}
            <div className="ml-auto flex items-center gap-2 pl-3"><Link href="/search" className="focus-ring grid size-9 place-items-center rounded-xl border border-white/[0.07] text-[var(--muted)] transition hover:bg-white/5 hover:text-white" aria-label="Search organizational knowledge"><Icon name="search" className="size-4" /></Link><div className="hidden text-right 2xl:block"><p className="text-[10px] text-[var(--muted-2)]">Operating within</p><p className="text-xs font-medium">{currentOrganization.name}</p></div></div>
          </nav>
        </header>

        <div className="mt-16 overflow-x-auto border-b border-white/[0.07] bg-[var(--surface-0)] px-4 py-2 lg:hidden">
          <div className="flex min-w-max items-center gap-2">{agents.map((agent) => { const visual = agentVisuals[agent.key] ?? { shortName: agent.name, icon: "agents" as IconName }; return <Link key={agent.id} href={`/agents/${agent.id}`} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${agent.key === "ceo" ? "border-[var(--accent-border)] bg-[var(--accent-soft)]" : "border-white/[0.07]"}`}><Icon name={visual.icon} className="size-3.5" />{visual.shortName}<span className="size-1 rounded-full bg-[var(--ready)]" /></Link>; })}</div>
        </div>

        <main id="main-content" className="mx-auto w-full max-w-[1720px] px-4 py-5 sm:px-6 sm:py-7 xl:px-8 xl:py-8">{children}</main>
      </div>
    </div>
  );
}
