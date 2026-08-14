export const ACTION_RISK_LEVELS = ["low", "medium", "high"] as const;
export type ActionRiskLevel = (typeof ACTION_RISK_LEVELS)[number];

export const MEMORY_ASSERTION_TYPES = ["fact", "inference", "opinion", "recommendation"] as const;
export type MemoryAssertionType = (typeof MEMORY_ASSERTION_TYPES)[number];

export const INITIAL_AGENT_KEYS = ["ceo", "sales", "cmo", "research", "data_analyst"] as const;
export type InitialAgentKey = (typeof INITIAL_AGENT_KEYS)[number];

export type ActorRef =
  | { type: "user"; userId: string }
  | { type: "agent"; agentId: string; runId: string }
  | { type: "system"; service: string };
