export type GroundingSource = {
  chunkId?: string;
  documentId?: string;
  excerpt?: string;
  memoryId?: string;
  title: string;
  url?: string;
};

export type GroundingContext = {
  memories: GroundingSource[];
  knowledge: GroundingSource[];
  conversation: Array<{ role: "user" | "assistant" | "tool"; content: string }>;
};

export type CeoAnswer = {
  answer: string;
  facts: string[];
  retrieved_knowledge: string[];
  inferences: string[];
  recommendations: string[];
  missing_information: string[];
  needs_research: boolean;
  research_title: string;
  research_query: string;
  delegation_agent: "none" | "research" | "sales" | "cmo" | "data_analyst";
  delegation_title: string;
  delegation_instructions: string;
  requires_approval: boolean;
  approval_prompt: string;
  propose_memory: boolean;
  memory_title: string;
  memory_content: string;
  memory_classification: "opinion" | "recommendation";
};

export type ResearchAnswer = {
  research_type: "industry" | "icp" | "competitor" | "company" | "pricing" | "pain_point" | "buying_trigger" | "automation_opportunity";
  subject: string;
  geography: string;
  summary: string;
  findings: string[];
  limitations: string[];
  opportunities: Array<{
    name: string;
    automation_pain: number;
    ability_to_pay: number;
    sales_accessibility: number;
    urgency: number;
    market_size: number;
    competition: number;
    fusion_fit: number;
    key_pains: string[];
    recommendation: "high_priority" | "medium_priority" | "low_priority";
  }>;
  memory_proposals: Array<{
    title: string;
    content: string;
    classification: "fact" | "inference" | "recommendation";
    confidence: number;
  }>;
};

export type CmoAnswer = {
  summary: string;
  outputs: Array<{
    type: "brief" | "reel_concept" | "hook" | "script" | "campaign_concept" | "landing_page_concept" | "offer_angle" | "positioning" | "content_calendar" | "lead_magnet";
    title: string;
    audience: string;
    hook: string;
    body: string;
    call_to_action: string;
  }>;
  assumptions: string[];
};

export type SalesAnswer = {
  summary: string;
  ideal_customer_profile: string;
  qualification_angle: string;
  outreach_draft: string;
  likely_objections: string[];
  next_action: string;
  assumptions: string[];
};

export type ModelUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

export type ModelResult<T> = {
  data: T;
  sources: GroundingSource[];
  usage: ModelUsage;
};

export type CommandResponse = {
  conversationId: string;
  answer: CeoAnswer;
  sources: GroundingSource[];
  research?: {
    taskId: string;
    status: "completed";
    result: ResearchAnswer;
    sources: GroundingSource[];
  };
  delegation?: {
    taskId: string;
    agentName: string;
    title: string;
    status: "queued" | "completed";
    resultSummary?: string;
  };
  memoryProposal?: {
    memoryId: string;
    title: string;
    status: "pending_review";
  };
  usage: ModelUsage;
};
