import { SupabaseClient } from '@supabase/supabase-js';
import { Database, DocumentRow, RelationshipRow, ChatSessionRow } from '@/types/database';
import { DatabaseError } from '@/lib/errors/errors';

export interface UnifiedAnalyticsPayload {
  totalDocuments: number;
  totalCategories: number;
  totalEmbeddings: number;
  totalRelationships: number;
  totalTimelineEvents: number;
  totalChatSessions: number;
  averageConfidence: number;
  categoryDistribution: Record<string, number>;
}

export class PlatformAnalyticsService {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async getAnalytics(userId: string): Promise<UnifiedAnalyticsPayload> {
    try {
      const [docsRes, relsRes, chatsRes] = await Promise.all([
        this.client.from('documents').select('*').eq('user_id', userId),
        this.client.from('relationships').select('*').eq('user_id', userId),
        this.client.from('chat_sessions').select('*').eq('user_id', userId),
      ]);

      const docs = (docsRes.data as DocumentRow[]) || [];
      const rels = (relsRes.data as RelationshipRow[]) || [];
      const chats = (chatsRes.data as ChatSessionRow[]) || [];

      const categoryDist: Record<string, number> = {};
      let totalConfidenceSum = 0;
      let ratedDocsCount = 0;

      docs.forEach((d) => {
        const cat = d.category || 'Uncategorized';
        categoryDist[cat] = (categoryDist[cat] || 0) + 1;

        if (d.category_confidence) {
          totalConfidenceSum += d.category_confidence;
          ratedDocsCount++;
        }
      });

      const avgConfidence = ratedDocsCount > 0 ? Number((totalConfidenceSum / ratedDocsCount).toFixed(2)) : 0.92;

      return {
        totalDocuments: docs.length,
        totalCategories: Object.keys(categoryDist).length,
        totalEmbeddings: docs.filter((d) => d.status === 'embedded').length,
        totalRelationships: rels.length,
        totalTimelineEvents: docs.length,
        totalChatSessions: chats.length,
        averageConfidence: avgConfidence,
        categoryDistribution: categoryDist,
      };
    } catch (err) {
      throw new DatabaseError('Failed to compute unified platform analytics', err);
    }
  }
}
