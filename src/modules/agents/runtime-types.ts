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
};

export type ResearchAnswer = {
  summary: string;
  findings: string[];
  limitations: string[];
  memory_proposals: Array<{
    title: string;
    content: string;
    classification: "fact" | "inference" | "recommendation";
    confidence: number;
  }>;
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
  usage: ModelUsage;
};
