export interface ReportsPeriodData {
  bySize: { SMALL: number; MEDIUM: number; LARGE: number; total: number };
  bySource: { TEMPLE: number; PERSONAL: number };
  byPayment: { FREE: number; PAID: number };
}

export interface ReportsSummary {
  yesterday: ReportsPeriodData;
  last7Days: ReportsPeriodData;
  last30Days: ReportsPeriodData;
}

