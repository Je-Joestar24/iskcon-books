import { useState, useEffect, useCallback } from "react";
import { BarChart3 } from "lucide-react";
import { reportsApi } from "../services/api";

interface PeriodData {
  bySize: { SMALL: number; MEDIUM: number; LARGE: number; total: number };
  bySource: { TEMPLE: number; PERSONAL: number };
  byPayment: { FREE: number; PAID: number };
}

export default function ReportsPage() {
  const [report, setReport] = useState<{ yesterday: PeriodData; last7Days: PeriodData; last30Days: PeriodData } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await reportsApi.summary();
      setReport(res.data);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  if (!report) return <div className="p-8 text-center text-gray-400">No report data</div>;

  return (
    <div className="p-4">
      <h1 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">Distribution Reports</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <PeriodCard title="Yesterday" data={report.yesterday} />
        <PeriodCard title="Last 7 Days" data={report.last7Days} />
        <PeriodCard title="Last 30 Days" data={report.last30Days} />
      </div>
    </div>
  );
}

function PeriodCard({ title, data }: { title: string; data: PeriodData }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
      <h3 className="mb-1 text-center text-sm font-semibold text-gray-500">{title}</h3>
      <p className="text-center text-4xl font-bold text-primary">{data.bySize.total}</p>
      <p className="mb-4 text-center text-xs text-gray-400">total books distributed</p>

      <div className="mb-3 border-t border-gray-100 pt-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">By Size</p>
        <div className="grid grid-cols-3 gap-2 text-center">
          <StatBadge label="Small" value={data.bySize.SMALL} color="text-green-600 bg-green-50" />
          <StatBadge label="Medium" value={data.bySize.MEDIUM} color="text-amber-600 bg-amber-50" />
          <StatBadge label="Large" value={data.bySize.LARGE} color="text-blue-600 bg-blue-50" />
        </div>
      </div>

      <div className="mb-3 border-t border-gray-100 pt-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">By Source</p>
        <div className="grid grid-cols-2 gap-2 text-center">
          <StatBadge label="Temple" value={data.bySource.TEMPLE} color="text-primary bg-red-50" />
          <StatBadge label="Personal" value={data.bySource.PERSONAL} color="text-gray-600 bg-gray-100" />
        </div>
      </div>

      <div className="border-t border-gray-100 pt-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">By Payment</p>
        <div className="grid grid-cols-2 gap-2 text-center">
          <StatBadge label="Free" value={data.byPayment.FREE} color="text-purple-600 bg-purple-50" />
          <StatBadge label="Paid" value={data.byPayment.PAID} color="text-secondary-dark bg-amber-50" />
        </div>
      </div>
    </div>
  );
}

function StatBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`rounded-lg p-2 ${color}`}>
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] opacity-70">{label}</p>
    </div>
  );
}
