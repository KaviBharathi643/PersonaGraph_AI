/**
 * Reserved Circuit Breaker Boundary Interface.
 * For future AI service resilience and rate limit fallback management.
 */
export interface ICircuitBreaker {
  execute<T>(operation: () => Promise<T>): Promise<T>;
  isOpen(): boolean;
}

export class PassThroughCircuitBreaker implements ICircuitBreaker {
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    return await operation();
  }

  isOpen(): boolean {
    return false;
  }
}
