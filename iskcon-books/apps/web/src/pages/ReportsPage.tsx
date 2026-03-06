import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { reportsApi } from "../services/api";
import type { ReportsSummary } from "../types/reports";
import { ReportsHeader } from "../components/reports/ReportsHeader";
import { ReportsSectionCard } from "../components/reports/ReportsSectionCard";
import { ReportsPeriodKpiCard } from "../components/reports/ReportsPeriodKpiCard";
import { ReportsBreakdownBlock } from "../components/reports/ReportsBreakdownBlock";
import { ReportsComparisonTable } from "../components/reports/ReportsComparisonTable";
import { ReportsInsights } from "../components/reports/ReportsInsights";

export default function ReportsPage() {
  const [report, setReport] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const nf = useMemo(() => new Intl.NumberFormat(undefined), []);
  const formatNumber = useCallback((n: number) => nf.format(Math.max(0, n)), [nf]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await reportsApi.summary();
      setReport(res.data ?? null);
      setLastUpdatedAt(new Date());
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const periods = useMemo(
    () =>
      report
        ? [
            { key: "yesterday" as const, label: "Yesterday", data: report.yesterday },
            { key: "last7Days" as const, label: "Last 7 Days", data: report.last7Days },
            { key: "last30Days" as const, label: "Last 30 Days", data: report.last30Days },
          ]
        : [],
    [report]
  );

  const insights = useMemo(() => {
    if (!report) return { topSizeLabel: "—", templeShare: 0, paidShare: 0 };

    const pickTop = (entries: Array<[string, number]>) =>
      entries.sort((a, b) => b[1] - a[1])[0] ?? ["—", 0];

    const last30 = report.last30Days;
    const total = Math.max(0, last30.bySize.total);
    const [topSizeLabel] = pickTop([
      ["Small", last30.bySize.SMALL],
      ["Medium", last30.bySize.MEDIUM],
      ["Large", last30.bySize.LARGE],
    ]);
    const templeShare = total > 0 ? Math.round((last30.bySource.TEMPLE / total) * 100) : 0;
    const paidShare = total > 0 ? Math.round((last30.byPayment.PAID / total) * 100) : 0;

    return { topSizeLabel, templeShare, paidShare };
  }, [report]);

  if (loading) {
    return (
      <div className="min-h-0 p-4 sm:p-6">
        <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-gray-200/80 bg-white">
          <div
            className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent"
            role="status"
            aria-label="Loading"
          />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-0 p-4 sm:p-6">
        <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-gray-900">Couldn’t load reports</p>
              <p className="mt-1 text-sm text-gray-600">{error}</p>
            </div>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <RefreshCw size={16} aria-hidden="true" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-0 p-4 sm:p-6">
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-gray-200/80 bg-white py-16 text-center shadow-sm">
          <p className="text-sm text-gray-600">No report data available.</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 bg-gray-50/40 p-4 sm:p-6">
      <ReportsHeader lastUpdatedAt={lastUpdatedAt} onRefresh={load} refreshDisabled={loading} />

      <section aria-label="Key performance indicators" className="grid gap-4 lg:grid-cols-3">
        {periods.map((p) => (
          <ReportsPeriodKpiCard
            key={p.key}
            title={p.label}
            data={p.data}
            formatNumber={formatNumber}
          />
        ))}
      </section>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-12">
        <ReportsSectionCard className="lg:col-span-7" title="Composition" subtitle="Breakdown by size, source, and payment (last 30 days).">
          <div className="space-y-5">
            <ReportsBreakdownBlock
              title="By size"
              total={report.last30Days.bySize.total}
              rows={[
                { label: "Small", value: report.last30Days.bySize.SMALL, tone: "primary" },
                { label: "Medium", value: report.last30Days.bySize.MEDIUM, tone: "muted" },
                { label: "Large", value: report.last30Days.bySize.LARGE, tone: "muted2" },
              ]}
              formatNumber={formatNumber}
            />
            <ReportsBreakdownBlock
              title="By source"
              total={report.last30Days.bySize.total}
              rows={[
                { label: "Temple", value: report.last30Days.bySource.TEMPLE, tone: "primary" },
                { label: "Personal", value: report.last30Days.bySource.PERSONAL, tone: "muted" },
              ]}
              formatNumber={formatNumber}
            />
            <ReportsBreakdownBlock
              title="By payment"
              total={report.last30Days.bySize.total}
              rows={[
                { label: "Paid", value: report.last30Days.byPayment.PAID, tone: "primary" },
                { label: "Free", value: report.last30Days.byPayment.FREE, tone: "muted" },
              ]}
              formatNumber={formatNumber}
            />
          </div>
        </ReportsSectionCard>

        <ReportsSectionCard className="lg:col-span-5" title="Comparison table" subtitle="Same metrics across periods.">
          <ReportsComparisonTable report={report} formatNumber={formatNumber} />
        </ReportsSectionCard>

        <ReportsSectionCard className="lg:col-span-12" title="Insights" subtitle="Quick signals to support decisions.">
          <ReportsInsights insights={insights} />
        </ReportsSectionCard>
      </div>
    </div>
  );
}
