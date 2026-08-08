import { RETRIEVAL_STRATEGIES, RetrievalStrategyType } from '@/lib/constants/retrieval';

export class QueryClassifier {
  /**
   * Analyzes natural language query text to determine the optimal retrieval strategy.
   */
  public classify(query: string): RetrievalStrategyType {
    const q = query.trim().toLowerCase();

    // Exact structured keywords (recency + file type or category lookup)
    const isStructuredPattern =
      /^(latest|newest|recent|first|my)\s+(resume|certificate|project|internship|achievement|portfolio|document|file)s?$/i.test(
        q
      );

    if (isStructuredPattern) {
      return RETRIEVAL_STRATEGIES.STRUCTURED;
    }

    // Hybrid patterns (combining temporal/category qualifier with topic query)
    const isHybridPattern =
      /(latest|recent|newest|top)\s+(certificate|project|internship|skill|achievement|academic)s?\s+(with|using|in|about|for)/i.test(
        q
      ) || /(certificate|project|internship)s?\s+(from|in)\s+\d{4}/i.test(q);

    if (isHybridPattern) {
      return RETRIEVAL_STRATEGIES.HYBRID;
    }

    // Default semantic search for natural language conceptual queries
    return RETRIEVAL_STRATEGIES.SEMANTIC;
  }
}
