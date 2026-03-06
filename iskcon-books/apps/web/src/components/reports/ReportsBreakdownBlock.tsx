export function ReportsBreakdownBlock({
  title,
  total,
  rows,
  formatNumber,
}: {
  title: string;
  total: number;
  rows: Array<{ label: string; value: number; tone: "primary" | "muted" | "muted2" }>;
  formatNumber: (n: number) => string;
}) {
  const safeTotal = Math.max(0, total);
  const toneClass = (tone: "primary" | "muted" | "muted2") => {
    if (tone === "primary") return "bg-primary";
    if (tone === "muted2") return "bg-primary/20";
    return "bg-primary/40";
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h3>
        <p className="text-xs text-gray-500">
          Total <span className="font-semibold text-gray-800">{formatNumber(safeTotal)}</span>
        </p>
      </div>

      <div className="mt-3 space-y-3">
        {rows.map((r) => {
          const value = Math.max(0, r.value);
          const pct = safeTotal > 0 ? (value / safeTotal) * 100 : 0;
          return (
            <div key={r.label} className="grid grid-cols-12 items-center gap-3">
              <div className="col-span-3 sm:col-span-2">
                <p className="text-sm font-medium text-gray-700">{r.label}</p>
              </div>
              <div className="col-span-7 sm:col-span-8">
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200">
                  <div className={`h-full ${toneClass(r.tone)}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="col-span-2 text-right">
                <p className="text-sm font-semibold text-gray-900">{formatNumber(value)}</p>
                <p className="text-[11px] text-gray-500">{Math.round(pct)}%</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

