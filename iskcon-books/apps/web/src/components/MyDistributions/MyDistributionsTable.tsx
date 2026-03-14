export interface MyDistributionLine {
  id: string;
  bookId: string;
  quantity: number;
  unitPrice: number | null;
  bookTitle: string;
  bookSize: string;
}

export interface MyDistributionRow {
  id: string;
  status: string;
  stockSource: string;
  paymentType: string;
  sessionTotal: number | null;
  paidToTemple: boolean | null;
  paymentMethod: string | null;
  notes: string | null;
  createdAt: string;
  approvedAt: string | null;
  approvedBy: { name: string } | null;
  lines: MyDistributionLine[];
}

interface MyDistributionsTableProps {
  rows: MyDistributionRow[];
  loading: boolean;
}

const STATUS_BADGES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  PENDING_APPROVAL: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-700",
};

export function MyDistributionsTable({ rows, loading }: MyDistributionsTableProps) {
  if (loading) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-16"
        role="status"
        aria-label="Loading distributions"
      >
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-gray-500">Loading your distributions…</p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="py-16 text-center" role="status">
        <p className="text-sm text-gray-500">No distributions found.</p>
        <p className="mt-1 text-xs text-gray-400">Create one from the Distribute page.</p>
      </div>
    );
  }

  const nf = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="overflow-x-auto">
      <table
        className="min-w-full border-collapse"
        role="table"
        aria-label="My distributions"
      >
        <thead>
          <tr className="border-b border-gray-200/80 bg-gray-50/60">
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
              Date
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
              Status
            </th>
            <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 sm:table-cell">
              Source / Payment
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600">
              Books
            </th>
            <th className="hidden px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 md:table-cell">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((row) => {
            const created = new Date(row.createdAt);
            const booksCount = row.lines.reduce((s, l) => s + l.quantity, 0);
            const statusClass = STATUS_BADGES[row.status] ?? "bg-gray-100 text-gray-700";
            const total = row.sessionTotal ?? 0;

            return (
              <tr key={row.id} className="align-top transition-colors hover:bg-gray-50/70">
                <td className="px-4 py-3 text-sm text-gray-900">
                  <div>{created.toLocaleDateString()}</div>
                  <div className="text-xs text-gray-500">
                    {created.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                  {row.approvedAt && (
                    <div className="mt-1 text-[11px] text-gray-400">
                      Approved {new Date(row.approvedAt).toLocaleDateString()}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClass}`}>
                    {row.status.replace("_", " ")}
                  </span>
                  {row.notes && (
                    <p className="mt-1 line-clamp-2 text-xs text-gray-500">{row.notes}</p>
                  )}
                </td>
                <td className="hidden px-4 py-3 text-sm text-gray-700 sm:table-cell">
                  <p className="font-medium text-gray-800">
                    {row.stockSource === "TEMPLE" ? "Temple" : "Personal"} stock
                  </p>
                  <p className="text-xs text-gray-500">
                    {row.paymentType === "PAID" ? "Paid / donation" : "Free distribution"}
                  </p>
                  {row.paymentMethod && (
                    <p className="mt-1 text-[11px] text-gray-500">
                      Method: {row.paymentMethod}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-right text-sm font-semibold text-gray-900 tabular-nums">
                  {booksCount}
                  <span className="ml-1 text-xs font-normal text-gray-500">books</span>
                </td>
                <td className="hidden px-4 py-3 text-right text-sm text-gray-800 tabular-nums md:table-cell">
                  {row.paymentType === "PAID" && total > 0 ? `$${nf.format(total)}` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

