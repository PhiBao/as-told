// This file was auto-generated. Do not edit.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      ask_events: {
        Row: {
          created_at: string
          id: number
          latency_ms: number
          match_type: string | null
          outcome: string
          passage_id: string | null
          question_text: string
          recipe_id: string
          top_similarity: number | null
        }
        Insert: {
          created_at?: string
          id?: never
          latency_ms: number
          match_type?: string | null
          outcome: string
          passage_id?: string | null
          question_text: string
          recipe_id: string
          top_similarity?: number | null
        }
        Update: {
          created_at?: string
          id?: never
          latency_ms?: number
          match_type?: string | null
          outcome?: string
          passage_id?: string | null
          question_text?: string
          recipe_id?: string
          top_similarity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ask_events_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      gap_questions: {
        Row: {
          answer_passage_id: string | null
          answered_at: string | null
          created_at: string
          id: string
          normalized_text: string
          question_text: string
          recipe_id: string
          status: string
        }
        Insert: {
          answer_passage_id?: string | null
          answered_at?: string | null
          created_at?: string
          id?: string
          normalized_text: string
          question_text: string
          recipe_id: string
          status?: string
        }
        Update: {
          answer_passage_id?: string | null
          answered_at?: string | null
          created_at?: string
          id?: string
          normalized_text?: string
          question_text?: string
          recipe_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gap_questions_answer_passage_fk"
            columns: ["answer_passage_id"]
            isOneToOne: false
            referencedRelation: "passages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gap_questions_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      passages: {
        Row: {
          audio_key: string | null
          chunk_index: number
          created_at: string
          embedding: string
          end_ms: number
          gap_question_id: string | null
          id: string
          kind: string
          prompt_question: string | null
          quote_text: string | null
          recipe_id: string
          retrieval_text: string
          start_ms: number
          step_index: number | null
          transcribe_job_name: string | null
          transcript_status: string
        }
        Insert: {
          audio_key?: string | null
          chunk_index: number
          created_at?: string
          embedding: string
          end_ms: number
          gap_question_id?: string | null
          id?: string
          kind: string
          prompt_question?: string | null
          quote_text?: string | null
          recipe_id: string
          retrieval_text: string
          start_ms: number
          step_index?: number | null
          transcribe_job_name?: string | null
          transcript_status?: string
        }
        Update: {
          audio_key?: string | null
          chunk_index?: number
          created_at?: string
          embedding?: string
          end_ms?: number
          gap_question_id?: string | null
          id?: string
          kind?: string
          prompt_question?: string | null
          quote_text?: string | null
          recipe_id?: string
          retrieval_text?: string
          start_ms?: number
          step_index?: number | null
          transcribe_job_name?: string | null
          transcript_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "passages_gap_question_id_fkey"
            columns: ["gap_question_id"]
            isOneToOne: false
            referencedRelation: "gap_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "passages_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_buckets: {
        Row: {
          bucket_key: string
          hits: number
          window_start: string
        }
        Insert: {
          bucket_key: string
          hits: number
          window_start: string
        }
        Update: {
          bucket_key?: string
          hits?: number
          window_start?: string
        }
        Relationships: []
      }
      recipe_invites: {
        Row: {
          created_at: string
          id: string
          recipe_id: string
          revoked_at: string | null
          token_hash: string
        }
        Insert: {
          created_at?: string
          id?: string
          recipe_id: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          recipe_id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_invites_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          audio_format: string | null
          audio_key: string | null
          audio_mime: string | null
          cook_name: string
          created_at: string
          duration_ms: number
          id: string
          is_demo: boolean
          owner_id: string | null
          processing_error: string | null
          slug: string
          status: string
          title: string
          transcribe_job_name: string | null
          updated_at: string
        }
        Insert: {
          audio_format?: string | null
          audio_key?: string | null
          audio_mime?: string | null
          cook_name: string
          created_at?: string
          duration_ms?: number
          id?: string
          is_demo?: boolean
          owner_id?: string | null
          processing_error?: string | null
          slug: string
          status?: string
          title: string
          transcribe_job_name?: string | null
          updated_at?: string
        }
        Update: {
          audio_format?: string | null
          audio_key?: string | null
          audio_mime?: string | null
          cook_name?: string
          created_at?: string
          duration_ms?: number
          id?: string
          is_demo?: boolean
          owner_id?: string | null
          processing_error?: string | null
          slug?: string
          status?: string
          title?: string
          transcribe_job_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_gap_answer_transcript: {
        Args: {
          p_embedding: string
          p_passage_id: string
          p_quote_text: string
          p_retrieval_text: string
          p_status: string
        }
        Returns: undefined
      }
      consume_rate_limit: {
        Args: {
          p_bucket_key: string
          p_limit: number
          p_window_seconds: number
        }
        Returns: boolean
      }
      create_gap_answer_passage: {
        Args: {
          p_audio_key: string
          p_duration_ms: number
          p_embedding: string
          p_gap_question_id: string
        }
        Returns: string
      }
      finalize_recipe_passages: {
        Args: { p_duration_ms: number; p_passages: Json; p_recipe_id: string }
        Returns: number
      }
      match_passages: {
        Args: {
          p_match_count?: number
          p_query_embedding: string
          p_recipe_id: string
        }
        Returns: {
          audio_key: string
          chunk_index: number
          end_ms: number
          gap_question_id: string
          id: string
          kind: string
          prompt_question: string
          quote_text: string
          similarity: number
          start_ms: number
          step_index: number
          transcript_status: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalAmplify">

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
  public: {
    Enums: {},
  },
} as const
