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

const SIZE_BADGES: Record<string, string> = {
  SMALL: "bg-emerald-100 text-emerald-800",
  MEDIUM: "bg-amber-100 text-amber-800",
  LARGE: "bg-sky-100 text-sky-800",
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
  if (loading) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-16"
        role="status"
        aria-label="Loading books"
      >
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-slate-500">Loading books…</p>
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="py-16 text-center" role="status">
        <p className="text-slate-500">No books found. Try a different search.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] border-collapse" role="table" aria-label="Books to distribute">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80">
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Book
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 sm:table-cell"
              >
                Size
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-600 md:table-cell"
              >
                Price
              </th>
              <th
                scope="col"
                className="w-[120px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Qty
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {books.map((book) => {
              const line = lines.find((l) => l.bookId === book.id);
              const qty = line?.quantity ?? 0;
              const badgeClass = SIZE_BADGES[book.size] ?? "bg-slate-100 text-slate-700";

              return (
                <tr
                  key={book.id}
                  className={`transition-colors ${
                    qty > 0 ? "bg-primary/5" : "hover:bg-slate-50/80"
                  }`}
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{book.title}</p>
                    {book.author && (
                      <p className="mt-0.5 text-xs text-slate-500">{book.author}</p>
                    )}
                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold sm:hidden ${badgeClass}`}
                    >
                      {book.size}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                    >
                      {book.size}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-right md:table-cell">
                    {book.currentPrice != null ? (
                      <span className="text-sm font-medium text-slate-700">
                        ${book.currentPrice.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(book.id, -1)}
                        disabled={qty === 0}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Decrease quantity for ${book.title}`}
                      >
                        <Minus size={18} aria-hidden />
                      </button>
                      <span
                        className={`min-w-8 text-center text-sm font-bold tabular-nums ${
                          qty > 0 ? "text-primary" : "text-slate-300"
                        }`}
                        aria-live="polite"
                      >
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdd(book)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-primary/15 hover:text-primary"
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
      </div>
    </div>
  );
}
