import type { ReportsPeriodData } from "../../types/reports";
import { ReportsMiniStat } from "./ReportsMiniStat";
import { ReportStackBar } from "./ReportStackBar";

export function ReportsPeriodKpiCard({
  title,
  data,
  formatNumber,
}: {
  title: string;
  data: ReportsPeriodData;
  formatNumber: (n: number) => string;
}) {
  const total = Math.max(0, data.bySize.total);
  const sizeSegments = [
    { label: "Small", value: data.bySize.SMALL, className: "bg-primary" },
    { label: "Medium", value: data.bySize.MEDIUM, className: "bg-primary/40" },
    { label: "Large", value: data.bySize.LARGE, className: "bg-primary/20" },
  ];

  return (
    <section className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
          <p className="mt-1 text-xs text-gray-500">Total distributed</p>
        </div>
        <div className="rounded-lg bg-primary/10 px-2 py-1 text-xs font-semibold text-primary ring-1 ring-primary/15">
          {formatNumber(total)}
        </div>
      </div>

      <div className="mt-4">
        <ReportStackBar
          ariaLabel={`${title}: distribution by size`}
          total={total}
          segments={sizeSegments}
        />
        <div className="mt-3 grid grid-cols-3 gap-2">
          <ReportsMiniStat label="Small" value={data.bySize.SMALL} formatNumber={formatNumber} />
          <ReportsMiniStat label="Medium" value={data.bySize.MEDIUM} formatNumber={formatNumber} />
          <ReportsMiniStat label="Large" value={data.bySize.LARGE} formatNumber={formatNumber} />
        </div>
      </div>
    </section>
  );
}

