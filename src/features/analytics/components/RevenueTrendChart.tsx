import { useMemo, useState } from 'react';
import type {
  AnalyticsOverviewDTO,
  TrendMetricMode,
} from '../types/analytics.types';

interface RevenueTrendChartProps {
  dailyTrend: AnalyticsOverviewDTO['dailyTrend'];
  period: AnalyticsOverviewDTO['period'];
}

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatCompactRange(from: string, to: string): string {
  const [, sm, sd] = from.split('-').map(Number);
  const [, em, ed] = to.split('-').map(Number);
  return `${sd} ${SHORT_MONTHS[sm - 1]} – ${ed} ${SHORT_MONTHS[em - 1]}`;
}

export function RevenueTrendChart({
  dailyTrend,
  period,
}: RevenueTrendChartProps) {
  const [mode, setMode] = useState<TrendMetricMode>('revenue');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const isRevenue = mode === 'revenue';

  const totalCurrent = isRevenue
    ? dailyTrend.totalRevenue
    : dailyTrend.totalBookings;
  const totalPrevious = isRevenue
    ? dailyTrend.previousTotalRevenue
    : dailyTrend.previousTotalBookings;
  const peakInfo = isRevenue
    ? dailyTrend.peakRevenueDay
    : dailyTrend.peakBookingsDay;

  const formatMetric = (val: number) =>
    isRevenue ? `€${val.toLocaleString('en-US')}` : val.toLocaleString('en-US');

  // Параметры координатной сетки SVG
  const width = 640;
  const height = 210;
  const padLeft = 16;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 14;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const chartGeometry = useMemo(() => {
    const series = dailyTrend.series;
    if (series.length === 0) {
      return {
        currentPath: '',
        previousPath: '',
        points: [],
        peakIndex: -1,
      };
    }

    const values = series.flatMap((pt) =>
      isRevenue
        ? [pt.revenue, pt.previousRevenue]
        : [pt.bookings, pt.previousBookings]
    );
    const maxVal = Math.max(...values, 1);
    const yCeiling = maxVal * 1.12; // Небольшой отступ сверху

    const stepX =
      series.length > 1 ? plotWidth / (series.length - 1) : plotWidth / 2;

    let peakIdx = -1;
    let peakVal = -1;

    const computedPoints = series.map((pt, idx) => {
      const currVal = isRevenue ? pt.revenue : pt.bookings;
      const prevVal = isRevenue ? pt.previousRevenue : pt.previousBookings;

      if (currVal > peakVal) {
        peakVal = currVal;
        peakIdx = idx;
      }

      const x =
        series.length > 1 ? padLeft + idx * stepX : padLeft + plotWidth / 2;
      const yCurr = padTop + plotHeight - (currVal / yCeiling) * plotHeight;
      const yPrev = padTop + plotHeight - (prevVal / yCeiling) * plotHeight;

      return {
        x,
        yCurr,
        yPrev,
        currVal,
        prevVal,
        label: pt.label,
        date: pt.date,
      };
    });

    const toSvgPath = (coords: Array<{ x: number; y: number }>) =>
      coords
        .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
        .join(' ');

    return {
      currentPath: toSvgPath(
        computedPoints.map((p) => ({ x: p.x, y: p.yCurr }))
      ),
      previousPath: toSvgPath(
        computedPoints.map((p) => ({ x: p.x, y: p.yPrev }))
      ),
      points: computedPoints,
      peakIndex: peakVal > 0 ? peakIdx : -1,
    };
  }, [dailyTrend.series, isRevenue, plotHeight, plotWidth]);

  const currentRangeLabel = formatCompactRange(period.from, period.to);
  const previousRangeLabel = formatCompactRange(
    period.previousFrom,
    period.previousTo
  );

  const activePoint =
    hoveredIndex !== null ? chartGeometry.points[hoveredIndex] ?? null : null;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {/* Верхняя часть карточки */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[13px] font-semibold text-slate-900">
            {isRevenue ? 'Revenue per day' : 'Bookings per day'}
          </h2>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[22px] font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatMetric(totalCurrent)}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">
              vs {formatMetric(totalPrevious)}
            </span>
          </div>
        </div>

        {/* Переключатель Revenue / Bookings */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('revenue')}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              isRevenue
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Revenue
          </button>
          <button
            type="button"
            onClick={() => setMode('bookings')}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              !isRevenue
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Bookings
          </button>
        </div>
      </div>

      {/* Область графика */}
      <div className="relative mt-4">
        {chartGeometry.points.length === 0 ? (
          <div className="flex h-[210px] items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
            No data for selected period
          </div>
        ) : (
          <div className="relative">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-[210px] w-full overflow-visible"
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Мягкая подложка рабочей области и горизонтальные линии сетки */}
              <rect
                x={padLeft}
                y={padTop}
                width={plotWidth}
                height={plotHeight}
                rx={6}
                fill="#F8FAFC"
              />
              {[0, 0.33, 0.66, 1].map((ratio, idx) => {
                const y = padTop + plotHeight * ratio;
                return (
                  <line
                    key={idx}
                    x1={padLeft}
                    y1={y}
                    x2={padLeft + plotWidth}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Пунктирная линия предыдущего периода */}
              <path
                d={chartGeometry.previousPath}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.75"
                strokeDasharray="4 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Сплошная линия текущего периода */}
              <path
                d={chartGeometry.currentPath}
                fill="none"
                stroke="#4F46E5"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Маркер пикового дня */}
              {chartGeometry.peakIndex >= 0 &&
                chartGeometry.points[chartGeometry.peakIndex] && (
                  <circle
                    cx={chartGeometry.points[chartGeometry.peakIndex].x}
                    cy={chartGeometry.points[chartGeometry.peakIndex].yCurr}
                    r="4"
                    fill="#FFFFFF"
                    stroke="#4F46E5"
                    strokeWidth="2"
                  />
                )}

              {/* Вертикальная направляющая при наведении */}
              {activePoint && (
                <>
                  <line
                    x1={activePoint.x}
                    y1={padTop}
                    x2={activePoint.x}
                    y2={padTop + plotHeight}
                    stroke="#94A3B8"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.yCurr}
                    r="4.5"
                    fill="#4F46E5"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </>
              )}

              {/* Невидимые вертикальные зоны для плавного наведения мышью */}
              {chartGeometry.points.map((pt, idx) => {
                const sliceWidth =
                  chartGeometry.points.length > 1
                    ? plotWidth / (chartGeometry.points.length - 1)
                    : plotWidth;
                return (
                  <rect
                    key={pt.date}
                    x={Math.max(padLeft, pt.x - sliceWidth / 2)}
                    y={padTop}
                    width={sliceWidth}
                    height={plotHeight}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredIndex(idx)}
                  />
                );
              })}
            </svg>

            {/* Тултип при наведении */}
            {activePoint && (
              <div
                className="pointer-events-none absolute top-2 z-20 -translate-x-1/2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-[11px] shadow-md backdrop-blur-xs"
                style={{
                  left: `${Math.min(88, Math.max(12, (activePoint.x / width) * 100))}%`,
                }}
              >
                <div className="font-semibold text-slate-800">
                  {activePoint.label}
                </div>
                <div className="mt-1 flex items-center gap-2 text-slate-700 tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                  <span>Current: {formatMetric(activePoint.currVal)}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400 tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  <span>Previous: {formatMetric(activePoint.prevVal)}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Подвал карточки: легенда и пик */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-3 bg-indigo-600" />
            <span>{currentRangeLabel}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="inline-block w-3 border-t border-dashed border-slate-400" />
            <span>{previousRangeLabel}</span>
          </div>
        </div>

        {peakInfo && (
          <div className="text-slate-400 tabular-nums">
            Peak &middot; {peakInfo.label} &middot;{' '}
            {isRevenue ? `€${peakInfo.value}` : `${peakInfo.value} bookings`}
          </div>
        )}
      </div>
    </article>
  );
}