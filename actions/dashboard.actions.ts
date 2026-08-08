'use server';

import { getServerContainer } from '@/services/container';
import { DashboardPayload } from '@/services/dashboard.service';
import { PlatformHealthReport } from '@/services/platform-health.service';
import { ProductionValidationReport } from '@/services/production-validator';

export interface DashboardActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function getDashboardDataAction(): Promise<DashboardActionResult<DashboardPayload>> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    const { user } = await authService.getSession();

    if (!user) {
      return { success: false, error: 'Authentication required.' };
    }

    const dashboardService = container.getDashboardService();
    const data = await dashboardService.getDashboardData(user.id);

    return { success: true, data };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to fetch dashboard data';
    return { success: false, error: errorMessage };
  }
}

export async function getPlatformHealthAction(): Promise<DashboardActionResult<PlatformHealthReport>> {
  try {
    const container = getServerContainer();
    const healthService = container.getPlatformHealthService();
    const report = await healthService.checkHealth();

    return { success: true, data: report };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to check platform health';
    return { success: false, error: errorMessage };
  }
}

export async function getProductionReportAction(): Promise<DashboardActionResult<ProductionValidationReport>> {
  try {
    const container = getServerContainer();
    const validator = container.getProductionValidator();
    const report = await validator.validateProductionReadiness();

    return { success: true, data: report };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Failed to generate production report';
    return { success: false, error: errorMessage };
  }
}
