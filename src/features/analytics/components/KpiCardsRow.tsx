import type { AnalyticsOverviewDTO } from '../types/analytics.types';

interface KpiCardsRowProps {
  kpis: AnalyticsOverviewDTO['kpis'];
}

interface CardItemConfig {
  id: string;
  label: string;
  formattedValue: string;
  deltaValue: number;
  deltaSuffix: string;
}

function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function KpiCardsRow({ kpis }: KpiCardsRowProps) {
  const cards: CardItemConfig[] = [
    {
      id: 'revenue',
      label: 'Revenue',
      formattedValue: `€${formatNumber(kpis.revenue.value)}`,
      deltaValue: kpis.revenue.changePercent,
      deltaSuffix: '%',
    },
    {
      id: 'bookings',
      label: 'Bookings',
      formattedValue: formatNumber(kpis.bookings.value),
      deltaValue: kpis.bookings.changePercent,
      deltaSuffix: '%',
    },
    {
      id: 'average-ticket',
      label: 'Average ticket',
      formattedValue: `€${formatNumber(kpis.averageTicket.value)}`,
      deltaValue: kpis.averageTicket.changePercent,
      deltaSuffix: '%',
    },
    {
      id: 'utilization',
      label: 'Utilization',
      formattedValue: `${kpis.utilization.value}%`,
      deltaValue: kpis.utilization.changePp,
      deltaSuffix: ' pp',
    },
  ];

  return (
    <section
      aria-label="Key performance indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const isPositive = card.deltaValue > 0;
        const isNegative = card.deltaValue < 0;

        const badgeStyles = isPositive
          ? 'bg-emerald-50 text-emerald-700'
          : isNegative
            ? 'bg-rose-50 text-rose-700'
            : 'bg-slate-100 text-slate-600';

        const arrow = isPositive ? '↑' : isNegative ? '↓' : '→';
        const sign = isPositive ? '+' : '';
        const formattedDelta = `${arrow} ${sign}${card.deltaValue}${card.deltaSuffix}`;

        return (
          <article
            key={card.id}
            className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <p className="text-[13px] font-normal text-slate-500">
              {card.label}
            </p>
            <p className="mt-1.5 text-[28px] leading-tight font-semibold tracking-tight text-slate-900 tabular-nums">
              {card.formattedValue}
            </p>
            <div className="mt-2.5">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${badgeStyles}`}
              >
                {formattedDelta}
              </span>
            </div>
          </article>
        );
      })}
    </section>
  );
}