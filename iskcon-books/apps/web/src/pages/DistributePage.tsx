import { useState, useEffect, useCallback } from "react";
import { Search, Plus, Minus, Send, Save, BookOpen, DollarSign } from "lucide-react";
import { booksApi, distributionsApi } from "../services/api";
import { useDistributionStore } from "../stores/distributionStore";

interface Book {
  id: string;
  title: string;
  author: string | null;
  size: string;
  currentPrice: number | null;
}

const SIZE_COLORS: Record<string, string> = {
  SMALL: "bg-green-100 text-green-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LARGE: "bg-blue-100 text-blue-700",
};

export default function DistributePage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");

  const store = useDistributionStore();

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true);
      const result = await booksApi.list(search ? { search } : undefined);
      setBooks(result.data || []);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(loadBooks, 300);
    return () => clearTimeout(t);
  }, [loadBooks]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const handleSubmit = async () => {
    if (store.lines.length === 0) return;
    const isTemple = store.stockSource === "TEMPLE";

    const ok = confirm(
      `${isTemple ? "Submit for Approval" : "Save Distribution"}\n\n` +
      `${store.getTotalBooks()} books (${store.paymentType})` +
      (store.paymentType === "PAID" ? ` — $${store.getSessionTotal().toFixed(2)}` : "") +
      `\n\nThis will ${isTemple ? "submit for coordinator approval" : "save immediately"}.`
    );
    if (!ok) return;

    try {
      setSubmitting(true);
      const data = {
        stockSource: store.stockSource,
        paymentType: store.paymentType,
        sessionTotal: store.paymentType === "PAID" ? store.getSessionTotal() : undefined,
        paidToTemple: store.paymentType === "PAID" ? store.paidToTemple : undefined,
        paymentMethod: store.paymentType === "PAID" && store.paymentMethod ? store.paymentMethod : undefined,
        notes: store.notes || undefined,
        lines: store.lines.map((l) => ({ bookId: l.bookId, quantity: l.quantity })),
      };

      const result = await distributionsApi.create(data);
      if (isTemple && result.data) {
        await distributionsApi.submit(result.data.id);
      }

      showToast(isTemple ? "Submitted for approval!" : "Distribution saved!");
      store.reset();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header Controls */}
      <div className="space-y-3 border-b border-gray-200 bg-white p-4">
        {/* Source toggle */}
        <div className="flex rounded-lg bg-gray-100 p-1">
          {(["TEMPLE", "PERSONAL"] as const).map((src) => (
            <button
              key={src}
              onClick={() => store.setStockSource(src)}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                store.stockSource === src
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {src === "TEMPLE" ? "Temple Stock" : "Personal Stock"}
            </button>
          ))}
        </div>

        {/* Payment toggle */}
        <div className="flex rounded-lg bg-gray-100 p-1">
          {(["FREE", "PAID"] as const).map((pt) => (
            <button
              key={pt}
              onClick={() => store.setPaymentType(pt)}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                store.paymentType === pt
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {pt === "FREE" ? "Free" : "Paid (Donation)"}
            </button>
          ))}
        </div>

        {/* Paid options */}
        {store.paymentType === "PAID" && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={store.paidToTemple}
                onChange={(e) => store.setPaidToTemple(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              Paid to temple
            </label>
            <input
              type="text"
              value={store.paymentMethod}
              onChange={(e) => store.setPaymentMethod(e.target.value)}
              placeholder="Payment method"
              className="flex-1 min-w-[120px] rounded-lg border border-gray-300 px-3 py-1.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
            />
          </div>
        )}

        {/* Session summary chips */}
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
            <BookOpen size={14} /> {store.getTotalBooks()} books
          </span>
          {store.paymentType === "PAID" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/20 px-3 py-1 text-sm font-medium text-secondary-dark">
              <DollarSign size={14} /> ${store.getSessionTotal().toFixed(2)}
            </span>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="border-b border-gray-200 bg-white px-4 py-2">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search books..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* Book List */}
      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : books.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-400">No books found</p>
        ) : (
          <div className="space-y-1.5">
            {books.map((book) => {
              const line = store.lines.find((l) => l.bookId === book.id);
              const qty = line?.quantity || 0;

              return (
                <div
                  key={book.id}
                  className={`flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 transition ${
                    qty > 0 ? "ring-primary/30" : "ring-gray-100"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{book.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${SIZE_COLORS[book.size]}`}>
                        {book.size}
                      </span>
                      {book.currentPrice != null && (
                        <span className="text-xs text-gray-400">${book.currentPrice}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => store.updateQuantity(book.id, -1)}
                      disabled={qty === 0}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-primary disabled:opacity-30"
                    >
                      <Minus size={18} />
                    </button>
                    <span
                      className={`w-8 text-center text-sm font-bold ${
                        qty > 0 ? "text-primary" : "text-gray-300"
                      }`}
                    >
                      {qty}
                    </span>
                    <button
                      onClick={() =>
                        store.addLine({ id: book.id, title: book.title, size: book.size, currentPrice: book.currentPrice })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition hover:bg-primary/10 hover:text-primary"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Notes */}
      {store.lines.length > 0 && (
        <div className="border-t border-gray-200 bg-white px-4 py-2">
          <input
            type="text"
            value={store.notes}
            onChange={(e) => store.setNotes(e.target.value)}
            placeholder="Notes (optional)"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
          />
        </div>
      )}

      {/* Submit Button */}
      {store.lines.length > 0 && (
        <div className="border-t border-gray-200 bg-white p-4">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50"
          >
            {submitting ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : store.stockSource === "TEMPLE" ? (
              <>
                <Send size={16} /> Submit for Approval
              </>
            ) : (
              <>
                <Save size={16} /> Save Distribution
              </>
            )}
          </button>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm text-white shadow-lg md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
