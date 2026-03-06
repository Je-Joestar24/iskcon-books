import type { ReportsSummary } from "../../types/reports";

export function ReportsComparisonTable({
  report,
  formatNumber,
}: {
  report: ReportsSummary;
  formatNumber: (n: number) => string;
}) {
  const rows = [
    { group: "Total", label: "Books distributed", get: (p: ReportsSummary["yesterday"]) => p.bySize.total },
    { group: "Size", label: "Small", get: (p: ReportsSummary["yesterday"]) => p.bySize.SMALL },
    { group: "Size", label: "Medium", get: (p: ReportsSummary["yesterday"]) => p.bySize.MEDIUM },
    { group: "Size", label: "Large", get: (p: ReportsSummary["yesterday"]) => p.bySize.LARGE },
    { group: "Source", label: "Temple", get: (p: ReportsSummary["yesterday"]) => p.bySource.TEMPLE },
    { group: "Source", label: "Personal", get: (p: ReportsSummary["yesterday"]) => p.bySource.PERSONAL },
    { group: "Payment", label: "Paid", get: (p: ReportsSummary["yesterday"]) => p.byPayment.PAID },
    { group: "Payment", label: "Free", get: (p: ReportsSummary["yesterday"]) => p.byPayment.FREE },
  ] as const;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-separate border-spacing-0">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-white px-3 py-2 text-left text-xs font-semibold text-gray-600">
              Metric
            </th>
            <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600">Yesterday</th>
            <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600">Last 7</th>
            <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600">Last 30</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.group}:${r.label}`}>
              <td className="sticky left-0 z-10 border-t border-gray-200/70 bg-white px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                    {r.group}
                  </span>
                  <span className="text-sm font-medium text-gray-800">{r.label}</span>
                </div>
              </td>
              <td className="border-t border-gray-200/70 px-3 py-2 text-right text-sm font-semibold text-gray-900">
                {formatNumber(r.get(report.yesterday))}
              </td>
              <td className="border-t border-gray-200/70 px-3 py-2 text-right text-sm font-semibold text-gray-900">
                {formatNumber(r.get(report.last7Days))}
              </td>
              <td className="border-t border-gray-200/70 px-3 py-2 text-right text-sm font-semibold text-gray-900">
                {formatNumber(r.get(report.last30Days))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

