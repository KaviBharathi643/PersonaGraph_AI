import { Profile, ProfileInsert, ProfileUpdate } from './profile';

export type DocumentFileType =
  | 'certificate'
  | 'resume'
  | 'project_report'
  | 'internship_letter'
  | 'portfolio_link'
  | 'other';

export type DocumentStatus =
  | 'pending'
  | 'parsed'
  | 'categorized'
  | 'embedded'
  | 'failed';

export type DocumentCategory =
  | 'Projects'
  | 'Skills'
  | 'Certifications'
  | 'Internships'
  | 'Achievements'
  | 'Academics';

export interface DocumentRow {
  id: string;
  user_id: string;
  file_path: string;
  file_type: DocumentFileType;
  original_filename: string | null;
  status: DocumentStatus;
  extracted_text: string | null;
  extracted_fields: Record<string, unknown> | null;
  category: DocumentCategory | null;
  category_confidence: number | null;
  event_date: string | null;
  created_at: string;
}

export interface DocumentEntityRow {
  id: string;
  document_id: string;
  user_id: string;
  entity_type: string;
  entity_name: string;
  normalized_name: string;
  confidence: number | null;
  source_span: string | null;
  extraction_method: string;
  created_by_ai: boolean;
  created_at: string;
}

export interface CategoryHistoryRow {
  id: string;
  document_id: string;
  user_id: string;
  old_category: string | null;
  new_category: string;
  changed_by: string;
  changed_at: string;
  reason: string | null;
}

export interface EmbeddingRow {
  id: string;
  document_id: string;
  user_id: string;
  chunk_index: number;
  chunk_hash: string | null;
  chunk_text: string;
  chunk_summary: string | null;
  source_section: string | null;
  start_offset: number | null;
  end_offset: number | null;
  category: string | null;
  entity_ids: string[] | null;
  normalized_entities: string[] | null;
  document_title: string | null;
  document_type: string | null;
  provider_name: string | null;
  generated_by_ai: boolean;
  batch_id: string | null;
  embedding: number[];
  embedding_model: string;
  embedding_dimension: number;
  embedding_version: string;
  chunk_schema_version: string;
  token_count: number;
  created_at: string;
}

export interface RelationshipRow {
  id: string;
  user_id: string;
  source_document_id: string;
  target_document_id: string;
  relationship_type: string;
  confidence: number | null;
  explanation: string | null;
  supporting_entities: string[] | null;
  supporting_chunks: string[] | null;
  supporting_documents: string[] | null;
  reasoning_model: string;
  relationship_version: string;
  relationship_schema_version: string;
  created_by_ai: boolean;
  created_at: string;
}

export interface ChatSessionRow {
  id: string;
  user_id: string;
  session_title: string;
  conversation_summary: string | null;
  active_topics: string[] | null;
  last_referenced_documents: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageRow {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  cited_document_ids: string[] | null;
  retrieval_query_id: string | null;
  retrieved_document_ids: string[] | null;
  retrieved_chunk_ids: string[] | null;
  relationship_ids: string[] | null;
  timeline_events: string[] | null;
  confidence_level: string;
  confidence_score: number;
  generation_model: string;
  created_at: string;
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      documents: {
        Row: DocumentRow;
        Insert: Omit<DocumentRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<DocumentRow, 'id' | 'user_id' | 'created_at'>>;
        Relationships: [];
      };
      document_entities: {
        Row: DocumentEntityRow;
        Insert: Omit<DocumentEntityRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<DocumentEntityRow, 'id' | 'document_id' | 'user_id' | 'created_at'>>;
        Relationships: [];
      };
      category_history: {
        Row: CategoryHistoryRow;
        Insert: Omit<CategoryHistoryRow, 'id' | 'changed_at'> & { id?: string; changed_at?: string };
        Update: Partial<Omit<CategoryHistoryRow, 'id' | 'document_id' | 'user_id' | 'changed_at'>>;
        Relationships: [];
      };
      embeddings: {
        Row: EmbeddingRow;
        Insert: Omit<EmbeddingRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<EmbeddingRow, 'id' | 'document_id' | 'user_id' | 'created_at'>>;
        Relationships: [];
      };
      relationships: {
        Row: RelationshipRow;
        Insert: Omit<RelationshipRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<RelationshipRow, 'id' | 'user_id' | 'created_at'>>;
        Relationships: [];
      };
      chat_sessions: {
        Row: ChatSessionRow;
        Insert: Omit<ChatSessionRow, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<ChatSessionRow, 'id' | 'user_id' | 'created_at'>>;
        Relationships: [];
      };
      chat_messages: {
        Row: ChatMessageRow;
        Insert: Omit<ChatMessageRow, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<ChatMessageRow, 'id' | 'session_id' | 'created_at'>>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      match_embeddings: {
        Args: {
          query_embedding: number[];
          match_threshold: number;
          match_count: number;
          p_user_id: string;
          filter_category?: string;
        };
        Returns: {
          id: string;
          document_id: string;
          user_id: string;
          chunk_index: number;
          chunk_text: string;
          chunk_summary: string | null;
          source_section: string | null;
          category: string | null;
          entity_ids: string[] | null;
          normalized_entities: string[] | null;
          document_title: string | null;
          document_type: string | null;
          similarity: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
