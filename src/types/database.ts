export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type TableDefinition<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type OrganizationRow = {
  id: string;
  name: string;
  slug: string;
  status: Database["public"]["Enums"]["organization_status"];
  settings: Json;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

type VentureRow = {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  description: string | null;
  status: Database["public"]["Enums"]["venture_status"];
  created_by_user_id: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

type KnowledgeDocumentRow = {
  id: string;
  organization_id: string;
  venture_id: string | null;
  title: string;
  source_type: Database["public"]["Enums"]["document_source_type"];
  source_uri: string | null;
  storage_bucket: string | null;
  storage_path: string | null;
  mime_type: string | null;
  sensitivity: Database["public"]["Enums"]["data_sensitivity"];
  status: Database["public"]["Enums"]["document_status"];
  checksum_sha256: string | null;
  metadata: Json;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  deleted_at: string | null;
};

type SharedMemoryRow = {
  id: string;
  organization_id: string;
  venture_id: string | null;
  department: string | null;
  memory_type: string;
  truth_classification: Database["public"]["Enums"]["memory_truth_classification"];
  sensitivity: Database["public"]["Enums"]["data_sensitivity"];
  title: string;
  content: string;
  importance: number;
  confidence: number | null;
  review_status: Database["public"]["Enums"]["memory_review_status"];
  created_by_actor_type: Database["public"]["Enums"]["actor_type"];
  created_by_user_id: string | null;
  created_by_agent_id: string | null;
  reviewed_by_user_id: string | null;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
  expires_at: string | null;
  archived_at: string | null;
  rejection_reason: string | null;
  search_vector: unknown;
};

export type Database = {
  public: {
    Tables: {
      organizations: TableDefinition<OrganizationRow, Pick<OrganizationRow, "name" | "slug"> & Partial<OrganizationRow>>;
      organization_members: TableDefinition<{
        id: string;
        organization_id: string;
        user_id: string;
        status: Database["public"]["Enums"]["member_status"];
        invited_by_user_id: string | null;
        invited_at: string | null;
        joined_at: string | null;
        created_at: string;
        updated_at: string;
      }>;
      permissions: TableDefinition<{ key: string; description: string; created_at: string }>;
      roles: TableDefinition<{
        id: string;
        organization_id: string;
        key: Database["public"]["Enums"]["role_key"];
        name: string;
        description: string;
        is_system: boolean;
        created_at: string;
        updated_at: string;
      }>;
      role_permissions: TableDefinition<{
        organization_id: string;
        role_id: string;
        permission_key: string;
        granted_at: string;
        granted_by_user_id: string | null;
      }>;
      member_roles: TableDefinition<{
        organization_id: string;
        member_id: string;
        role_id: string;
        assigned_at: string;
        assigned_by_user_id: string | null;
        expires_at: string | null;
      }>;
      ventures: TableDefinition<VentureRow, Pick<VentureRow, "organization_id" | "name" | "slug"> & Partial<VentureRow>>;
      agents: TableDefinition<{
        id: string;
        organization_id: string;
        venture_id: string | null;
        agent_key: string;
        name: string;
        department: string;
        purpose: string;
        status: Database["public"]["Enums"]["agent_status"];
        created_at: string;
        updated_at: string;
        archived_at: string | null;
      }>;
      agent_configurations: TableDefinition<{
        id: string;
        organization_id: string;
        agent_id: string;
        version: number;
        instructions: string;
        model: string;
        model_settings: Json;
        retrieval_settings: Json;
        is_active: boolean;
        created_by_user_id: string | null;
        created_at: string;
        deactivated_at: string | null;
      }>;
      knowledge_documents: TableDefinition<
        KnowledgeDocumentRow,
        Pick<KnowledgeDocumentRow, "organization_id" | "title" | "source_type" | "sensitivity" | "created_by_user_id"> & Partial<KnowledgeDocumentRow>
      >;
      knowledge_chunks: TableDefinition<{
        id: string;
        organization_id: string;
        document_id: string;
        chunk_index: number;
        content: string;
        content_hash: string;
        embedding: string | null;
        embedding_model: string;
        embedding_dimensions: number;
        embedded_content_hash: string | null;
        metadata: Json;
        search_vector: unknown;
        created_at: string;
        updated_at: string;
      }>;
      shared_memories: TableDefinition<
        SharedMemoryRow,
        Pick<SharedMemoryRow, "organization_id" | "memory_type" | "truth_classification" | "sensitivity" | "title" | "content" | "created_by_actor_type"> & Partial<SharedMemoryRow>
      >;
      memory_sources: TableDefinition<{
        id: string;
        organization_id: string;
        memory_id: string;
        source_type: Database["public"]["Enums"]["memory_source_type"];
        document_id: string | null;
        chunk_id: string | null;
        source_uri: string | null;
        source_record_type: string | null;
        source_record_id: string | null;
        excerpt: string | null;
        source_content_hash: string | null;
        added_by_actor_type: Database["public"]["Enums"]["actor_type"];
        added_by_user_id: string | null;
        added_by_agent_id: string | null;
        created_at: string;
      }>;
      audit_logs: TableDefinition<{
        id: number;
        organization_id: string;
        actor_type: Database["public"]["Enums"]["actor_type"];
        actor_user_id: string | null;
        actor_agent_id: string | null;
        action: string;
        resource_type: string;
        resource_id: string | null;
        purpose: string | null;
        outcome: string;
        sensitivity: Database["public"]["Enums"]["data_sensitivity"] | null;
        request_id: string | null;
        correlation_id: string | null;
        metadata: Json;
        occurred_at: string;
      }>;
    };
    Views: Record<never, never>;
    Functions: {
      review_memory: {
        Args: {
          p_memory_id: string;
          p_decision: Database["public"]["Enums"]["memory_review_status"];
          p_rejection_reason?: string | null;
        };
        Returns: SharedMemoryRow[];
      };
      search_knowledge: {
        Args: {
          p_organization_id: string;
          p_query_embedding: string;
          p_venture_id?: string | null;
          p_match_count?: number;
          p_min_similarity?: number;
        };
        Returns: Array<{
          chunk_id: string;
          document_id: string;
          venture_id: string | null;
          document_title: string;
          content: string;
          similarity: number;
          sensitivity: Database["public"]["Enums"]["data_sensitivity"];
          content_hash: string;
          embedding_model: string;
          embedding_dimensions: number;
        }>;
      };
    };
    Enums: {
      organization_status: "active" | "archived";
      member_status: "invited" | "active" | "suspended";
      role_key: "owner" | "admin" | "operator" | "viewer";
      venture_status: "active" | "paused" | "archived";
      agent_status: "active" | "inactive" | "archived";
      data_sensitivity: "public" | "internal" | "confidential" | "restricted";
      document_source_type: "upload" | "url" | "manual" | "integration";
      document_status: "registered" | "processing" | "ready" | "failed" | "archived";
      actor_type: "human" | "agent" | "system";
      memory_truth_classification: "fact" | "inference" | "opinion" | "recommendation";
      memory_review_status: "pending_review" | "accepted" | "rejected";
      memory_source_type: "document" | "document_chunk" | "url" | "business_record" | "human" | "agent_output";
    };
    CompositeTypes: Record<never, never>;
  };
};
