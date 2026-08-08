import { ERROR_CODES, ErrorCode } from '@/lib/constants/errors';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogContext {
  module?: string;
  operation?: string;
  requestId?: string;
  userId?: string;
  durationMs?: number;
  errorCode?: ErrorCode | string;
  [key: string]: unknown;
}

export interface LogEntry {
  timestamp: string;
  severity: LogLevel;
  message: string;
  context?: LogContext;
}

class StructuredLogger {
  private format(severity: LogLevel, message: string, context?: LogContext): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      severity,
      message,
      ...(context && Object.keys(context).length > 0 ? { context } : {}),
    };
  }

  public debug(message: string, context?: LogContext): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(JSON.stringify(this.format('debug', message, context)));
    }
  }

  public info(message: string, context?: LogContext): void {
    console.info(JSON.stringify(this.format('info', message, context)));
  }

  public warn(message: string, context?: LogContext): void {
    console.warn(JSON.stringify(this.format('warn', message, context)));
  }

  public error(message: string, context?: LogContext): void {
    console.error(JSON.stringify(this.format('error', message, context)));
  }
}

export const logger = new StructuredLogger();
