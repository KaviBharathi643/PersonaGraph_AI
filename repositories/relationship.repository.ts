import { SupabaseClient } from '@supabase/supabase-js';
import { Database, RelationshipRow } from '@/types/database';
import { GraphMetrics } from '@/lib/ai/types/relationship';
import { DatabaseError } from '@/lib/errors/errors';
import { logger } from '@/lib/logger/logger';

export interface InsertRelationshipInput {
  user_id: string;
  source_document_id: string;
  target_document_id: string;
  relationship_type: string;
  confidence?: number;
  explanation?: string | null;
  supporting_entities?: string[] | null;
  supporting_chunks?: string[] | null;
  supporting_documents?: string[] | null;
  reasoning_model?: string;
  relationship_version?: string;
  relationship_schema_version?: string;
  created_by_ai?: boolean;
}

export class RelationshipRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Batch upserts relationship edges into public.relationships table.
   */
  async batchUpsert(relationships: InsertRelationshipInput[]): Promise<RelationshipRow[]> {
    if (!relationships || relationships.length === 0) return [];

    try {
      const { data, error } = await (this.client.from('relationships') as ReturnType<SupabaseClient<Database>['from']>)
        .upsert(relationships, {
          onConflict: 'user_id,source_document_id,target_document_id,relationship_type',
        })
        .select();

      if (error) {
        logger.error('Failed to batch upsert relationships', {
          module: 'RelationshipRepository',
          operation: 'batchUpsert',
          count: relationships.length,
          errorCode: error.code,
        });
        throw new DatabaseError(`Failed to upsert relationships: ${error.message}`, error);
      }

      return (data as RelationshipRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error batch upserting relationships', err);
    }
  }

  /**
   * Retrieves all relationship edges for an authenticated user.
   */
  async getByUserId(userId: string): Promise<RelationshipRow[]> {
    try {
      const { data, error } = await this.client
        .from('relationships')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        logger.error('Failed to fetch user relationships', {
          module: 'RelationshipRepository',
          operation: 'getByUserId',
          userId,
        });
        throw new DatabaseError(`Failed to fetch relationships: ${error.message}`, error);
      }

      return (data as RelationshipRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching user relationships', err);
    }
  }

  /**
   * Deletes obsolete edges linked to specific document IDs during incremental graph re-merging.
   */
  async deleteObsoleteByDocumentIds(documentIds: string[], userId: string): Promise<void> {
    if (!documentIds || documentIds.length === 0) return;

    try {
      const { error: sourceErr } = await this.client
        .from('relationships')
        .delete()
        .eq('user_id', userId)
        .in('source_document_id', documentIds);

      const { error: targetErr } = await this.client
        .from('relationships')
        .delete()
        .eq('user_id', userId)
        .in('target_document_id', documentIds);

      if (sourceErr || targetErr) {
        logger.error('Failed to delete obsolete relationship edges', {
          module: 'RelationshipRepository',
          operation: 'deleteObsoleteByDocumentIds',
          userId,
        });
      }
    } catch (err) {
      logger.error('Unexpected error deleting obsolete edges', {
        module: 'RelationshipRepository',
        operation: 'deleteObsoleteByDocumentIds',
        err,
      });
    }
  }

  /**
   * Computes graph metrics (node count, edge count, average degree, distribution).
   */
  async getGraphMetrics(userId: string, nodeCount: number): Promise<GraphMetrics> {
    const edges = await this.getByUserId(userId);
    const edgeCount = edges.length;
    const averageDegree = nodeCount > 0 ? Number(((edgeCount * 2) / nodeCount).toFixed(2)) : 0;

    const distribution: Record<string, number> = {};
    edges.forEach((e) => {
      distribution[e.relationship_type] = (distribution[e.relationship_type] || 0) + 1;
    });

    return {
      nodeCount,
      edgeCount,
      averageDegree,
      relationshipDistribution: distribution,
    };
  }
}
