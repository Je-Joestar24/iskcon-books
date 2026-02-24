import { useState, useEffect, useCallback } from "react";
import { Search, Send, Save } from "lucide-react";
import { booksApi, distributionsApi } from "../services/api";
import { useDistributionStore } from "../stores/distributionStore";
import { DistributeHeader } from "../components/Distribute/DistributeHeader";
import { DistributeTable } from "../components/Distribute/DistributeTable";
import { DistributePagination } from "../components/Distribute/DistributePagination";
import type { PaginationInfo } from "../components/Distribute/DistributePagination";
import type { BookItem } from "../components/Distribute/DistributeTable";

const PAGE_SIZE = booksApi.defaultPageSize ?? 10;

export default function DistributePage() {
  const [books, setBooks] = useState<BookItem[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");

  const store = useDistributionStore();

  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string | number> = {
        page,
        limit: PAGE_SIZE,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const result = await booksApi.list(params);
      setBooks(result.data ?? []);
      if (result.pagination) {
        setPagination(result.pagination);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load books";
      alert(message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    loadBooks();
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
        paymentMethod:
          store.paymentType === "PAID" && store.paymentMethod ? store.paymentMethod : undefined,
        notes: store.notes || undefined,
        lines: store.lines.map((l) => ({ bookId: l.bookId, quantity: l.quantity })),
      };

      const result = await distributionsApi.create(data);
      if (isTemple && result.data) {
        await distributionsApi.submit(result.data.id);
      }

      showToast(isTemple ? "Submitted for approval!" : "Distribution saved!");
      store.reset();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Request failed";
      alert(message);
    } finally {
      setSubmitting(false);
    }
  };

  const tableLines = store.lines.map((l) => ({ bookId: l.bookId, quantity: l.quantity }));

  return (
    <div className="flex h-full flex-col bg-slate-50">
      <DistributeHeader
        stockSource={store.stockSource}
        paymentType={store.paymentType}
        paidToTemple={store.paidToTemple}
        paymentMethod={store.paymentMethod}
        sessionTotal={store.getSessionTotal()}
        totalBooks={store.getTotalBooks()}
        onStockSourceChange={store.setStockSource}
        onPaymentTypeChange={store.setPaymentType}
        onPaidToTempleChange={store.setPaidToTemple}
        onPaymentMethodChange={store.setPaymentMethod}
      />

      <div className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search books by title or author…"
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
            aria-label="Search books"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <DistributeTable
          books={books}
          lines={tableLines}
          loading={loading}
          onAdd={(book) =>
            store.addLine({
              id: book.id,
              title: book.title,
              size: book.size,
              currentPrice: book.currentPrice,
            })
          }
          onUpdateQuantity={store.updateQuantity}
        />
      </div>

      <DistributePagination
        pagination={pagination}
        onPageChange={setPage}
        disabled={loading}
      />

      {store.lines.length > 0 && (
        <div className="border-t border-slate-200 bg-white px-4 py-3">
          <input
            type="text"
            value={store.notes}
            onChange={(e) => store.setNotes(e.target.value)}
            placeholder="Notes (optional)"
            className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
            aria-label="Distribution notes"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-50"
          >
            {submitting ? (
              <div
                className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"
                aria-hidden
              />
            ) : store.stockSource === "TEMPLE" ? (
              <>
                <Send size={18} aria-hidden /> Submit for Approval
              </>
            ) : (
              <>
                <Save size={18} aria-hidden /> Save Distribution
              </>
            )}
          </button>
        </div>
      )}

      {toast && (
        <div
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg md:bottom-6"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
