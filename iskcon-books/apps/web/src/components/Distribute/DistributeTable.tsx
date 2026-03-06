import { Minus, Plus } from "lucide-react";

export interface BookItem {
  id: string;
  title: string;
  author: string | null;
  size: string;
  currentPrice: number | null;
}

export interface BookLine {
  bookId: string;
  quantity: number;
}

const SIZE_BADGE_CLASS: Record<string, string> = {
  SMALL: "bg-primary/10 text-primary ring-1 ring-primary/15",
  MEDIUM: "bg-primary/5 text-gray-700 ring-1 ring-gray-200/80",
  LARGE: "bg-gray-100 text-gray-600 ring-1 ring-gray-200/80",
};

interface DistributeTableProps {
  books: BookItem[];
  lines: BookLine[];
  loading: boolean;
  onAdd: (book: BookItem) => void;
  onUpdateQuantity: (bookId: string, delta: number) => void;
}

export function DistributeTable({
  books,
  lines,
  loading,
  onAdd,
  onUpdateQuantity,
}: DistributeTableProps) {
  return (
    <div className="overflow-x-auto">
      {loading ? (
        <div
          className="flex flex-col items-center justify-center gap-3 py-16"
          role="status"
          aria-label="Loading books"
        >
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-gray-500">Loading books…</p>
        </div>
      ) : books.length === 0 ? (
        <div className="py-16 text-center" role="status">
          <p className="text-sm text-gray-500">No books found.</p>
          <p className="mt-1 text-xs text-gray-400">Try a different search.</p>
        </div>
      ) : (
        <table
          className="min-w-full border-collapse"
          role="table"
          aria-label="Books to distribute"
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
                className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 sm:table-cell"
              >
                Size
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 md:table-cell"
              >
                Price
              </th>
              <th
                scope="col"
                className="w-[140px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600"
              >
                Qty
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {books.map((book) => {
              const line = lines.find((l) => l.bookId === book.id);
              const qty = line?.quantity ?? 0;
              const badgeClass =
                SIZE_BADGE_CLASS[book.size] ??
                "bg-gray-100 text-gray-600 ring-1 ring-gray-200/80";

              return (
                <tr
                  key={book.id}
                  className={`transition-colors ${
                    qty > 0 ? "bg-primary/5" : "hover:bg-gray-50/80"
                  }`}
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{book.title}</p>
                    {book.author && (
                      <p className="mt-0.5 text-xs text-gray-500">{book.author}</p>
                    )}
                    <span
                      className={`mt-1 inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold sm:hidden ${badgeClass}`}
                    >
                      {book.size}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <span
                      className={`inline-flex rounded-md px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                    >
                      {book.size}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-right md:table-cell">
                    {book.currentPrice != null ? (
                      <span className="text-sm font-medium text-gray-700">
                        ${book.currentPrice.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(book.id, -1)}
                        disabled={qty === 0}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200/80 bg-white text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-primary/30"
                        aria-label={`Decrease quantity for ${book.title}`}
                      >
                        <Minus size={18} aria-hidden />
                      </button>
                      <span
                        className="min-w-8 text-center text-sm font-bold tabular-nums text-gray-900"
                        aria-live="polite"
                      >
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdd(book)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary transition hover:bg-primary/20 focus:outline-none focus:ring-2 focus:ring-primary/40"
                        aria-label={`Add one ${book.title}`}
                      >
                        <Plus size={18} aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
