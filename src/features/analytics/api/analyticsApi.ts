import { apiClient } from '../../../api/client';
import type {
  AnalyticsOverviewDTO,
  DateRangeFilter,
} from '../types/analytics.types';

interface ApiSuccessResponse<T> {
  success: boolean;
  data: T;
}

export async function fetchAnalyticsOverview(
  range: DateRangeFilter,
  signal?: AbortSignal
): Promise<AnalyticsOverviewDTO> {
  const response = await apiClient.get<ApiSuccessResponse<AnalyticsOverviewDTO>>(
    '/analytics/overview',
    {
      params: {
        from: range.from,
        to: range.to,
      },
      signal,
    }
  );

  return response.data.data;
}

export async function downloadAnalyticsCsv(
  range: DateRangeFilter
): Promise<void> {
  const response = await apiClient.get<Blob>('/analytics/export', {
    params: {
      from: range.from,
      to: range.to,
    },
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
  const downloadUrl = window.URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = downloadUrl;
  link.setAttribute(
    'download',
    `chronoflow-analytics-${range.from}_${range.to}.csv`
  );
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(downloadUrl);
}