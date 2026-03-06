export function ReportStackBar({
  total,
  segments,
  ariaLabel,
}: {
  total: number;
  segments: Array<{ label: string; value: number; className: string }>;
  ariaLabel: string;
}) {
  const safeTotal = Math.max(0, total);
  const normalized =
    safeTotal === 0
      ? segments.map((s) => ({ ...s, pct: 0 }))
      : segments.map((s) => ({ ...s, pct: Math.max(0, s.value) / safeTotal }));

  return (
    <div className="w-full">
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200"
        role="img"
        aria-label={ariaLabel}
        title={ariaLabel}
      >
        {normalized.map((s) => (
          <div
            key={s.label}
            className={s.className}
            style={{ width: `${Math.round(s.pct * 1000) / 10}%` }}
          />
        ))}
      </div>
    </div>
  );
}

