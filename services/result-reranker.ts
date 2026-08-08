import { DocumentRow, RelationshipRow } from '@/types/database';
import { RerankedResult, ScoreBreakdown } from '@/lib/ai/types/retrieval';
import { RERANK_WEIGHTS } from '@/lib/constants/retrieval';

export interface CandidateResult {
  document: DocumentRow;
  vectorSimilarity: number;
  chunkId?: string;
  chunkText?: string;
}

export class ResultReranker {
  /**
   * Multi-Signal Composite Reranking Engine combining 5 distinct signals.
   */
  public rerank(
    candidates: CandidateResult[],
    relationships: RelationshipRow[],
    timelineImportanceMap: Map<string, number>,
    targetCategory?: string
  ): RerankedResult[] {
    const docDegreeMap = new Map<string, number>();
    relationships.forEach((rel) => {
      docDegreeMap.set(rel.source_document_id, (docDegreeMap.get(rel.source_document_id) || 0) + 1);
      docDegreeMap.set(rel.target_document_id, (docDegreeMap.get(rel.target_document_id) || 0) + 1);
    });

    const now = Date.now();

    const reranked: RerankedResult[] = candidates.map((cand) => {
      const doc = cand.document;

      // Signal 1: Vector Similarity (0.0 to 1.0)
      const vectorSimilarity = Math.min(1.0, Math.max(0.0, cand.vectorSimilarity));

      // Signal 2: Relationship Strength (Normalized graph degree 0.0 to 1.0)
      const degree = docDegreeMap.get(doc.id) || 0;
      const relationshipStrength = Math.min(1.0, degree / 5.0);

      // Signal 3: Timeline Importance (Normalized from 0-100 score)
      const rawTimelineScore = timelineImportanceMap.get(doc.id) || 20;
      const timelineImportance = Math.min(1.0, rawTimelineScore / 100.0);

      // Signal 4: Category Match (1.0 if matching target category filter, else 0.5)
      const categoryMatch = targetCategory && targetCategory !== 'All'
        ? (doc.category === targetCategory ? 1.0 : 0.2)
        : 0.8;

      // Signal 5: Recency Bonus (Decays linearly over 2 years)
      const eventTime = doc.event_date ? new Date(doc.event_date).getTime() : new Date(doc.created_at).getTime();
      const ageDays = (now - eventTime) / (1000 * 60 * 60 * 24);
      const recencyBonus = Math.max(0.0, 1.0 - ageDays / 730);

      // Weighted Composite Score Calculation
      const finalScore = Number(
        (
          RERANK_WEIGHTS.VECTOR_SIMILARITY * vectorSimilarity +
          RERANK_WEIGHTS.RELATIONSHIP_STRENGTH * relationshipStrength +
          RERANK_WEIGHTS.TIMELINE_IMPORTANCE * timelineImportance +
          RERANK_WEIGHTS.CATEGORY_MATCH * categoryMatch +
          RERANK_WEIGHTS.RECENCY_BONUS * recencyBonus
        ).toFixed(4)
      );

      const scores: ScoreBreakdown = {
        vectorSimilarity,
        relationshipStrength,
        timelineImportance,
        categoryMatch,
        recencyBonus,
        finalScore,
      };

      return {
        document: doc,
        chunkId: cand.chunkId,
        chunkText: cand.chunkText,
        scores,
      };
    });

    // Deterministic sorting: finalScore (desc) -> event_date (desc) -> id (lexicographical)
    reranked.sort((a, b) => {
      if (b.scores.finalScore !== a.scores.finalScore) {
        return b.scores.finalScore - a.scores.finalScore;
      }
      const timeA = new Date(a.document.event_date || a.document.created_at).getTime();
      const timeB = new Date(b.document.event_date || b.document.created_at).getTime();
      if (timeA !== timeB) return timeB - timeA;
      return a.document.id.localeCompare(b.document.id);
    });

    return reranked;
  }
}
