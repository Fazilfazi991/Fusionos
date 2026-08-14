import type { InitialAgentKey } from "@/types/domain";

export type AgentDefinition = Readonly<{
  key: InitialAgentKey;
  name: string;
  department: string;
  purpose: string;
}>;

export const INITIAL_AGENTS: readonly AgentDefinition[] = [
  { key: "ceo", name: "CEO Agent", department: "executive", purpose: "Sets priorities, evaluates recommendations, and delegates governed work." },
  { key: "sales", name: "Sales Agent", department: "sales", purpose: "Develops opportunities, conversations, proposals, and follow-ups." },
  { key: "cmo", name: "CMO Agent", department: "marketing", purpose: "Turns validated market insight into positioning, content, and campaigns." },
  { key: "research", name: "Research Agent", department: "research", purpose: "Discovers source-backed markets, competitors, companies, and pain points." },
  { key: "data_analyst", name: "Data Analyst Agent", department: "analytics", purpose: "Measures which work creates qualified opportunities and revenue." },
] as const;
