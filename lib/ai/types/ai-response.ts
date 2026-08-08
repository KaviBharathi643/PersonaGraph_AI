export interface AIResponseTokenUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface AIResponsePayload {
  rawContent: string;
  jsonOutput?: Record<string, unknown>;
  model: string;
  durationMs: number;
  tokenUsage?: AIResponseTokenUsage;
}
