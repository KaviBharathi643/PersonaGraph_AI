import { RetrievalPlan } from '@/lib/ai/types/retrieval';
import { RETRIEVAL_STRATEGIES, RetrievalStrategyType } from '@/lib/constants/retrieval';
import { QueryClassifier } from './retrieval/query-classifier';

export class RetrievalPlanner {
  constructor(private readonly classifier: QueryClassifier) {}

  public createPlan(
    query: string,
    strategyOverride?: RetrievalStrategyType,
    categoryFilter?: string
  ): RetrievalPlan {
    const strategy = strategyOverride || this.classifier.classify(query);

    switch (strategy) {
      case RETRIEVAL_STRATEGIES.STRUCTURED:
        return {
          query,
          strategy: RETRIEVAL_STRATEGIES.STRUCTURED,
          topK: 10,
          threshold: 0.0,
          requiresReranking: true,
          requiresRAGSynthesis: false,
          filterCategory: categoryFilter,
        };

      case RETRIEVAL_STRATEGIES.HYBRID:
        return {
          query,
          strategy: RETRIEVAL_STRATEGIES.HYBRID,
          topK: 15,
          threshold: 0.45,
          requiresReranking: true,
          requiresRAGSynthesis: true,
          filterCategory: categoryFilter,
        };

      case RETRIEVAL_STRATEGIES.SEMANTIC:
      default:
        return {
          query,
          strategy: RETRIEVAL_STRATEGIES.SEMANTIC,
          topK: 10,
          threshold: 0.50,
          requiresReranking: true,
          requiresRAGSynthesis: true,
          filterCategory: categoryFilter,
        };
    }
  }
}
