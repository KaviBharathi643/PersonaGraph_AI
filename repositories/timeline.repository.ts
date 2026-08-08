import { SupabaseClient } from '@supabase/supabase-js';
import { Database, DocumentRow, RelationshipRow } from '@/types/database';
import { GroupedTimelineYear, TimelineEvent, TimelineMetrics } from '@/lib/ai/types/timeline';
import { DatabaseError } from '@/lib/errors/errors';

export class TimelineRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  /**
   * Fetches user documents required for timeline generation.
   */
  async getTimelineDocuments(userId: string): Promise<DocumentRow[]> {
    try {
      const { data, error } = await this.client
        .from('documents')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        throw new DatabaseError(`Failed to fetch timeline documents: ${error.message}`, error);
      }

      return (data as DocumentRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching timeline documents', err);
    }
  }

  /**
   * Fetches user relationships required for timeline graph linking.
   */
  async getTimelineRelationships(userId: string): Promise<RelationshipRow[]> {
    try {
      const { data, error } = await this.client
        .from('relationships')
        .select('*')
        .eq('user_id', userId);

      if (error) {
        throw new DatabaseError(`Failed to fetch timeline relationships: ${error.message}`, error);
      }

      return (data as RelationshipRow[]) || [];
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Unexpected error fetching timeline relationships', err);
    }
  }

  /**
   * Groups timeline events by calendar year in descending order.
   */
  public groupEventsByYear(events: TimelineEvent[]): GroupedTimelineYear[] {
    const yearMap = new Map<number, TimelineEvent[]>();

    events.forEach((evt) => {
      const year = new Date(evt.eventDate).getFullYear() || new Date().getFullYear();
      if (!yearMap.has(year)) yearMap.set(year, []);
      yearMap.get(year)!.push(evt);
    });

    const sortedYears = Array.from(yearMap.keys()).sort((a, b) => b - a);

    return sortedYears.map((y) => ({
      year: y,
      events: yearMap.get(y)!,
    }));
  }

  /**
   * Computes timeline metrics.
   */
  public computeMetrics(events: TimelineEvent[], yearCount: number): TimelineMetrics {
    const connectedEvents = events.filter(
      (e) => e.incomingRelationships.length > 0 || e.outgoingRelationships.length > 0
    ).length;

    const estimatedDates = events.filter((e) => e.estimatedDate).length;
    const careerPathLength = events.filter((e) => e.isCareerPath).length;

    return {
      eventCount: events.length,
      yearCount,
      connectedEvents,
      estimatedDates,
      careerPathLength,
    };
  }
}
