import { Clock } from 'lucide-react';
import type { AnalyticsOverviewDTO } from '../types/analytics.types';

interface ResourceUtilizationCardProps {
  resourceUtilization: AnalyticsOverviewDTO['resourceUtilization'];
}

function formatPotentialRevenue(amount: number): string {
  if (amount >= 1000) {
    return `€${(amount / 1000).toFixed(1)}k`;
  }
  return `€${amount.toLocaleString('en-US')}`;
}

export function ResourceUtilizationCard({
  resourceUtilization,
}: ResourceUtilizationCardProps) {
  const { resources, insight } = resourceUtilization;

  return (
    <article className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div>
        <h2 className="text-[13px] font-semibold text-slate-900">
          Utilization by resource
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Booked hours / available hours
        </p>

        {resources.length === 0 ? (
          <div className="mt-6 rounded-xl bg-slate-50 py-8 text-center text-xs text-slate-400">
            No active resources found
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {resources.map((res) => {
              const isLowUtilization = res.utilizationPercent < 60;
              const barColor = isLowUtilization
                ? 'bg-amber-500'
                : 'bg-[#4F46E5]';

              return (
                <div key={res.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {res.name}
                    </span>
                    <span className="tabular-nums text-slate-400">
                      {res.bookedHours} / {res.availableHours} h &middot;{' '}
                      <strong className="font-semibold text-slate-900">
                        {res.utilizationPercent}%
                      </strong>
                    </span>
                  </div>

                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${res.utilizationPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Инсайт-баннер о свободной ёмкости */}
      {resources.length > 0 && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-[#F4F5FF] px-3.5 py-3 text-xs">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
          <div className="leading-relaxed">
            <p className="font-semibold text-slate-800">
              {insight.openCapacityHours.toLocaleString('en-US')} h of open
              capacity
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              &approx; {formatPotentialRevenue(insight.potentialRevenue)}{' '}
              potential revenue at the current &euro;{insight.avgHourlyRate} per
              booked hour.
              {insight.lowestResourceName && (
                <> {insight.lowestResourceName} has the most room to grow.</>
              )}
            </p>
          </div>
        </div>
      )}
    </article>
  );
}