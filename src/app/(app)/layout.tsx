import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { getOrganizationContext } from "@/lib/auth/context";

import { logoutAction } from "../login/actions";
import { selectOrganizationAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  const { current, email, organizations, supabase } = await getOrganizationContext();
  const [{ data: agents }, { data: configurations }] = await Promise.all([
    supabase
      .from("agents")
      .select("id,agent_key,name,department,status")
      .eq("organization_id", current.id)
      .neq("status", "archived")
      .order("created_at"),
    supabase
      .from("agent_configurations")
      .select("agent_id,is_active")
      .eq("organization_id", current.id)
      .eq("is_active", true),
  ]);
  const configuredAgentIds = new Set(configurations?.map((configuration) => configuration.agent_id) ?? []);
  const shellAgents = (agents ?? []).map((agent) => ({
    id: agent.id,
    key: agent.agent_key,
    name: agent.name,
    department: agent.department,
    status: (agent.status === "inactive" ? "Idle" : configuredAgentIds.has(agent.id) ? "Configured" : "Ready") as "Configured" | "Ready" | "Idle",
  })).sort((left, right) => {
    const order = ["ceo", "research", "cmo", "sales", "data_analyst"];
    return order.indexOf(left.key) - order.indexOf(right.key);
  });

  return (
    <AppShell
      agents={shellAgents}
      currentOrganization={current}
      organizations={organizations}
      selectOrganizationAction={selectOrganizationAction}
      logoutAction={logoutAction}
      userEmail={email}
    >
      {children}
    </AppShell>
  );
}
