import { DocumentRepository } from '@/repositories/document.repository';
import { EntityRepository } from '@/repositories/entity.repository';
import { PlatformHealthService, PlatformHealthReport } from './platform-health.service';
import { PlatformAnalyticsService, UnifiedAnalyticsPayload } from './platform-analytics';
import { PerformanceMonitor, PerformanceMetricsPayload } from './performance-monitor';
import { ProductionValidator, ProductionValidationReport } from './production-validator';
import { DocumentRow } from '@/types/database';

export interface CareerHighlight {
  id: string;
  title: string;
  category: string;
  summary: string;
  date: string | null;
  confidence: number | null;
}

export interface DashboardPayload {
  analytics: UnifiedAnalyticsPayload;
  health: PlatformHealthReport;
  performance: PerformanceMetricsPayload;
  validation: ProductionValidationReport;
  highlights: CareerHighlight[];
  recentDocuments: DocumentRow[];
}

export class DashboardService {
  constructor(
    private readonly documentRepo: DocumentRepository,
    private readonly entityRepo: EntityRepository,
    private readonly healthService: PlatformHealthService,
    private readonly analyticsService: PlatformAnalyticsService,
    private readonly performanceMonitor: PerformanceMonitor,
    private readonly productionValidator: ProductionValidator
  ) {}

  async getDashboardData(userId: string): Promise<DashboardPayload> {
    const [analytics, health, validation, docsResult] = await Promise.all([
      this.analyticsService.getAnalytics(userId),
      this.healthService.checkHealth(),
      this.productionValidator.validateProductionReadiness(),
      this.documentRepo.listWithFilters({ userId, pageSize: 6 }),
    ]);

    const performance = this.performanceMonitor.getMetrics();
    const recentDocuments = docsResult.documents;

    // Derived career highlights (top rated documents)
    const highlights: CareerHighlight[] = recentDocuments.slice(0, 3).map((d) => ({
      id: d.id,
      title: d.original_filename || 'Untitled Milestone',
      category: d.category || 'Projects',
      summary: (d.extracted_text || '').slice(0, 120) + '...',
      date: d.event_date || d.created_at,
      confidence: d.category_confidence,
    }));

    return {
      analytics,
      health,
      performance,
      validation,
      highlights,
      recentDocuments,
    };
  }
}
