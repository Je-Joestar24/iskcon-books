export function ReportsInsights({
  insights,
}: {
  insights: { topSizeLabel: string; templeShare: number; paidShare: number };
}) {
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <InsightCard label="Most distributed size (30 days)" value={insights.topSizeLabel} />
      <InsightCard label="Temple share (30 days)" value={`${insights.templeShare}%`} />
      <InsightCard label="Paid share (30 days)" value={`${insights.paidShare}%`} />
    </dl>
  );
}

function InsightCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200/70 bg-white p-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-2 text-lg font-bold text-gray-900">{value}</dd>
    </div>
  );
}

