'use server';

import { getServerContainer } from '@/services/container';
import { TimelinePayload, TimelineFilterOptions } from '@/lib/ai/types/timeline';
import { ExportFormat, ExportResult } from '@/services/export.service';

export interface TimelineActionResult<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

/**
 * Server Action for fetching digital journey timeline payload (events, grouped years, metrics).
 */
export async function getTimelineDataAction(
  filters: TimelineFilterOptions = {}
): Promise<TimelineActionResult<TimelinePayload>> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const timelineService = container.getTimelineService();
    const payload = await timelineService.getTimeline(user.id, filters);

    return {
      success: true,
      data: payload,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to fetch timeline data';
    return { success: false, error: errorMessage };
  }
}

/**
 * Server Action for exporting timeline payload in JSON, PDF, or PNG format.
 */
export async function exportTimelineAction(
  format: ExportFormat = 'json',
  filters: TimelineFilterOptions = {}
): Promise<TimelineActionResult<ExportResult>> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const timelineService = container.getTimelineService();
    const payload = await timelineService.getTimeline(user.id, filters);

    const exportService = container.getExportService();
    const exportResult = await exportService.exportTimeline(payload, format);

    return {
      success: true,
      data: exportResult,
      message: `Exported timeline in ${format.toUpperCase()} format.`,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Timeline export failed';
    return { success: false, error: errorMessage };
  }
}
