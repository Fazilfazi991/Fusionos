import Link from "next/link";
import type { ReactNode } from "react";

import { getOrganizationContext } from "@/lib/auth/context";

import { logoutAction } from "../login/actions";
import { selectOrganizationAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  const { current, organizations } = await getOrganizationContext();

  return (
    <div className="min-h-screen bg-[#07110f] text-[#eff8f3]">
      <header className="border-b border-white/10 bg-[#0a1512] px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <Link href="/workspace" className="font-semibold tracking-[0.14em]">FUSION AI OS</Link>
          <div className="flex items-center gap-3">
            <form action={selectOrganizationAction}>
              <select name="organization_id" defaultValue={current.id} className="rounded-lg border border-white/10 bg-[#10201b] px-3 py-2 text-sm">
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>{organization.name}</option>
                ))}
              </select>
              <button className="ml-2 rounded-lg border border-white/10 px-3 py-2 text-sm">Switch</button>
            </form>
            <form action={logoutAction}><button className="rounded-lg border border-white/10 px-3 py-2 text-sm text-[#a9bbb4]">Log out</button></form>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-8 md:grid-cols-[190px_1fr]">
        <nav className="flex gap-2 overflow-x-auto md:flex-col">
          {[["/workspace", "Overview"], ["/knowledge", "Knowledge"], ["/memory", "Memory"], ["/search", "Search"]].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 text-sm text-[#a9bbb4] hover:bg-white/5 hover:text-white">{label}</Link>
          ))}
        </nav>
        <main>{children}</main>
      </div>
    </div>
  );
}
