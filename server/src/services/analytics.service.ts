import { Appointment, AppointmentStatus, Resource } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  AnalyticsOverviewDTO,
  DailyTrendPoint,
  HeatmapCell,
  PeakDayInfo,
  ResourceUtilizationItem,
  StatusBreakdownItem,
} from '../types/analytics.types';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HEATMAP_HOURS = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
];

const STATUS_ORDER: Array<{ status: AppointmentStatus; label: string }> = [
  { status: AppointmentStatus.COMPLETED, label: 'Completed' },
  { status: AppointmentStatus.CONFIRMED, label: 'Confirmed' },
  { status: AppointmentStatus.PENDING, label: 'Pending' },
  { status: AppointmentStatus.IN_PROGRESS, label: 'In Progress' },
  { status: AppointmentStatus.CANCELLED, label: 'Cancelled' },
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

function formatShortLabel(date: Date, includeWeekday = false): string {
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const day = date.getUTCDate();
  const month = months[date.getUTCMonth()];
  if (includeWeekday) {
    return `${weekdays[date.getUTCDay()]} ${day} ${month}`;
  }
  return `${day} ${month}`;
}

function addDaysUTC(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function getDurationHours(app: Appointment): number {
  const diff = timeToMinutes(app.endTime) - timeToMinutes(app.startTime);
  return Math.max(0, diff / 60);
}

function calcPercentChange(current: number, previous: number): number {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function enumerateDates(fromDate: Date, toDate: Date): string[] {
  const dates: string[] = [];
  for (let d = new Date(fromDate); d <= toDate; d = addDaysUTC(d, 1)) {
    dates.push(formatDateUTC(d));
  }
  return dates;
}

function getMondayDayIndex(date: Date): number {
  // JS getUTCDay(): 0 = Sun, 1 = Mon ... 6 = Sat -> преобразуем в 0 = Mon ... 6 = Sun
  const jsDay = date.getUTCDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

function summarizeAppointments(appointments: Appointment[]) {
  let revenue = 0;
  let completedCount = 0;
  let activeHours = 0;

  for (const app of appointments) {
    if (app.status === AppointmentStatus.COMPLETED) {
      revenue += app.price;
      completedCount += 1;
    }
    if (app.status !== AppointmentStatus.CANCELLED) {
      activeHours += getDurationHours(app);
    }
  }

  const totalBookings = appointments.length;
  const averageTicket = completedCount > 0 ? Math.round(revenue / completedCount) : 0;

  return {
    revenue: Math.round(revenue),
    completedCount,
    totalBookings,
    averageTicket,
    activeHours,
  };
}

function buildDailyTrend(
  currentDates: string[],
  previousDates: string[],
  currentApps: Appointment[],
  previousApps: Appointment[]
) {
  const currByDate = new Map<string, { revenue: number; bookings: number }>();
  const prevByDate = new Map<string, { revenue: number; bookings: number }>();

  for (const app of currentApps) {
    const entry = currByDate.get(app.date) ?? { revenue: 0, bookings: 0 };
    entry.bookings += 1;
    if (app.status === AppointmentStatus.COMPLETED) {
      entry.revenue += app.price;
    }
    currByDate.set(app.date, entry);
  }

  for (const app of previousApps) {
    const entry = prevByDate.get(app.date) ?? { revenue: 0, bookings: 0 };
    entry.bookings += 1;
    if (app.status === AppointmentStatus.COMPLETED) {
      entry.revenue += app.price;
    }
    prevByDate.set(app.date, entry);
  }

  let peakRevenueDay: PeakDayInfo | null = null;
  let peakBookingsDay: PeakDayInfo | null = null;
  let totalRevenue = 0;
  let previousTotalRevenue = 0;
  let totalBookings = 0;
  let previousTotalBookings = 0;

  const series: DailyTrendPoint[] = currentDates.map((dateStr, idx) => {
    const curr = currByDate.get(dateStr) ?? { revenue: 0, bookings: 0 };
    const prevDateStr = previousDates[idx];
    const prev = prevDateStr
      ? (prevByDate.get(prevDateStr) ?? { revenue: 0, bookings: 0 })
      : { revenue: 0, bookings: 0 };

    const roundedCurrRev = Math.round(curr.revenue);
    const roundedPrevRev = Math.round(prev.revenue);

    totalRevenue += roundedCurrRev;
    previousTotalRevenue += roundedPrevRev;
    totalBookings += curr.bookings;
    previousTotalBookings += prev.bookings;

    const dateObj = parseDateUTC(dateStr);
    const label = formatShortLabel(dateObj);
    const fullLabel = formatShortLabel(dateObj, true);

    if (!peakRevenueDay || roundedCurrRev > peakRevenueDay.value) {
      peakRevenueDay = { date: dateStr, label: fullLabel, value: roundedCurrRev };
    }
    if (!peakBookingsDay || curr.bookings > peakBookingsDay.value) {
      peakBookingsDay = { date: dateStr, label: fullLabel, value: curr.bookings };
    }

    return {
      date: dateStr,
      label,
      revenue: roundedCurrRev,
      previousRevenue: roundedPrevRev,
      bookings: curr.bookings,
      previousBookings: prev.bookings,
    };
  });

  return {
    totalRevenue,
    previousTotalRevenue,
    totalBookings,
    previousTotalBookings,
    peakRevenueDay: totalRevenue > 0 ? peakRevenueDay : null,
    peakBookingsDay: totalBookings > 0 ? peakBookingsDay : null,
    series,
  };
}

function buildStatusBreakdown(appointments: Appointment[]): {
  total: number;
  items: StatusBreakdownItem[];
} {
  const total = appointments.length;
  const counts = new Map<AppointmentStatus, number>();

  for (const app of appointments) {
    counts.set(app.status, (counts.get(app.status) ?? 0) + 1);
  }

  const items: StatusBreakdownItem[] = STATUS_ORDER.map(({ status, label }) => {
    const count = counts.get(status) ?? 0;
    const percentage = total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0;
    return { status, label, count, percentage };
  });

  return { total, items };
}

function buildResourceUtilization(
  resources: Resource[],
  appointments: Appointment[],
  daysCount: number,
  totalRevenue: number
) {
  const bookedByResource = new Map<string, number>();

  for (const app of appointments) {
    if (app.status === AppointmentStatus.CANCELLED) continue;
    const prev = bookedByResource.get(app.resourceId) ?? 0;
    bookedByResource.set(app.resourceId, prev + getDurationHours(app));
  }

  let totalBookedHours = 0;
  let totalAvailableHours = 0;

  const items: ResourceUtilizationItem[] = resources
    .map((res) => {
      const bookedHours = Number((bookedByResource.get(res.id) ?? 0).toFixed(1));
      const availableHours = Math.max(
        1,
        Math.round((res.weeklyCapacityHours / 7) * daysCount)
      );
      const utilizationPercent = Math.min(
        100,
        Math.round((bookedHours / availableHours) * 100)
      );

      totalBookedHours += bookedHours;
      totalAvailableHours += availableHours;

      return {
        id: res.id,
        name: res.name,
        role: res.role,
        type: res.type,
        bookedHours: Math.round(bookedHours),
        availableHours,
        utilizationPercent,
      };
    })
    .sort((a, b) => b.utilizationPercent - a.utilizationPercent);

  const openCapacityHours = Math.max(
    0,
    Math.round(totalAvailableHours - totalBookedHours)
  );
  const avgHourlyRate =
    totalBookedHours > 0 ? Math.round(totalRevenue / totalBookedHours) : 0;
  const potentialRevenue = Math.round(openCapacityHours * avgHourlyRate);
  const lowestResource = items.length > 0 ? items[items.length - 1] : null;

  return {
    totalBookedHours,
    totalAvailableHours,
    data: {
      resources: items,
      insight: {
        openCapacityHours,
        potentialRevenue,
        avgHourlyRate,
        lowestResourceName: lowestResource ? lowestResource.name : null,
      },
    },
  };
}

function buildDemandHeatmap(
  currentDates: string[],
  appointments: Appointment[],
  activeResourcesCount: number
) {
  // Считаем сколько раз каждый день недели (0..6) встречается в периоде
  const weekdayOccurrences = new Array<number>(7).fill(0);
  for (const dateStr of currentDates) {
    const dayIdx = getMondayDayIndex(parseDateUTC(dateStr));
    weekdayOccurrences[dayIdx] += 1;
  }

  // Матрица занятых часов [dayIdx][hourIdx]
  const bookedMatrix: number[][] = Array.from({ length: 7 }, () =>
    new Array<number>(HEATMAP_HOURS.length).fill(0)
  );

  for (const app of appointments) {
    if (app.status === AppointmentStatus.CANCELLED) continue;
    const dayIdx = getMondayDayIndex(parseDateUTC(app.date));
    const appStart = timeToMinutes(app.startTime);
    const appEnd = timeToMinutes(app.endTime);

    HEATMAP_HOURS.forEach((hourStr, hourIdx) => {
      const slotStart = timeToMinutes(hourStr);
      const slotEnd = slotStart + 60;
      const overlapStart = Math.max(appStart, slotStart);
      const overlapEnd = Math.min(appEnd, slotEnd);
      if (overlapEnd > overlapStart) {
        bookedMatrix[dayIdx][hourIdx] += (overlapEnd - overlapStart) / 60;
      }
    });
  }

  const cells: HeatmapCell[] = [];
  for (let hourIdx = 0; hourIdx < HEATMAP_HOURS.length; hourIdx += 1) {
    const hour = HEATMAP_HOURS[hourIdx];
    for (let dayIdx = 0; dayIdx < 7; dayIdx += 1) {
      const capacityHours = weekdayOccurrences[dayIdx] * Math.max(1, activeResourcesCount);
      const bookedHours = Number(bookedMatrix[dayIdx][hourIdx].toFixed(2));
      const occupancyPercent =
        capacityHours > 0
          ? Math.min(100, Math.round((bookedHours / capacityHours) * 100))
          : 0;

      cells.push({
        dayIndex: dayIdx,
        dayLabel: DAY_LABELS[dayIdx],
        hour,
        bookedHours,
        capacityHours,
        occupancyPercent,
      });
    }
  }

  // Находим самое загруженное 2-часовое окно и пиковые дни
  let bestScore = -1;
  let busiestWindow: string | null = null;

  for (let dayIdx = 0; dayIdx < 7; dayIdx += 1) {
    for (let hourIdx = 0; hourIdx < HEATMAP_HOURS.length - 1; hourIdx += 1) {
      const c1 = cells.find((c) => c.dayIndex === dayIdx && c.hour === HEATMAP_HOURS[hourIdx]);
      const c2 = cells.find((c) => c.dayIndex === dayIdx && c.hour === HEATMAP_HOURS[hourIdx + 1]);
      const avg = ((c1?.occupancyPercent ?? 0) + (c2?.occupancyPercent ?? 0)) / 2;

      if (avg > bestScore && avg > 0) {
        bestScore = avg;
        const nextDayIdx = (dayIdx + 1) % 7;
        const nextDayCell1 = cells.find(
          (c) => c.dayIndex === nextDayIdx && c.hour === HEATMAP_HOURS[hourIdx]
        );
        const startHour = HEATMAP_HOURS[hourIdx];
        const endHourNum = Number(HEATMAP_HOURS[hourIdx + 1].split(':')[0]) + 1;
        const endHour = `${String(endHourNum).padStart(2, '0')}:00`;

        if (nextDayCell1 && nextDayCell1.occupancyPercent >= avg * 0.85) {
          busiestWindow = `${DAY_LABELS[dayIdx]}–${DAY_LABELS[nextDayIdx]}, ${startHour}–${endHour}`;
        } else {
          busiestWindow = `${DAY_LABELS[dayIdx]}, ${startHour}–${endHour}`;
        }
      }
    }
  }

  return {
    days: DAY_LABELS,
    hours: HEATMAP_HOURS,
    cells,
    busiestWindow,
  };
}

export async function getAnalyticsOverview(
  from: string,
  to: string
): Promise<AnalyticsOverviewDTO> {
  const fromDate = parseDateUTC(from);
  const toDate = parseDateUTC(to);
  const currentDates = enumerateDates(fromDate, toDate);
  const daysCount = currentDates.length;

  const previousToDate = addDaysUTC(fromDate, -1);
  const previousFromDate = addDaysUTC(previousToDate, -(daysCount - 1));
  const previousFrom = formatDateUTC(previousFromDate);
  const previousTo = formatDateUTC(previousToDate);
  const previousDates = enumerateDates(previousFromDate, previousToDate);

  const [resources, currentAppointments, previousAppointments] = await Promise.all([
    prisma.resource.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.appointment.findMany({
      where: { date: { gte: from, lte: to } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    }),
    prisma.appointment.findMany({
      where: { date: { gte: previousFrom, lte: previousTo } },
    }),
  ]);

  const currSummary = summarizeAppointments(currentAppointments);
  const prevSummary = summarizeAppointments(previousAppointments);

  const utilizationCalc = buildResourceUtilization(
    resources,
    currentAppointments,
    daysCount,
    currSummary.revenue
  );

  const currentUtilizationPct =
    utilizationCalc.totalAvailableHours > 0
      ? Math.round(
          (utilizationCalc.totalBookedHours / utilizationCalc.totalAvailableHours) * 100
        )
      : 0;

  const prevUtilizationPct =
    utilizationCalc.totalAvailableHours > 0
      ? Number(
          ((prevSummary.activeHours / utilizationCalc.totalAvailableHours) * 100).toFixed(1)
        )
      : 0;

  const dailyTrend = buildDailyTrend(
    currentDates,
    previousDates,
    currentAppointments,
    previousAppointments
  );

  const statusBreakdown = buildStatusBreakdown(currentAppointments);
  const demandHeatmap = buildDemandHeatmap(
    currentDates,
    currentAppointments,
    resources.length
  );

  return {
    period: {
      from,
      to,
      previousFrom,
      previousTo,
      daysCount,
    },
    kpis: {
      revenue: {
        value: currSummary.revenue,
        previousValue: prevSummary.revenue,
        changePercent: calcPercentChange(currSummary.revenue, prevSummary.revenue),
      },
      bookings: {
        value: currSummary.totalBookings,
        previousValue: prevSummary.totalBookings,
        changePercent: calcPercentChange(
          currSummary.totalBookings,
          prevSummary.totalBookings
        ),
      },
      averageTicket: {
        value: currSummary.averageTicket,
        previousValue: prevSummary.averageTicket,
        changePercent: calcPercentChange(
          currSummary.averageTicket,
          prevSummary.averageTicket
        ),
      },
      utilization: {
        value: currentUtilizationPct,
        previousValue: Math.round(prevUtilizationPct),
        changePp: Number((currentUtilizationPct - prevUtilizationPct).toFixed(1)),
      },
    },
    dailyTrend,
    statusBreakdown,
    resourceUtilization: utilizationCalc.data,
    demandHeatmap,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function generateAnalyticsCsv(from: string, to: string): Promise<string> {
  const appointments = await prisma.appointment.findMany({
    where: { date: { gte: from, lte: to } },
    include: { resource: true },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  });

  const headers = [
    'Appointment ID',
    'Date',
    'Start Time',
    'End Time',
    'Resource',
    'Resource Type',
    'Service',
    'Client',
    'Status',
    'Price (EUR)',
  ];

  const rows = appointments.map((app) =>
    [
      app.id,
      app.date,
      app.startTime,
      app.endTime,
      app.resource.name,
      app.resource.type,
      app.serviceName,
      app.clientName,
      app.status,
      app.price.toFixed(2),
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  // Добавляем UTF-8 BOM (\uFEFF), чтобы Excel корректно открывал кириллицу и спецсимволы
  return `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
}