/**
 * Centralized AI Constants & Model Configuration.
 */
export const AI_MODELS = {
  FLASH: 'gemini-flash-latest',
  PRO: 'gemini-flash-latest',
  EMBEDDING: 'gemini-embedding-001',
} as const;

export const PROMPT_VERSION = '1.0.0';
export const PARSER_VERSION = '1.0.0';

export const DEFAULT_AI_TIMEOUT_MS = 45000; // 45 seconds

export const PARSER_STATUS = {
  PENDING: 'PENDING',
  FETCHING: 'FETCHING',
  PARSING: 'PARSING',
  VALIDATING: 'VALIDATING',
  SAVING: 'SAVING',
  PARSED: 'PARSED',
  PARTIAL_SUCCESS: 'PARTIAL_SUCCESS',
  FAILED: 'FAILED',
} as const;

export type ParserStatus = keyof typeof PARSER_STATUS;
