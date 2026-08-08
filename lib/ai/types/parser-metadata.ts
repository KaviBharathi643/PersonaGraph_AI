export interface ParserExecutionMetadata {
  ai_model: string;
  provider_name: string;
  parser_version: string;
  prompt_version: string;
  parsed_at: string;
  processing_duration_ms: number;
  retry_count: number;
  token_usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  parsing_outcome?: 'PARSED' | 'PARTIAL_SUCCESS' | 'FAILED';
  validation_warnings?: string[];
}
