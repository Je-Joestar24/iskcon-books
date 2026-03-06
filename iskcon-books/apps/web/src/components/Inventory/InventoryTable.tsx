import { Pencil } from "lucide-react";
import type { InventoryItem } from "../../types/inventory";

const SIZE_BADGE_CLASS: Record<string, string> = {
  SMALL: "bg-primary/10 text-primary ring-1 ring-primary/15",
  MEDIUM: "bg-primary/5 text-gray-700 ring-1 ring-gray-200/80",
  LARGE: "bg-gray-100 text-gray-600 ring-1 ring-gray-200/80",
};

function stockTextClass(n: number): string {
  if (n <= 0) return "text-red-600 font-semibold";
  if (n <= 10) return "text-amber-600 font-semibold";
  return "text-gray-900";
}

interface InventoryTableProps {
  items: InventoryItem[];
  loading: boolean;
  canEdit: boolean;
  onEdit: (item: InventoryItem) => void;
}

export function InventoryTable({
  items,
  loading,
  canEdit,
  onEdit,
}: InventoryTableProps) {
  return (
    <div className="overflow-x-auto">
        {loading ? (
          <div
            className="flex flex-col items-center justify-center gap-3 py-16"
            role="status"
            aria-label="Loading inventory"
          >
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-sm text-gray-500">Loading inventory…</p>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center" role="status">
            <p className="text-sm text-gray-500">No inventory items found.</p>
            <p className="mt-1 text-xs text-gray-400">
              Try a different search or add stock.
            </p>
          </div>
        ) : (
          <table
            className="min-w-full border-collapse"
            role="table"
            aria-label="Inventory list"
          >
            <thead>
              <tr className="border-b border-gray-200/80 bg-gray-50/50">
                <th
                  scope="col"
                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600"
                >
                  Book
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600"
                >
                  Size
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600"
                >
                  Stock
                </th>
                {canEdit && (
                  <th
                    scope="col"
                    className="w-[100px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600"
                  >
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item) => (
                <tr
                  key={item.bookId}
                  className="transition-colors hover:bg-gray-50/80"
                >
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {item.bookTitle}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-md px-2.5 py-0.5 text-xs font-semibold ${SIZE_BADGE_CLASS[item.bookSize] ?? "bg-gray-100 text-gray-600 ring-1 ring-gray-200/80"}`}
                    >
                      {item.bookSize}
                    </span>
                  </td>
                  <td
                    className={`px-4 py-3 text-right text-lg tabular-nums ${stockTextClass(item.currentStock)}`}
                  >
                    {item.currentStock}
                  </td>
                  {canEdit && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:ring-offset-2"
                        aria-label={`Adjust stock for ${item.bookTitle}`}
                      >
                        <Pencil size={14} aria-hidden />
                        <span className="hidden sm:inline">Adjust</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
    </div>
  );
}
