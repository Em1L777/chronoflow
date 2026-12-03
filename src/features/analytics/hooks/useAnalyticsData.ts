import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {
  downloadAnalyticsCsv,
  fetchAnalyticsOverview,
} from '../api/analyticsApi';
import type {
  AnalyticsOverviewDTO,
  DateRangeFilter,
  PeriodPreset,
} from '../types/analytics.types';
import { getPresetDateRange } from '../utils/dateRange';

interface FetchState {
  data: AnalyticsOverviewDTO | null;
  error: string | null;
  resolvedKey: string;
}

export function useAnalyticsData() {
  const [preset, setPreset] = useState<PeriodPreset>('30d');
  const [dateRange, setDateRange] = useState<DateRangeFilter>(() =>
    getPresetDateRange('30d')
  );
  const [reloadTick, setReloadTick] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const currentKey = `${dateRange.from}_${dateRange.to}_${reloadTick}`;

  const [fetchState, setFetchState] = useState<FetchState>({
    data: null,
    error: null,
    resolvedKey: '',
  });

  useEffect(() => {
    const controller = new AbortController();

    fetchAnalyticsOverview(dateRange, controller.signal)
      .then((overview) => {
        setFetchState({
          data: overview,
          error: null,
          resolvedKey: currentKey,
        });
      })
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Failed to load analytics data';
        setFetchState((prev) => ({
          data: prev.data,
          error: message,
          resolvedKey: currentKey,
        }));
      });

    return () => {
      controller.abort();
    };
  }, [dateRange, currentKey]);

  const selectPreset = useCallback(
    (nextPreset: Exclude<PeriodPreset, 'custom'>) => {
      setPreset(nextPreset);
      setDateRange(getPresetDateRange(nextPreset));
    },
    []
  );

  const applyCustomRange = useCallback((nextRange: DateRangeFilter) => {
    setPreset('custom');
    setDateRange(nextRange);
  }, []);

  const refetch = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  const exportCsv = useCallback(async () => {
    setIsExporting(true);
    try {
      await downloadAnalyticsCsv(dateRange);
    } finally {
      setIsExporting(false);
    }
  }, [dateRange]);

  const isLoading = fetchState.resolvedKey !== currentKey;

  return {
    preset,
    dateRange,
    data: fetchState.data,
    error: fetchState.error,
    isLoading,
    isExporting,
    selectPreset,
    applyCustomRange,
    refetch,
    exportCsv,
  };
}