export type PeriodPreset = '7d' | '30d' | 'quarter' | 'custom';

export type TrendMetricMode = 'revenue' | 'bookings';

export type AnalyticsAppointmentStatus =
  | 'COMPLETED'
  | 'CONFIRMED'
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'CANCELLED';

export type AnalyticsResourceType = 'STAFF' | 'ROOM';

export interface DateRangeFilter {
  from: string; // "YYYY-MM-DD"
  to: string;   // "YYYY-MM-DD"
}

export interface KpiMetric {
  value: number;
  previousValue: number;
  changePercent: number;
}

export interface UtilizationKpiMetric {
  value: number;
  previousValue: number;
  changePp: number;
}

export interface DailyTrendPoint {
  date: string;
  label: string;
  revenue: number;
  previousRevenue: number;
  bookings: number;
  previousBookings: number;
}

export interface PeakDayInfo {
  date: string;
  label: string;
  value: number;
}

export interface StatusBreakdownItem {
  status: AnalyticsAppointmentStatus;
  label: string;
  count: number;
  percentage: number;
}

export interface ResourceUtilizationItem {
  id: string;
  name: string;
  role: string;
  type: AnalyticsResourceType;
  bookedHours: number;
  availableHours: number;
  utilizationPercent: number;
}

export interface HeatmapCell {
  dayIndex: number; // 0 = Mon ... 6 = Sun
  dayLabel: string;
  hour: string;     // "09:00" ... "17:00"
  bookedHours: number;
  capacityHours: number;
  occupancyPercent: number;
}

export interface AnalyticsOverviewDTO {
  period: {
    from: string;
    to: string;
    previousFrom: string;
    previousTo: string;
    daysCount: number;
  };
  kpis: {
    revenue: KpiMetric;
    bookings: KpiMetric;
    averageTicket: KpiMetric;
    utilization: UtilizationKpiMetric;
  };
  dailyTrend: {
    totalRevenue: number;
    previousTotalRevenue: number;
    totalBookings: number;
    previousTotalBookings: number;
    peakRevenueDay: PeakDayInfo | null;
    peakBookingsDay: PeakDayInfo | null;
    series: DailyTrendPoint[];
  };
  statusBreakdown: {
    total: number;
    items: StatusBreakdownItem[];
  };
  resourceUtilization: {
    resources: ResourceUtilizationItem[];
    insight: {
      openCapacityHours: number;
      potentialRevenue: number;
      avgHourlyRate: number;
      lowestResourceName: string | null;
    };
  };
  demandHeatmap: {
    days: string[];
    hours: string[];
    cells: HeatmapCell[];
    busiestWindow: string | null;
  };
}