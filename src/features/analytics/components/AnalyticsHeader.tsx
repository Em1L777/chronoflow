import { useEffect, useRef, useState } from 'react';
import { Calendar, Loader2 } from 'lucide-react';
import type { DateRangeFilter, PeriodPreset } from '../types/analytics.types';
import { formatPeriodSubtitle } from '../utils/dateRange';

interface AnalyticsHeaderProps {
  preset: PeriodPreset;
  dateRange: DateRangeFilter;
  daysCount?: number;
  isExporting: boolean;
  onSelectPreset: (preset: Exclude<PeriodPreset, 'custom'>) => void;
  onApplyCustomRange: (range: DateRangeFilter) => void;
  onExportCsv: () => void;
}

const PRESET_OPTIONS: Array<{
  id: Exclude<PeriodPreset, 'custom'>;
  label: string;
}> = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'quarter', label: 'Quarter' },
];

export function AnalyticsHeader({
  preset,
  dateRange,
  daysCount = 30,
  isExporting,
  onSelectPreset,
  onApplyCustomRange,
  onExportCsv,
}: AnalyticsHeaderProps) {
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(dateRange.from);
  const [draftTo, setDraftTo] = useState(dateRange.to);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setIsCustomOpen(false);
      }
    }
    if (isCustomOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isCustomOpen]);

  const handleOpenCustom = () => {
    setDraftFrom(dateRange.from);
    setDraftTo(dateRange.to);
    setIsCustomOpen((prev) => !prev);
  };

  const handleApplyDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftFrom || !draftTo || draftFrom > draftTo) return;
    onApplyCustomRange({ from: draftFrom, to: draftTo });
    setIsCustomOpen(false);
  };

  const subtitle = formatPeriodSubtitle(
    dateRange.from,
    dateRange.to,
    daysCount
  );

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
          Analytics &amp; Reports
        </h1>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Переключатель периодов */}
        <div className="relative" ref={popoverRef}>
          <div className="inline-flex items-center rounded-xl bg-slate-200/75 p-1">
            {PRESET_OPTIONS.map((item) => {
              const isActive = preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setIsCustomOpen(false);
                    onSelectPreset(item.id);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleOpenCustom}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                preset === 'custom'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom
            </button>
          </div>

          {isCustomOpen && (
            <form
              onSubmit={handleApplyDraft}
              className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg"
            >
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                <span>Custom date range</span>
              </div>

              <div className="space-y-2.5">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-slate-500">
                    From
                  </span>
                  <input
                    type="date"
                    value={draftFrom}
                    max={draftTo}
                    onChange={(e) => setDraftFrom(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-slate-500">
                    To
                  </span>
                  <input
                    type="date"
                    value={draftTo}
                    min={draftFrom}
                    onChange={(e) => setDraftTo(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </label>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomOpen(false)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!draftFrom || !draftTo || draftFrom > draftTo}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Кнопка экспорта CSV */}
        <button
          type="button"
          onClick={onExportCsv}
          disabled={isExporting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isExporting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
        </button>
      </div>
    </header>
  );
}