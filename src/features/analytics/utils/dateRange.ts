import type { DateRangeFilter, PeriodPreset } from '../types/analytics.types';

// Опорная дата проекта (соответствует наполненным данным в БД и макету)
const ANCHOR_END_DATE = '2026-10-31';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function parseDateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDaysUTC(dateStr: string, deltaDays: number): string {
  const date = parseDateUTC(dateStr);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return formatDateUTC(date);
}

export function getPresetDateRange(
  preset: Exclude<PeriodPreset, 'custom'>
): DateRangeFilter {
  const daysMap: Record<Exclude<PeriodPreset, 'custom'>, number> = {
    '7d': 7,
    '30d': 30,
    quarter: 90,
  };

  const days = daysMap[preset];
  return {
    from: shiftDaysUTC(ANCHOR_END_DATE, -(days - 1)),
    to: ANCHOR_END_DATE,
  };
}

export function formatPeriodSubtitle(
  from: string,
  to: string,
  daysCount: number
): string {
  const start = parseDateUTC(from);
  const end = parseDateUTC(to);

  const startDay = start.getUTCDate();
  const startMonth = SHORT_MONTHS[start.getUTCMonth()];
  const startYear = start.getUTCFullYear();

  const endDay = end.getUTCDate();
  const endMonth = SHORT_MONTHS[end.getUTCMonth()];
  const endYear = end.getUTCFullYear();

  const rangeText =
    startYear === endYear
      ? `${startDay} ${startMonth} - ${endDay} ${endMonth} ${endYear}`
      : `${startDay} ${startMonth} ${startYear} - ${endDay} ${endMonth} ${endYear}`;

  const unit = daysCount === 1 ? 'day' : 'days';
  return `${rangeText} compared with the previous ${daysCount} ${unit}`;
}