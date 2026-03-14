import { ListChecks } from "lucide-react";

interface MyDistributionsHeaderProps {
  totalBatches: number;
  totalBooks: number;
  approvedBatches: number;
  pendingBatches: number;
  rejectedBatches: number;
}

export function MyDistributionsHeader({
  totalBatches,
  totalBooks,
  approvedBatches,
  pendingBatches,
  rejectedBatches,
}: MyDistributionsHeaderProps) {
  const nf = new Intl.NumberFormat(undefined);

  return (
    <section className="mb-4 sm:mb-6">
      <header className="mb-4 flex items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15"
          aria-hidden
        >
          <ListChecks size={20} />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-gray-900 md:text-2xl">
            My Distributions
          </h1>
          <p className="mt-0.5 text-sm text-gray-600">
            Track your submitted and approved distribution batches.
          </p>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-4">
        <SummaryCard
          label="Total batches"
          value={nf.format(totalBatches)}
        />
        <SummaryCard
          label="Total books"
          value={nf.format(totalBooks)}
        />
        <SummaryCard
          label="Approved"
          value={nf.format(approvedBatches)}
        />
        <SummaryCard
          label="Pending / Rejected"
          value={`${nf.format(pendingBatches)} / ${nf.format(rejectedBatches)}`}
        />
      </div>
    </section>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p className="mt-2 text-lg font-bold text-gray-900 tabular-nums">{value}</p>
    </div>
  );
}

