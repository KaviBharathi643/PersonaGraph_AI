import { TimelineRepository } from '@/repositories/timeline.repository';
import { TimelineBuilder } from './timeline/timeline-builder';
import { TimelinePayload, TimelineFilterOptions, TimelineSnapshotMetadata, TimelineEvent } from '@/lib/ai/types/timeline';
import { TIMELINE_VERSION, TIMELINE_SCHEMA_VERSION } from '@/lib/constants/timeline';
import { logger } from '@/lib/logger/logger';

export class TimelineService {
  // Enhancement 5: Internal Timeline Performance Cache
  private readonly cache = new Map<string, { payload: TimelinePayload; docCount: number; relCount: number; cachedAt: number }>();

  constructor(
    private readonly timelineRepo: TimelineRepository,
    private readonly timelineBuilder: TimelineBuilder
  ) {}

  /**
   * Generates or fetches cached TimelinePayload with snapshot versioning and category/career filters.
   */
  async getTimeline(
    userId: string,
    options: TimelineFilterOptions = {}
  ): Promise<TimelinePayload> {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    // 1. Fetch documents & relationships
    const documents = await this.timelineRepo.getTimelineDocuments(userId);
    const relationships = await this.timelineRepo.getTimelineRelationships(userId);

    // Enhancement 5: Cache Key & Cache Invalidation Check
    const categoryKey = options.category || 'ALL';
    const searchKey = (options.searchQuery || '').trim().toLowerCase();
    const careerKey = options.careerPathMode ? 'CP_TRUE' : 'CP_FALSE';
    const cacheKey = `${userId}:${documents.length}:${relationships.length}:${categoryKey}:${searchKey}:${careerKey}`;

    const cachedEntry = this.cache.get(cacheKey);
    if (cachedEntry && cachedEntry.docCount === documents.length && cachedEntry.relCount === relationships.length) {
      logger.info('Timeline payload retrieved from internal performance cache', {
        module: 'TimelineService',
        operation: 'getTimeline',
        requestId,
        userId,
        cacheKey,
      });
      return cachedEntry.payload;
    }

    // 2. Build full TimelineEvents using TimelineBuilder (Composite Score & Provenance included)
    let events = this.timelineBuilder.buildEvents(documents, relationships);

    // 3. Category Filter
    if (options.category && options.category !== 'All' && options.category !== 'ALL') {
      events = events.filter((e) => e.category === options.category);
    }

    // 4. Search Query Filter
    if (searchKey) {
      events = events.filter(
        (e) =>
          e.title.toLowerCase().includes(searchKey) ||
          e.summary.toLowerCase().includes(searchKey) ||
          e.category.toLowerCase().includes(searchKey)
      );
    }

    // 5. Career Path Filter Mode
    if (options.careerPathMode) {
      events = events.filter((e) => e.isCareerPath);
    }

    // 6. Group events by year
    const groupedYears = this.timelineRepo.groupEventsByYear(events);

    // 7. Compute timeline metrics
    const metrics = this.timelineRepo.computeMetrics(events, groupedYears.length);

    // Enhancement 1: Timeline Snapshot Metadata
    const snapshot: TimelineSnapshotMetadata = {
      timelineSnapshotId: `snap_${crypto.randomUUID()}`,
      timelineVersion: TIMELINE_VERSION,
      timelineSchemaVersion: TIMELINE_SCHEMA_VERSION,
      generatedAt: new Date().toISOString(),
    };

    const payload: TimelinePayload = {
      snapshot,
      years: groupedYears,
      metrics,
    };

    // Store in internal performance cache
    this.cache.set(cacheKey, {
      payload,
      docCount: documents.length,
      relCount: relationships.length,
      cachedAt: Date.now(),
    });

    logger.info('Digital Journey Timeline built successfully', {
      module: 'TimelineService',
      operation: 'getTimeline',
      requestId,
      userId,
      eventCount: events.length,
      yearCount: groupedYears.length,
      durationMs: Date.now() - startTime,
    });

    // 8. Reserved Boundary Dispatcher for Module 8 Insight Engine
    this.dispatchToInsightEnginePlaceholder(userId);

    return payload;
  }

  /**
   * Reserved Architectural Extension Point for Module 8 Insight Engine Dispatcher.
   */
  private dispatchToInsightEnginePlaceholder(userId: string): void {
    logger.debug('Reserved Module 8 Insight Engine boundary triggered', {
      module: 'TimelineService',
      operation: 'dispatchToInsightEnginePlaceholder',
      userId,
    });
  }
}
