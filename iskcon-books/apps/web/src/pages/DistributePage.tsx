import { useCallback, useEffect, useState } from "react";
import { Search, Send, Save, RefreshCw } from "lucide-react";
import { booksApi, distributionsApi } from "../services/api";
import { useDistributionStore } from "../stores/distributionStore";
import { DistributePageHeader } from "../components/Distribute/DistributePageHeader";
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
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const store = useDistributionStore();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true);
      setListError(null);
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
      setListError(
        err instanceof Error ? err.message : "Failed to load books"
      );
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (store.lines.length === 0) return;
    const isTemple = store.stockSource === "TEMPLE";
    const message =
      (isTemple ? "Submit for Approval" : "Save Distribution") +
      "\n\n" +
      `${store.getTotalBooks()} books (${store.paymentType})` +
      (store.paymentType === "PAID"
        ? ` — $${store.getSessionTotal().toFixed(2)}`
        : "") +
      "\n\n" +
      (isTemple
        ? "This will submit for coordinator approval."
        : "This will save immediately.");

    if (!confirm(message)) return;

    setSubmitError(null);
    try {
      setSubmitting(true);
      const data = {
        stockSource: store.stockSource,
        paymentType: store.paymentType,
        sessionTotal:
          store.paymentType === "PAID" ? store.getSessionTotal() : undefined,
        paidToTemple: store.paymentType === "PAID" ? store.paidToTemple : undefined,
        paymentMethod:
          store.paymentType === "PAID" && store.paymentMethod
            ? store.paymentMethod
            : undefined,
        notes: store.notes || undefined,
        lines: store.lines.map((l) => ({ bookId: l.bookId, quantity: l.quantity })),
      };

      const result = await distributionsApi.create(data);
      if (isTemple && result.data) {
        await distributionsApi.submit(result.data.id);
      }

      showToast(
        isTemple ? "Submitted for approval!" : "Distribution saved!"
      );
      store.reset();
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : "Request failed"
      );
    } finally {
      setSubmitting(false);
    }
  }, [store, showToast]);

  const tableLines = store.lines.map((l) => ({
    bookId: l.bookId,
    quantity: l.quantity,
  }));

  if (listError) {
    return (
      <div className="flex min-h-0 flex-col bg-gray-50/40 p-4 sm:p-6">
        <DistributePageHeader />
        <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Couldn’t load books
              </p>
              <p className="mt-1 text-sm text-gray-600">{listError}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setListError(null);
                loadBooks();
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <RefreshCw size={16} aria-hidden />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-col bg-gray-50/40 p-4 sm:p-6">
      <DistributePageHeader />

      <div className="grid flex-1 min-h-0 gap-4 lg:grid-cols-12 lg:gap-6">
        <aside className="lg:col-span-4 xl:col-span-3">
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
        </aside>

        <main className="flex min-h-[60vh] min-h-0 flex-col lg:col-span-8 xl:col-span-9">
          <div className="mb-4 rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm">
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                aria-hidden
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search books by title or author…"
                className="w-full rounded-lg border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
                aria-label="Search books"
              />
            </div>
          </div>

          <section
            className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm"
            aria-label="Books catalog"
          >
            <div className="min-h-0 flex-1 overflow-auto">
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
          </section>

          {store.lines.length > 0 && (
            <footer className="mt-4 rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm">
              {submitError && (
                <p
                  className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                  role="alert"
                >
                  {submitError}
                </p>
              )}
              <input
                type="text"
                value={store.notes}
                onChange={(e) => store.setNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="mb-3 w-full rounded-lg border border-gray-200/80 bg-gray-50/50 px-3 py-2 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
                aria-label="Distribution notes"
              />
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {submitting ? (
                  <div
                    className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"
                    aria-hidden
                  />
                ) : store.stockSource === "TEMPLE" ? (
                  <>
                    <Send size={18} aria-hidden />
                    Submit for Approval
                  </>
                ) : (
                  <>
                    <Save size={18} aria-hidden />
                    Save Distribution
                  </>
                )}
              </button>
            </footer>
          )}
        </main>
      </div>

      {toast && (
        <div
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-primary/20 bg-primary px-4 py-3 text-sm font-medium text-white shadow-lg md:bottom-6"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
