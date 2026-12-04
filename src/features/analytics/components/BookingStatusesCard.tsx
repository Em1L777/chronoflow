import type {
  AnalyticsAppointmentStatus,
  AnalyticsOverviewDTO,
} from '../types/analytics.types';

interface BookingStatusesCardProps {
  statusBreakdown: AnalyticsOverviewDTO['statusBreakdown'];
}

const STATUS_DOT_COLORS: Record<AnalyticsAppointmentStatus, string> = {
  COMPLETED: 'bg-slate-400',
  CONFIRMED: 'bg-emerald-500',
  PENDING: 'bg-amber-500',
  IN_PROGRESS: 'bg-sky-500',
  CANCELLED: 'bg-rose-500',
};

export function BookingStatusesCard({
  statusBreakdown,
}: BookingStatusesCardProps) {
  const { total, items } = statusBreakdown;
  const bookingWord = total === 1 ? 'booking' : 'bookings';

  return (
    <article className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div>
        <h2 className="text-[13px] font-semibold text-slate-900">
          Booking statuses
        </h2>
        <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
          {total.toLocaleString('en-US')} {bookingWord} in the period
        </p>

        {/* Многосегментный прогресс-бар */}
        <div
          className="mt-4 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100"
          role="img"
          aria-label="Booking statuses distribution"
        >
          {total > 0 &&
            items.map((item) => {
              if (item.count === 0) return null;
              return (
                <div
                  key={item.status}
                  style={{ width: `${item.percentage}%` }}
                  className={`h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full ${STATUS_DOT_COLORS[item.status]}`}
                  title={`${item.label}: ${item.count} (${item.percentage}%)`}
                />
              );
            })}
        </div>
      </div>

      {/* Таблица статусов */}
      <ul className="mt-5 divide-y divide-slate-100">
        {items.map((item) => (
          <li
            key={item.status}
            className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2 w-2 shrink-0 rounded-[2px] ${STATUS_DOT_COLORS[item.status]}`}
              />
              <span className="text-xs font-medium text-slate-700">
                {item.label}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="font-semibold text-slate-800">
                {item.count.toLocaleString('en-US')}
              </span>
              <span className="w-11 text-right text-slate-400">
                {item.percentage.toFixed(1)}%
              </span>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}