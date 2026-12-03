import { AlertCircle, RefreshCw } from 'lucide-react';
import { AnalyticsHeader } from '../components/AnalyticsHeader';
import { useAnalyticsData } from '../hooks/useAnalyticsData';

export function AnalyticsPage() {
  const {
    preset,
    dateRange,
    data,
    error,
    isLoading,
    isExporting,
    selectPreset,
    applyCustomRange,
    refetch,
    exportCsv,
  } = useAnalyticsData();

  return (
    <div className="min-h-full bg-[#F8F9FB] px-6 py-6 lg:px-8">
      <div className="mx-auto max-w-[1280px] space-y-5">
        <AnalyticsHeader
          preset={preset}
          dateRange={dateRange}
          daysCount={data?.period.daysCount}
          isExporting={isExporting}
          onSelectPreset={selectPreset}
          onApplyCustomRange={applyCustomRange}
          onExportCsv={exportCsv}
        />

        {error && !data && (
          <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={refetch}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-medium text-rose-700 shadow-xs hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {isLoading && !data ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5"
              />
            ))}
          </div>
        ) : null}

        {data && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 text-xs text-slate-600">
            Loaded analytics for {data.period.from} — {data.period.to} (Revenue: €
            {data.kpis.revenue.value.toLocaleString()}, Bookings: {data.kpis.bookings.value})
          </div>
        )}
      </div>
    </div>
  );
}