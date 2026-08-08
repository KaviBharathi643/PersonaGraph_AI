import { ERROR_CODES, ErrorCode } from '@/lib/constants/errors';

export abstract class AppError extends Error {
  public abstract readonly code: ErrorCode;
  public abstract readonly statusCode: number;

  constructor(
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  public readonly code = ERROR_CODES.VALIDATION_ERROR;
  public readonly statusCode = 400;
}

export class AuthenticationError extends AppError {
  public readonly code = ERROR_CODES.AUTHENTICATION_ERROR;
  public readonly statusCode = 401;
}

export class AuthorizationError extends AppError {
  public readonly code = ERROR_CODES.AUTHORIZATION_ERROR;
  public readonly statusCode = 403;
}

export class StorageError extends AppError {
  public readonly code = ERROR_CODES.STORAGE_ERROR;
  public readonly statusCode = 500;
}

export class UploadError extends AppError {
  public readonly code = ERROR_CODES.STORAGE_ERROR;
  public readonly statusCode = 400;
}

export class DatabaseError extends AppError {
  public readonly code = ERROR_CODES.DATABASE_ERROR;
  public readonly statusCode = 500;
}

export class RateLimitError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 429;
}

export class TimeoutError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 540;
}

export class GeminiResponseError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 502;
}

export class UnsupportedFileError extends AppError {
  public readonly code = ERROR_CODES.VALIDATION_ERROR;
  public readonly statusCode = 415;
}

export class StorageFetchError extends AppError {
  public readonly code = ERROR_CODES.STORAGE_ERROR;
  public readonly statusCode = 500;
}

export class ParsingError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 500;
}

export class CategorizationError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 500;
}

export class LowConfidenceError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 422;
}

export class EmbeddingError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 500;
}

export class ChunkingError extends AppError {
  public readonly code = ERROR_CODES.VALIDATION_ERROR;
  public readonly statusCode = 400;
}

export class VectorValidationError extends AppError {
  public readonly code = ERROR_CODES.VALIDATION_ERROR;
  public readonly statusCode = 422;
}

export class RelationshipInferenceError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 500;
}

export class RelationshipValidationError extends AppError {
  public readonly code = ERROR_CODES.VALIDATION_ERROR;
  public readonly statusCode = 422;
}

export class TimelineError extends AppError {
  public readonly code = ERROR_CODES.UNKNOWN_ERROR;
  public readonly statusCode = 500;
}

export class ExportError extends AppError {
  public readonly code = ERROR_CODES.UNKNOWN_ERROR;
  public readonly statusCode = 500;
}

export class RetrievalError extends AppError {
  public readonly code = ERROR_CODES.UNKNOWN_ERROR;
  public readonly statusCode = 500;
}

export class RerankingError extends AppError {
  public readonly code = ERROR_CODES.UNKNOWN_ERROR;
  public readonly statusCode = 500;
}

export class RAGSynthesisError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 500;
}

export class ChatError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 500;
}

export class SessionError extends AppError {
  public readonly code = ERROR_CODES.DATABASE_ERROR;
  public readonly statusCode = 500;
}

export class StreamingError extends AppError {
  public readonly code = ERROR_CODES.AI_SERVICE_ERROR;
  public readonly statusCode = 500;
}

export class PersistenceError extends AppError {
  public readonly code = ERROR_CODES.DATABASE_ERROR;
  public readonly statusCode = 500;
}

export class UnknownError extends AppError {
  public readonly code = ERROR_CODES.UNKNOWN_ERROR;
  public readonly statusCode = 500;
}
