import { Pencil } from "lucide-react";

export interface InventoryItem {
  bookId: string;
  bookTitle: string;
  bookSize: string;
  currentStock: number;
}

const SIZE_COLORS: Record<string, string> = {
  SMALL: "bg-green-100 text-green-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LARGE: "bg-blue-100 text-blue-700",
};

interface InventoryTableProps {
  items: InventoryItem[];
  loading: boolean;
  canEdit: boolean;
  onEdit: (item: InventoryItem) => void;
}

function stockColor(n: number) {
  return n <= 0 ? "text-red-600" : n <= 10 ? "text-amber-600" : "text-gray-900";
}

export function InventoryTable({
  items,
  loading,
  canEdit,
  onEdit,
}: InventoryTableProps) {
  if (loading) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-16"
        role="status"
        aria-label="Loading inventory"
      >
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-gray-500">Loading inventory…</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl bg-white py-16 text-center shadow-sm ring-1 ring-gray-200" role="status">
        <p className="text-gray-500">No inventory items found.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
      <div className="overflow-x-auto">
        <table
          className="w-full min-w-[320px] border-collapse"
          role="table"
          aria-label="Inventory list"
        >
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-left">
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Book
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Size
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Stock
              </th>
              {canEdit && (
                <th scope="col" className="w-[100px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((item) => (
              <tr key={item.bookId} className="hover:bg-gray-50/80">
                <td className="px-4 py-3 font-medium text-gray-900">{item.bookTitle}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${SIZE_COLORS[item.bookSize] ?? "bg-gray-100 text-gray-700"}`}
                  >
                    {item.bookSize}
                  </span>
                </td>
                <td
                  className={`px-4 py-3 text-right text-lg font-bold tabular-nums ${stockColor(item.currentStock)}`}
                >
                  {item.currentStock}
                </td>
                {canEdit && (
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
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
      </div>
    </div>
  );
}
