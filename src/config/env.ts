type Environment = Readonly<{
  appUrl: string;
  openAiApiKey: string;
  openAiAgentModel: string;
  openAiEmbeddingModel: string;
  openAiEmbeddingDimensions: number;
  supabasePublishableKey: string;
  supabaseSecretKey: string;
  supabaseUrl: string;
}>;

type PublicSupabaseEnvironment = Readonly<{
  publishableKey: string;
  url: string;
}>;

function requireServerValue(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required server environment variable: ${name}`);
  }

  return value;
}

export function getServerEnvironment(): Environment {
  const embeddingDimensions = Number(
    requireServerValue("OPENAI_EMBEDDING_DIMENSIONS"),
  );

  if (!Number.isInteger(embeddingDimensions) || embeddingDimensions <= 0) {
    throw new Error("OPENAI_EMBEDDING_DIMENSIONS must be a positive integer.");
  }

  return {
    appUrl: requireServerValue("APP_URL"),
    openAiApiKey: requireServerValue("OPENAI_API_KEY"),
    openAiAgentModel: requireServerValue("OPENAI_AGENT_MODEL"),
    openAiEmbeddingModel: requireServerValue("OPENAI_EMBEDDING_MODEL"),
    openAiEmbeddingDimensions: embeddingDimensions,
    supabasePublishableKey: requireServerValue("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    supabaseSecretKey: requireServerValue("SUPABASE_SECRET_KEY"),
    supabaseUrl: requireServerValue("NEXT_PUBLIC_SUPABASE_URL"),
  };
}

export function getPublicSupabaseEnvironment(): PublicSupabaseEnvironment {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) {
    throw new Error("Missing public Supabase environment configuration.");
  }

  return { publishableKey, url };
}
