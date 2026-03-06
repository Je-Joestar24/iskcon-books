export function ReportsMiniStat({
  label,
  value,
  formatNumber,
}: {
  label: string;
  value: number;
  formatNumber: (n: number) => string;
}) {
  return (
    <div className="rounded-lg border border-gray-200/70 bg-white px-3 py-2">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-gray-900">
        {formatNumber(value)}
      </p>
    </div>
  );
}

