export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      agent_configurations: {
        Row: {
          agent_id: string
          created_at: string
          created_by_user_id: string | null
          deactivated_at: string | null
          id: string
          instructions: string
          is_active: boolean
          model: string
          model_settings: Json
          organization_id: string
          retrieval_settings: Json
          version: number
        }
        Insert: {
          agent_id: string
          created_at?: string
          created_by_user_id?: string | null
          deactivated_at?: string | null
          id?: string
          instructions: string
          is_active?: boolean
          model: string
          model_settings?: Json
          organization_id: string
          retrieval_settings?: Json
          version: number
        }
        Update: {
          agent_id?: string
          created_at?: string
          created_by_user_id?: string | null
          deactivated_at?: string | null
          id?: string
          instructions?: string
          is_active?: boolean
          model?: string
          model_settings?: Json
          organization_id?: string
          retrieval_settings?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "agent_configurations_organization_id_agent_id_fkey"
            columns: ["organization_id", "agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_configurations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_conversations: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by_user_id: string
          id: string
          organization_id: string
          status: Database["public"]["Enums"]["agent_conversation_status"]
          title: string
          updated_at: string
          venture_id: string | null
        }
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by_user_id: string
          id?: string
          organization_id: string
          status?: Database["public"]["Enums"]["agent_conversation_status"]
          title: string
          updated_at?: string
          venture_id?: string | null
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by_user_id?: string
          id?: string
          organization_id?: string
          status?: Database["public"]["Enums"]["agent_conversation_status"]
          title?: string
          updated_at?: string
          venture_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_conversations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_conversations_organization_id_venture_id_fkey"
            columns: ["organization_id", "venture_id"]
            isOneToOne: false
            referencedRelation: "ventures"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      agent_message_sources: {
        Row: {
          chunk_id: string | null
          created_at: string
          document_id: string | null
          excerpt: string | null
          id: string
          memory_id: string | null
          message_id: string
          organization_id: string
          source_uri: string | null
          title: string | null
        }
        Insert: {
          chunk_id?: string | null
          created_at?: string
          document_id?: string | null
          excerpt?: string | null
          id?: string
          memory_id?: string | null
          message_id: string
          organization_id: string
          source_uri?: string | null
          title?: string | null
        }
        Update: {
          chunk_id?: string | null
          created_at?: string
          document_id?: string | null
          excerpt?: string | null
          id?: string
          memory_id?: string | null
          message_id?: string
          organization_id?: string
          source_uri?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_message_sources_organization_id_chunk_id_fkey"
            columns: ["organization_id", "chunk_id"]
            isOneToOne: false
            referencedRelation: "knowledge_chunks"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_message_sources_organization_id_document_id_fkey"
            columns: ["organization_id", "document_id"]
            isOneToOne: false
            referencedRelation: "knowledge_documents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_message_sources_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_message_sources_organization_id_memory_id_fkey"
            columns: ["organization_id", "memory_id"]
            isOneToOne: false
            referencedRelation: "shared_memories"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_message_sources_organization_id_message_id_fkey"
            columns: ["organization_id", "message_id"]
            isOneToOne: false
            referencedRelation: "agent_messages"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      agent_messages: {
        Row: {
          agent_id: string | null
          content: string
          conversation_id: string
          created_at: string
          created_by_user_id: string | null
          id: string
          is_grounded: boolean
          modality: Database["public"]["Enums"]["agent_message_modality"]
          organization_id: string
          role: Database["public"]["Enums"]["agent_message_role"]
          run_id: string | null
          truth_classification:
            | Database["public"]["Enums"]["memory_truth_classification"]
            | null
        }
        Insert: {
          agent_id?: string | null
          content: string
          conversation_id: string
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          is_grounded?: boolean
          modality?: Database["public"]["Enums"]["agent_message_modality"]
          organization_id: string
          role: Database["public"]["Enums"]["agent_message_role"]
          run_id?: string | null
          truth_classification?:
            | Database["public"]["Enums"]["memory_truth_classification"]
            | null
        }
        Update: {
          agent_id?: string | null
          content?: string
          conversation_id?: string
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          is_grounded?: boolean
          modality?: Database["public"]["Enums"]["agent_message_modality"]
          organization_id?: string
          role?: Database["public"]["Enums"]["agent_message_role"]
          run_id?: string | null
          truth_classification?:
            | Database["public"]["Enums"]["memory_truth_classification"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_messages_organization_id_agent_id_fkey"
            columns: ["organization_id", "agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_messages_organization_id_conversation_id_fkey"
            columns: ["organization_id", "conversation_id"]
            isOneToOne: false
            referencedRelation: "agent_conversations"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_messages_organization_id_run_id_fkey"
            columns: ["organization_id", "run_id"]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      agent_runs: {
        Row: {
          agent_id: string
          attempt: number
          completed_at: string | null
          configuration_id: string | null
          configuration_version: number | null
          conversation_id: string
          created_at: string
          error_code: string | null
          error_message: string | null
          estimated_cost_usd: number | null
          id: string
          input_tokens: number | null
          instructions_snapshot: string
          model: string
          model_settings_snapshot: Json
          organization_id: string
          output_tokens: number | null
          retrieval_settings_snapshot: Json
          started_at: string | null
          status: Database["public"]["Enums"]["agent_run_status"]
          task_id: string
          timeout_ms: number
          token_budget: number
          total_tokens: number | null
          updated_at: string
        }
        Insert: {
          agent_id: string
          attempt?: number
          completed_at?: string | null
          configuration_id?: string | null
          configuration_version?: number | null
          conversation_id: string
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          estimated_cost_usd?: number | null
          id?: string
          input_tokens?: number | null
          instructions_snapshot: string
          model: string
          model_settings_snapshot?: Json
          organization_id: string
          output_tokens?: number | null
          retrieval_settings_snapshot?: Json
          started_at?: string | null
          status?: Database["public"]["Enums"]["agent_run_status"]
          task_id: string
          timeout_ms?: number
          token_budget: number
          total_tokens?: number | null
          updated_at?: string
        }
        Update: {
          agent_id?: string
          attempt?: number
          completed_at?: string | null
          configuration_id?: string | null
          configuration_version?: number | null
          conversation_id?: string
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          estimated_cost_usd?: number | null
          id?: string
          input_tokens?: number | null
          instructions_snapshot?: string
          model?: string
          model_settings_snapshot?: Json
          organization_id?: string
          output_tokens?: number | null
          retrieval_settings_snapshot?: Json
          started_at?: string | null
          status?: Database["public"]["Enums"]["agent_run_status"]
          task_id?: string
          timeout_ms?: number
          token_budget?: number
          total_tokens?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_runs_organization_id_agent_id_fkey"
            columns: ["organization_id", "agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_runs_organization_id_configuration_id_fkey"
            columns: ["organization_id", "configuration_id"]
            isOneToOne: false
            referencedRelation: "agent_configurations"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_runs_organization_id_conversation_id_fkey"
            columns: ["organization_id", "conversation_id"]
            isOneToOne: false
            referencedRelation: "agent_conversations"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_runs_organization_id_task_id_fkey"
            columns: ["organization_id", "task_id"]
            isOneToOne: false
            referencedRelation: "agent_tasks"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      agent_task_handoffs: {
        Row: {
          context_snapshot: Json
          conversation_id: string
          created_at: string
          created_by_agent_id: string
          handoff_type: Database["public"]["Enums"]["task_handoff_type"]
          id: string
          objective: string
          organization_id: string
          source_run_id: string
          source_task_id: string
          target_task_id: string
        }
        Insert: {
          context_snapshot: Json
          conversation_id: string
          created_at?: string
          created_by_agent_id: string
          handoff_type: Database["public"]["Enums"]["task_handoff_type"]
          id?: string
          objective: string
          organization_id: string
          source_run_id: string
          source_task_id: string
          target_task_id: string
        }
        Update: {
          context_snapshot?: Json
          conversation_id?: string
          created_at?: string
          created_by_agent_id?: string
          handoff_type?: Database["public"]["Enums"]["task_handoff_type"]
          id?: string
          objective?: string
          organization_id?: string
          source_run_id?: string
          source_task_id?: string
          target_task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_task_handoffs_organization_id_conversation_id_fkey"
            columns: ["organization_id", "conversation_id"]
            isOneToOne: false
            referencedRelation: "agent_conversations"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_task_handoffs_organization_id_created_by_agent_id_fkey"
            columns: ["organization_id", "created_by_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_task_handoffs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_task_handoffs_organization_id_source_task_id_source__fkey"
            columns: ["organization_id", "source_task_id", "source_run_id"]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["organization_id", "task_id", "id"]
          },
          {
            foreignKeyName: "agent_task_handoffs_organization_id_target_task_id_fkey"
            columns: ["organization_id", "target_task_id"]
            isOneToOne: true
            referencedRelation: "agent_tasks"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      agent_tasks: {
        Row: {
          assigned_agent_id: string
          cancellation_requested_at: string | null
          completed_at: string | null
          conversation_id: string
          cost_budget_usd: number | null
          created_at: string
          error_code: string | null
          error_message: string | null
          id: string
          instructions: string
          max_attempts: number
          organization_id: string
          parent_task_id: string | null
          priority: Database["public"]["Enums"]["agent_task_priority"]
          requested_by_agent_id: string | null
          requested_by_user_id: string
          result: Json | null
          result_summary: string | null
          retry_of_task_id: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["agent_task_status"]
          title: string
          token_budget: number
          updated_at: string
        }
        Insert: {
          assigned_agent_id: string
          cancellation_requested_at?: string | null
          completed_at?: string | null
          conversation_id: string
          cost_budget_usd?: number | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          instructions: string
          max_attempts?: number
          organization_id: string
          parent_task_id?: string | null
          priority?: Database["public"]["Enums"]["agent_task_priority"]
          requested_by_agent_id?: string | null
          requested_by_user_id: string
          result?: Json | null
          result_summary?: string | null
          retry_of_task_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["agent_task_status"]
          title: string
          token_budget?: number
          updated_at?: string
        }
        Update: {
          assigned_agent_id?: string
          cancellation_requested_at?: string | null
          completed_at?: string | null
          conversation_id?: string
          cost_budget_usd?: number | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          instructions?: string
          max_attempts?: number
          organization_id?: string
          parent_task_id?: string | null
          priority?: Database["public"]["Enums"]["agent_task_priority"]
          requested_by_agent_id?: string | null
          requested_by_user_id?: string
          result?: Json | null
          result_summary?: string | null
          retry_of_task_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["agent_task_status"]
          title?: string
          token_budget?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_tasks_organization_id_assigned_agent_id_fkey"
            columns: ["organization_id", "assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_tasks_organization_id_conversation_id_fkey"
            columns: ["organization_id", "conversation_id"]
            isOneToOne: false
            referencedRelation: "agent_conversations"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_tasks_organization_id_parent_task_id_fkey"
            columns: ["organization_id", "parent_task_id"]
            isOneToOne: false
            referencedRelation: "agent_tasks"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_tasks_organization_id_requested_by_agent_id_fkey"
            columns: ["organization_id", "requested_by_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "agent_tasks_organization_id_retry_of_task_id_fkey"
            columns: ["organization_id", "retry_of_task_id"]
            isOneToOne: false
            referencedRelation: "agent_tasks"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      agents: {
        Row: {
          agent_key: string
          archived_at: string | null
          created_at: string
          department: string
          id: string
          name: string
          organization_id: string
          purpose: string
          status: Database["public"]["Enums"]["agent_status"]
          updated_at: string
          venture_id: string | null
        }
        Insert: {
          agent_key: string
          archived_at?: string | null
          created_at?: string
          department: string
          id?: string
          name: string
          organization_id: string
          purpose: string
          status?: Database["public"]["Enums"]["agent_status"]
          updated_at?: string
          venture_id?: string | null
        }
        Update: {
          agent_key?: string
          archived_at?: string | null
          created_at?: string
          department?: string
          id?: string
          name?: string
          organization_id?: string
          purpose?: string
          status?: Database["public"]["Enums"]["agent_status"]
          updated_at?: string
          venture_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agents_organization_id_venture_id_fkey"
            columns: ["organization_id", "venture_id"]
            isOneToOne: false
            referencedRelation: "ventures"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_agent_id: string | null
          actor_type: Database["public"]["Enums"]["actor_type"]
          actor_user_id: string | null
          correlation_id: string | null
          id: number
          metadata: Json
          occurred_at: string
          organization_id: string
          outcome: string
          purpose: string | null
          request_id: string | null
          resource_id: string | null
          resource_type: string
          sensitivity: Database["public"]["Enums"]["data_sensitivity"] | null
        }
        Insert: {
          action: string
          actor_agent_id?: string | null
          actor_type: Database["public"]["Enums"]["actor_type"]
          actor_user_id?: string | null
          correlation_id?: string | null
          id?: never
          metadata?: Json
          occurred_at?: string
          organization_id: string
          outcome?: string
          purpose?: string | null
          request_id?: string | null
          resource_id?: string | null
          resource_type: string
          sensitivity?: Database["public"]["Enums"]["data_sensitivity"] | null
        }
        Update: {
          action?: string
          actor_agent_id?: string | null
          actor_type?: Database["public"]["Enums"]["actor_type"]
          actor_user_id?: string | null
          correlation_id?: string | null
          id?: never
          metadata?: Json
          occurred_at?: string
          organization_id?: string
          outcome?: string
          purpose?: string | null
          request_id?: string | null
          resource_id?: string | null
          resource_type?: string
          sensitivity?: Database["public"]["Enums"]["data_sensitivity"] | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_actor_agent_id_fkey"
            columns: ["organization_id", "actor_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_events: {
        Row: {
          content_output_id: string | null
          event_type: string
          id: number
          lead_id: string | null
          occurred_at: string
          opportunity_id: string | null
          organization_id: string
          properties: Json
          source_attribution: string | null
          task_id: string | null
        }
        Insert: {
          content_output_id?: string | null
          event_type: string
          id?: never
          lead_id?: string | null
          occurred_at?: string
          opportunity_id?: string | null
          organization_id: string
          properties?: Json
          source_attribution?: string | null
          task_id?: string | null
        }
        Update: {
          content_output_id?: string | null
          event_type?: string
          id?: never
          lead_id?: string | null
          occurred_at?: string
          opportunity_id?: string | null
          organization_id?: string
          properties?: Json
          source_attribution?: string | null
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commercial_events_organization_id_content_output_id_fkey"
            columns: ["organization_id", "content_output_id"]
            isOneToOne: false
            referencedRelation: "content_outputs"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "commercial_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_events_organization_id_lead_id_fkey"
            columns: ["organization_id", "lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "commercial_events_organization_id_opportunity_id_fkey"
            columns: ["organization_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "commercial_events_organization_id_task_id_fkey"
            columns: ["organization_id", "task_id"]
            isOneToOne: false
            referencedRelation: "agent_tasks"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      commercial_research_outputs: {
        Row: {
          agent_id: string
          created_at: string
          geography: string | null
          id: string
          organization_id: string
          research_type: Database["public"]["Enums"]["commercial_research_type"]
          run_id: string
          source_count: number
          structured_result: Json
          subject: string
          summary: string
          task_id: string
        }
        Insert: {
          agent_id: string
          created_at?: string
          geography?: string | null
          id?: string
          organization_id: string
          research_type: Database["public"]["Enums"]["commercial_research_type"]
          run_id: string
          source_count?: number
          structured_result: Json
          subject: string
          summary: string
          task_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          geography?: string | null
          id?: string
          organization_id?: string
          research_type?: Database["public"]["Enums"]["commercial_research_type"]
          run_id?: string
          source_count?: number
          structured_result?: Json
          subject?: string
          summary?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_research_outputs_organization_id_agent_id_fkey"
            columns: ["organization_id", "agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "commercial_research_outputs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_research_outputs_organization_id_task_id_run_id_fkey"
            columns: ["organization_id", "task_id", "run_id"]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["organization_id", "task_id", "id"]
          },
        ]
      }
      content_outputs: {
        Row: {
          archived_at: string | null
          body: Json
          created_at: string
          created_by_agent_id: string
          id: string
          organization_id: string
          output_type: Database["public"]["Enums"]["content_output_type"]
          reviewed_at: string | null
          reviewed_by_user_id: string | null
          run_id: string
          source_research_run_id: string | null
          source_research_task_id: string | null
          status: Database["public"]["Enums"]["content_output_status"]
          task_id: string
          title: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          body: Json
          created_at?: string
          created_by_agent_id: string
          id?: string
          organization_id: string
          output_type: Database["public"]["Enums"]["content_output_type"]
          reviewed_at?: string | null
          reviewed_by_user_id?: string | null
          run_id: string
          source_research_run_id?: string | null
          source_research_task_id?: string | null
          status?: Database["public"]["Enums"]["content_output_status"]
          task_id: string
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          body?: Json
          created_at?: string
          created_by_agent_id?: string
          id?: string
          organization_id?: string
          output_type?: Database["public"]["Enums"]["content_output_type"]
          reviewed_at?: string | null
          reviewed_by_user_id?: string | null
          run_id?: string
          source_research_run_id?: string | null
          source_research_task_id?: string | null
          status?: Database["public"]["Enums"]["content_output_status"]
          task_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_outputs_organization_id_created_by_agent_id_fkey"
            columns: ["organization_id", "created_by_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "content_outputs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_outputs_organization_id_source_research_task_id_so_fkey"
            columns: [
              "organization_id",
              "source_research_task_id",
              "source_research_run_id",
            ]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["organization_id", "task_id", "id"]
          },
          {
            foreignKeyName: "content_outputs_organization_id_task_id_run_id_fkey"
            columns: ["organization_id", "task_id", "run_id"]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["organization_id", "task_id", "id"]
          },
        ]
      }
      knowledge_chunks: {
        Row: {
          chunk_index: number
          content: string
          content_hash: string
          created_at: string
          document_id: string
          embedded_content_hash: string | null
          embedding: string | null
          embedding_dimensions: number
          embedding_model: string
          id: string
          metadata: Json
          organization_id: string
          search_vector: unknown
          updated_at: string
        }
        Insert: {
          chunk_index: number
          content: string
          content_hash: string
          created_at?: string
          document_id: string
          embedded_content_hash?: string | null
          embedding?: string | null
          embedding_dimensions?: number
          embedding_model?: string
          id?: string
          metadata?: Json
          organization_id: string
          search_vector?: unknown
          updated_at?: string
        }
        Update: {
          chunk_index?: number
          content?: string
          content_hash?: string
          created_at?: string
          document_id?: string
          embedded_content_hash?: string | null
          embedding?: string | null
          embedding_dimensions?: number
          embedding_model?: string
          id?: string
          metadata?: Json
          organization_id?: string
          search_vector?: unknown
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_organization_id_document_id_fkey"
            columns: ["organization_id", "document_id"]
            isOneToOne: false
            referencedRelation: "knowledge_documents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "knowledge_chunks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_documents: {
        Row: {
          archived_at: string | null
          checksum_sha256: string | null
          created_at: string
          created_by_user_id: string
          deleted_at: string | null
          id: string
          metadata: Json
          mime_type: string | null
          organization_id: string
          sensitivity: Database["public"]["Enums"]["data_sensitivity"]
          source_type: Database["public"]["Enums"]["document_source_type"]
          source_uri: string | null
          status: Database["public"]["Enums"]["document_status"]
          storage_bucket: string | null
          storage_path: string | null
          title: string
          updated_at: string
          venture_id: string | null
        }
        Insert: {
          archived_at?: string | null
          checksum_sha256?: string | null
          created_at?: string
          created_by_user_id: string
          deleted_at?: string | null
          id?: string
          metadata?: Json
          mime_type?: string | null
          organization_id: string
          sensitivity?: Database["public"]["Enums"]["data_sensitivity"]
          source_type: Database["public"]["Enums"]["document_source_type"]
          source_uri?: string | null
          status?: Database["public"]["Enums"]["document_status"]
          storage_bucket?: string | null
          storage_path?: string | null
          title: string
          updated_at?: string
          venture_id?: string | null
        }
        Update: {
          archived_at?: string | null
          checksum_sha256?: string | null
          created_at?: string
          created_by_user_id?: string
          deleted_at?: string | null
          id?: string
          metadata?: Json
          mime_type?: string | null
          organization_id?: string
          sensitivity?: Database["public"]["Enums"]["data_sensitivity"]
          source_type?: Database["public"]["Enums"]["document_source_type"]
          source_uri?: string | null
          status?: Database["public"]["Enums"]["document_status"]
          storage_bucket?: string | null
          storage_path?: string | null
          title?: string
          updated_at?: string
          venture_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_documents_organization_id_venture_id_fkey"
            columns: ["organization_id", "venture_id"]
            isOneToOne: false
            referencedRelation: "ventures"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      lead_activities: {
        Row: {
          activity_type: string
          actor_agent_id: string | null
          actor_type: Database["public"]["Enums"]["actor_type"]
          actor_user_id: string | null
          created_at: string
          id: string
          lead_id: string
          occurred_at: string
          organization_id: string
          source_attribution: string | null
          summary: string
        }
        Insert: {
          activity_type: string
          actor_agent_id?: string | null
          actor_type: Database["public"]["Enums"]["actor_type"]
          actor_user_id?: string | null
          created_at?: string
          id?: string
          lead_id: string
          occurred_at?: string
          organization_id: string
          source_attribution?: string | null
          summary: string
        }
        Update: {
          activity_type?: string
          actor_agent_id?: string | null
          actor_type?: Database["public"]["Enums"]["actor_type"]
          actor_user_id?: string | null
          created_at?: string
          id?: string
          lead_id?: string
          occurred_at?: string
          organization_id?: string
          source_attribution?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_activities_organization_id_actor_agent_id_fkey"
            columns: ["organization_id", "actor_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "lead_activities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_activities_organization_id_lead_id_fkey"
            columns: ["organization_id", "lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      leads: {
        Row: {
          company: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          contact_role: string | null
          country: string | null
          created_at: string
          created_by_user_id: string
          emirate: string | null
          estimated_value: number | null
          id: string
          industry: string | null
          last_activity_at: string | null
          next_action: string | null
          notes: string | null
          organization_id: string
          owner_user_id: string | null
          score: number | null
          source: string | null
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
        }
        Insert: {
          company: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_role?: string | null
          country?: string | null
          created_at?: string
          created_by_user_id: string
          emirate?: string | null
          estimated_value?: number | null
          id?: string
          industry?: string | null
          last_activity_at?: string | null
          next_action?: string | null
          notes?: string | null
          organization_id: string
          owner_user_id?: string | null
          score?: number | null
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Update: {
          company?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_role?: string | null
          country?: string | null
          created_at?: string
          created_by_user_id?: string
          emirate?: string | null
          estimated_value?: number | null
          id?: string
          industry?: string | null
          last_activity_at?: string | null
          next_action?: string | null
          notes?: string | null
          organization_id?: string
          owner_user_id?: string | null
          score?: number | null
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      member_roles: {
        Row: {
          assigned_at: string
          assigned_by_user_id: string | null
          expires_at: string | null
          member_id: string
          organization_id: string
          role_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by_user_id?: string | null
          expires_at?: string | null
          member_id: string
          organization_id: string
          role_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by_user_id?: string | null
          expires_at?: string | null
          member_id?: string
          organization_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_roles_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "member_roles_organization_id_role_id_fkey"
            columns: ["organization_id", "role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      memory_sources: {
        Row: {
          added_by_actor_type: Database["public"]["Enums"]["actor_type"]
          added_by_agent_id: string | null
          added_by_user_id: string | null
          chunk_id: string | null
          created_at: string
          document_id: string | null
          excerpt: string | null
          id: string
          memory_id: string
          organization_id: string
          source_content_hash: string | null
          source_record_id: string | null
          source_record_type: string | null
          source_type: Database["public"]["Enums"]["memory_source_type"]
          source_uri: string | null
        }
        Insert: {
          added_by_actor_type: Database["public"]["Enums"]["actor_type"]
          added_by_agent_id?: string | null
          added_by_user_id?: string | null
          chunk_id?: string | null
          created_at?: string
          document_id?: string | null
          excerpt?: string | null
          id?: string
          memory_id: string
          organization_id: string
          source_content_hash?: string | null
          source_record_id?: string | null
          source_record_type?: string | null
          source_type: Database["public"]["Enums"]["memory_source_type"]
          source_uri?: string | null
        }
        Update: {
          added_by_actor_type?: Database["public"]["Enums"]["actor_type"]
          added_by_agent_id?: string | null
          added_by_user_id?: string | null
          chunk_id?: string | null
          created_at?: string
          document_id?: string | null
          excerpt?: string | null
          id?: string
          memory_id?: string
          organization_id?: string
          source_content_hash?: string | null
          source_record_id?: string | null
          source_record_type?: string | null
          source_type?: Database["public"]["Enums"]["memory_source_type"]
          source_uri?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "memory_sources_organization_id_added_by_agent_id_fkey"
            columns: ["organization_id", "added_by_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "memory_sources_organization_id_chunk_id_fkey"
            columns: ["organization_id", "chunk_id"]
            isOneToOne: false
            referencedRelation: "knowledge_chunks"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "memory_sources_organization_id_document_id_fkey"
            columns: ["organization_id", "document_id"]
            isOneToOne: false
            referencedRelation: "knowledge_documents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "memory_sources_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memory_sources_organization_id_memory_id_fkey"
            columns: ["organization_id", "memory_id"]
            isOneToOne: false
            referencedRelation: "shared_memories"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      opportunities: {
        Row: {
          created_at: string
          created_by_user_id: string
          decision_maker: string | null
          estimated_value: number | null
          expected_close_date: string | null
          id: string
          lead_id: string
          next_action: string | null
          organization_id: string
          pain_points: string[]
          probability: number | null
          recommended_offer: string | null
          stage: Database["public"]["Enums"]["opportunity_stage"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by_user_id: string
          decision_maker?: string | null
          estimated_value?: number | null
          expected_close_date?: string | null
          id?: string
          lead_id: string
          next_action?: string | null
          organization_id: string
          pain_points?: string[]
          probability?: number | null
          recommended_offer?: string | null
          stage?: Database["public"]["Enums"]["opportunity_stage"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_user_id?: string
          decision_maker?: string | null
          estimated_value?: number | null
          expected_close_date?: string | null
          id?: string
          lead_id?: string
          next_action?: string | null
          organization_id?: string
          pain_points?: string[]
          probability?: number | null
          recommended_offer?: string | null
          stage?: Database["public"]["Enums"]["opportunity_stage"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_organization_id_lead_id_fkey"
            columns: ["organization_id", "lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          invited_at: string | null
          invited_by_user_id: string | null
          joined_at: string | null
          organization_id: string
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_by_user_id?: string | null
          joined_at?: string | null
          organization_id: string
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_by_user_id?: string | null
          joined_at?: string | null
          organization_id?: string
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
          settings: Json
          slug: string
          status: Database["public"]["Enums"]["organization_status"]
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          settings?: Json
          slug: string
          status?: Database["public"]["Enums"]["organization_status"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          settings?: Json
          slug?: string
          status?: Database["public"]["Enums"]["organization_status"]
          updated_at?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          created_at: string
          description: string
          key: string
        }
        Insert: {
          created_at?: string
          description: string
          key: string
        }
        Update: {
          created_at?: string
          description?: string
          key?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          granted_at: string
          granted_by_user_id: string | null
          organization_id: string
          permission_key: string
          role_id: string
        }
        Insert: {
          granted_at?: string
          granted_by_user_id?: string | null
          organization_id: string
          permission_key: string
          role_id: string
        }
        Update: {
          granted_at?: string
          granted_by_user_id?: string | null
          organization_id?: string
          permission_key?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_organization_id_role_id_fkey"
            columns: ["organization_id", "role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "role_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          description: string
          id: string
          is_system: boolean
          key: Database["public"]["Enums"]["role_key"]
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          is_system?: boolean
          key: Database["public"]["Enums"]["role_key"]
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_system?: boolean
          key?: Database["public"]["Enums"]["role_key"]
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_objections: {
        Row: {
          created_at: string
          frequency: number
          id: string
          lead_id: string
          objection: string
          opportunity_id: string | null
          organization_id: string
          outcome: string | null
          recorded_by_user_id: string
          response_used: string | null
          stage: Database["public"]["Enums"]["lead_status"] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          frequency?: number
          id?: string
          lead_id: string
          objection: string
          opportunity_id?: string | null
          organization_id: string
          outcome?: string | null
          recorded_by_user_id: string
          response_used?: string | null
          stage?: Database["public"]["Enums"]["lead_status"] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          frequency?: number
          id?: string
          lead_id?: string
          objection?: string
          opportunity_id?: string | null
          organization_id?: string
          outcome?: string | null
          recorded_by_user_id?: string
          response_used?: string | null
          stage?: Database["public"]["Enums"]["lead_status"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_objections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_objections_organization_id_lead_id_fkey"
            columns: ["organization_id", "lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "sales_objections_organization_id_opportunity_id_fkey"
            columns: ["organization_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      shared_memories: {
        Row: {
          archived_at: string | null
          confidence: number | null
          content: string
          created_at: string
          created_by_actor_type: Database["public"]["Enums"]["actor_type"]
          created_by_agent_id: string | null
          created_by_user_id: string | null
          department: string | null
          expires_at: string | null
          id: string
          importance: number
          memory_type: string
          organization_id: string
          rejection_reason: string | null
          review_status: Database["public"]["Enums"]["memory_review_status"]
          reviewed_at: string | null
          reviewed_by_user_id: string | null
          search_vector: unknown
          sensitivity: Database["public"]["Enums"]["data_sensitivity"]
          title: string
          truth_classification: Database["public"]["Enums"]["memory_truth_classification"]
          updated_at: string
          venture_id: string | null
        }
        Insert: {
          archived_at?: string | null
          confidence?: number | null
          content: string
          created_at?: string
          created_by_actor_type: Database["public"]["Enums"]["actor_type"]
          created_by_agent_id?: string | null
          created_by_user_id?: string | null
          department?: string | null
          expires_at?: string | null
          id?: string
          importance?: number
          memory_type: string
          organization_id: string
          rejection_reason?: string | null
          review_status?: Database["public"]["Enums"]["memory_review_status"]
          reviewed_at?: string | null
          reviewed_by_user_id?: string | null
          search_vector?: unknown
          sensitivity?: Database["public"]["Enums"]["data_sensitivity"]
          title: string
          truth_classification: Database["public"]["Enums"]["memory_truth_classification"]
          updated_at?: string
          venture_id?: string | null
        }
        Update: {
          archived_at?: string | null
          confidence?: number | null
          content?: string
          created_at?: string
          created_by_actor_type?: Database["public"]["Enums"]["actor_type"]
          created_by_agent_id?: string | null
          created_by_user_id?: string | null
          department?: string | null
          expires_at?: string | null
          id?: string
          importance?: number
          memory_type?: string
          organization_id?: string
          rejection_reason?: string | null
          review_status?: Database["public"]["Enums"]["memory_review_status"]
          reviewed_at?: string | null
          reviewed_by_user_id?: string | null
          search_vector?: unknown
          sensitivity?: Database["public"]["Enums"]["data_sensitivity"]
          title?: string
          truth_classification?: Database["public"]["Enums"]["memory_truth_classification"]
          updated_at?: string
          venture_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shared_memories_organization_id_created_by_agent_id_fkey"
            columns: ["organization_id", "created_by_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "shared_memories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_memories_organization_id_venture_id_fkey"
            columns: ["organization_id", "venture_id"]
            isOneToOne: false
            referencedRelation: "ventures"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      ventures: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by_user_id: string | null
          description: string | null
          id: string
          name: string
          organization_id: string
          slug: string
          status: Database["public"]["Enums"]["venture_status"]
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by_user_id?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id: string
          slug: string
          status?: Database["public"]["Enums"]["venture_status"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by_user_id?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          slug?: string
          status?: Database["public"]["Enums"]["venture_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ventures_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      worker_capabilities: {
        Row: {
          capability: string
          detected_at: string
          enabled: boolean
          id: string
          metadata: Json
          organization_id: string
          version: string | null
          worker_id: string
        }
        Insert: {
          capability: string
          detected_at?: string
          enabled?: boolean
          id?: string
          metadata?: Json
          organization_id: string
          version?: string | null
          worker_id: string
        }
        Update: {
          capability?: string
          detected_at?: string
          enabled?: boolean
          id?: string
          metadata?: Json
          organization_id?: string
          version?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_capabilities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_capabilities_organization_id_worker_id_fkey"
            columns: ["organization_id", "worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      worker_job_events: {
        Row: {
          created_at: string
          event_type: string
          id: number
          job_id: string
          metadata: Json
          organization_id: string
          worker_id: string | null
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: never
          job_id: string
          metadata?: Json
          organization_id: string
          worker_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: never
          job_id?: string
          metadata?: Json
          organization_id?: string
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "worker_job_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_job_events_organization_id_job_id_fkey"
            columns: ["organization_id", "job_id"]
            isOneToOne: false
            referencedRelation: "worker_jobs"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "worker_job_events_organization_id_worker_id_fkey"
            columns: ["organization_id", "worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      worker_jobs: {
        Row: {
          assigned_worker_id: string | null
          cancelled_at: string | null
          claimed_at: string | null
          completed_at: string | null
          created_at: string
          created_by_agent_id: string | null
          error: Json | null
          failed_at: string | null
          id: string
          job_type: string
          lease_expires_at: string | null
          max_retries: number
          organization_id: string
          payload: Json
          priority: number
          queued_at: string
          required_capabilities: string[]
          result: Json | null
          retry_count: number
          started_at: string | null
          status: Database["public"]["Enums"]["worker_job_status"]
          updated_at: string
        }
        Insert: {
          assigned_worker_id?: string | null
          cancelled_at?: string | null
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          created_by_agent_id?: string | null
          error?: Json | null
          failed_at?: string | null
          id?: string
          job_type: string
          lease_expires_at?: string | null
          max_retries?: number
          organization_id: string
          payload?: Json
          priority?: number
          queued_at?: string
          required_capabilities?: string[]
          result?: Json | null
          retry_count?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["worker_job_status"]
          updated_at?: string
        }
        Update: {
          assigned_worker_id?: string | null
          cancelled_at?: string | null
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          created_by_agent_id?: string | null
          error?: Json | null
          failed_at?: string | null
          id?: string
          job_type?: string
          lease_expires_at?: string | null
          max_retries?: number
          organization_id?: string
          payload?: Json
          priority?: number
          queued_at?: string
          required_capabilities?: string[]
          result?: Json | null
          retry_count?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["worker_job_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_jobs_organization_id_assigned_worker_id_fkey"
            columns: ["organization_id", "assigned_worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "worker_jobs_organization_id_created_by_agent_id_fkey"
            columns: ["organization_id", "created_by_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "worker_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      workers: {
        Row: {
          architecture: string | null
          cpu: string | null
          created_at: string
          disabled_at: string | null
          display_name: string
          hostname: string | null
          id: string
          last_heartbeat_at: string | null
          operating_system: string | null
          organization_id: string
          ram_mb: number | null
          registered_at: string
          status: Database["public"]["Enums"]["worker_status"]
          token_hash: string
          updated_at: string
          worker_code: string
        }
        Insert: {
          architecture?: string | null
          cpu?: string | null
          created_at?: string
          disabled_at?: string | null
          display_name: string
          hostname?: string | null
          id?: string
          last_heartbeat_at?: string | null
          operating_system?: string | null
          organization_id: string
          ram_mb?: number | null
          registered_at?: string
          status?: Database["public"]["Enums"]["worker_status"]
          token_hash: string
          updated_at?: string
          worker_code: string
        }
        Update: {
          architecture?: string | null
          cpu?: string | null
          created_at?: string
          disabled_at?: string | null
          display_name?: string
          hostname?: string | null
          id?: string
          last_heartbeat_at?: string | null
          operating_system?: string | null
          organization_id?: string
          ram_mb?: number | null
          registered_at?: string
          status?: Database["public"]["Enums"]["worker_status"]
          token_hash?: string
          updated_at?: string
          worker_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "workers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_execute_agents: {
        Args: { p_organization_id: string }
        Returns: boolean
      }
      claim_worker_job: {
        Args: { p_organization_id: string; p_worker_id: string }
        Returns: {
          assigned_worker_id: string | null
          cancelled_at: string | null
          claimed_at: string | null
          completed_at: string | null
          created_at: string
          created_by_agent_id: string | null
          error: Json | null
          failed_at: string | null
          id: string
          job_type: string
          lease_expires_at: string | null
          max_retries: number
          organization_id: string
          payload: Json
          priority: number
          queued_at: string
          required_capabilities: string[]
          result: Json | null
          retry_count: number
          started_at: string | null
          status: Database["public"]["Enums"]["worker_job_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "worker_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      recover_expired_worker_jobs: {
        Args: { p_organization_id: string }
        Returns: number
      }
      review_memory: {
        Args: {
          p_decision: Database["public"]["Enums"]["memory_review_status"]
          p_memory_id: string
          p_rejection_reason?: string
        }
        Returns: {
          archived_at: string | null
          confidence: number | null
          content: string
          created_at: string
          created_by_actor_type: Database["public"]["Enums"]["actor_type"]
          created_by_agent_id: string | null
          created_by_user_id: string | null
          department: string | null
          expires_at: string | null
          id: string
          importance: number
          memory_type: string
          organization_id: string
          rejection_reason: string | null
          review_status: Database["public"]["Enums"]["memory_review_status"]
          reviewed_at: string | null
          reviewed_by_user_id: string | null
          search_vector: unknown
          sensitivity: Database["public"]["Enums"]["data_sensitivity"]
          title: string
          truth_classification: Database["public"]["Enums"]["memory_truth_classification"]
          updated_at: string
          venture_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "shared_memories"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      search_knowledge: {
        Args: {
          p_match_count?: number
          p_min_similarity?: number
          p_organization_id: string
          p_query_embedding: string
          p_venture_id?: string
        }
        Returns: {
          chunk_id: string
          content: string
          content_hash: string
          document_id: string
          document_title: string
          embedding_dimensions: number
          embedding_model: string
          sensitivity: Database["public"]["Enums"]["data_sensitivity"]
          similarity: number
          venture_id: string
        }[]
      }
    }
    Enums: {
      actor_type: "human" | "agent" | "system"
      agent_conversation_status: "active" | "closed"
      agent_message_modality: "text" | "voice"
      agent_message_role: "user" | "assistant" | "tool"
      agent_run_status:
        | "queued"
        | "running"
        | "completed"
        | "failed"
        | "cancelled"
        | "budget_exceeded"
        | "timed_out"
      agent_status: "active" | "inactive" | "archived"
      agent_task_priority: "low" | "normal" | "high" | "urgent"
      agent_task_status:
        | "queued"
        | "running"
        | "completed"
        | "failed"
        | "cancelled"
      commercial_research_type:
        | "industry"
        | "icp"
        | "competitor"
        | "company"
        | "pricing"
        | "pain_point"
        | "buying_trigger"
        | "automation_opportunity"
      content_output_status:
        | "draft"
        | "review"
        | "approved"
        | "rejected"
        | "archived"
      content_output_type:
        | "brief"
        | "reel_concept"
        | "hook"
        | "script"
        | "campaign_concept"
        | "landing_page_concept"
        | "offer_angle"
        | "positioning"
        | "content_calendar"
        | "lead_magnet"
      data_sensitivity: "public" | "internal" | "confidential" | "restricted"
      document_source_type: "upload" | "url" | "manual" | "integration"
      document_status:
        | "registered"
        | "processing"
        | "ready"
        | "failed"
        | "archived"
      lead_status:
        | "new"
        | "researching"
        | "qualified"
        | "contact_ready"
        | "contacted"
        | "engaged"
        | "meeting"
        | "proposal"
        | "negotiation"
        | "won"
        | "lost"
      member_status: "invited" | "active" | "suspended"
      memory_review_status: "pending_review" | "accepted" | "rejected"
      memory_source_type:
        | "document"
        | "document_chunk"
        | "url"
        | "business_record"
        | "human"
        | "agent_output"
      memory_truth_classification:
        | "fact"
        | "inference"
        | "opinion"
        | "recommendation"
      opportunity_stage:
        | "qualified"
        | "meeting"
        | "proposal"
        | "negotiation"
        | "won"
        | "lost"
      organization_status: "active" | "archived"
      role_key: "owner" | "admin" | "operator" | "viewer"
      task_handoff_type:
        | "research_to_cmo"
        | "research_to_sales"
        | "cmo_to_sales"
        | "ceo_to_specialist"
      venture_status: "active" | "paused" | "archived"
      worker_job_status:
        | "queued"
        | "claimed"
        | "running"
        | "completed"
        | "failed"
        | "cancelled"
      worker_status: "online" | "offline" | "busy" | "disabled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      actor_type: ["human", "agent", "system"],
      agent_conversation_status: ["active", "closed"],
      agent_message_modality: ["text", "voice"],
      agent_message_role: ["user", "assistant", "tool"],
      agent_run_status: [
        "queued",
        "running",
        "completed",
        "failed",
        "cancelled",
        "budget_exceeded",
        "timed_out",
      ],
      agent_status: ["active", "inactive", "archived"],
      agent_task_priority: ["low", "normal", "high", "urgent"],
      agent_task_status: [
        "queued",
        "running",
        "completed",
        "failed",
        "cancelled",
      ],
      commercial_research_type: [
        "industry",
        "icp",
        "competitor",
        "company",
        "pricing",
        "pain_point",
        "buying_trigger",
        "automation_opportunity",
      ],
      content_output_status: [
        "draft",
        "review",
        "approved",
        "rejected",
        "archived",
      ],
      content_output_type: [
        "brief",
        "reel_concept",
        "hook",
        "script",
        "campaign_concept",
        "landing_page_concept",
        "offer_angle",
        "positioning",
        "content_calendar",
        "lead_magnet",
      ],
      data_sensitivity: ["public", "internal", "confidential", "restricted"],
      document_source_type: ["upload", "url", "manual", "integration"],
      document_status: [
        "registered",
        "processing",
        "ready",
        "failed",
        "archived",
      ],
      lead_status: [
        "new",
        "researching",
        "qualified",
        "contact_ready",
        "contacted",
        "engaged",
        "meeting",
        "proposal",
        "negotiation",
        "won",
        "lost",
      ],
      member_status: ["invited", "active", "suspended"],
      memory_review_status: ["pending_review", "accepted", "rejected"],
      memory_source_type: [
        "document",
        "document_chunk",
        "url",
        "business_record",
        "human",
        "agent_output",
      ],
      memory_truth_classification: [
        "fact",
        "inference",
        "opinion",
        "recommendation",
      ],
      opportunity_stage: [
        "qualified",
        "meeting",
        "proposal",
        "negotiation",
        "won",
        "lost",
      ],
      organization_status: ["active", "archived"],
      role_key: ["owner", "admin", "operator", "viewer"],
      task_handoff_type: [
        "research_to_cmo",
        "research_to_sales",
        "cmo_to_sales",
        "ceo_to_specialist",
      ],
      venture_status: ["active", "paused", "archived"],
      worker_job_status: [
        "queued",
        "claimed",
        "running",
        "completed",
        "failed",
        "cancelled",
      ],
      worker_status: ["online", "offline", "busy", "disabled"],
    },
  },
} as const

