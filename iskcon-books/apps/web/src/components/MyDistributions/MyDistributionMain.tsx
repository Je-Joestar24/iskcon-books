import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { distributionsApi } from "../../services/api";
import { MyDistributionsHeader } from "./MyDistributionsHeader";
import { MyDistributionsFilters } from "./MyDistributionsFilters";
import {
  MyDistributionsPagination,
  type MyDistributionsPaginationInfo,
} from "./MyDistributionsPagination";
import {
  MyDistributionsTable,
  type MyDistributionRow,
} from "./MyDistributionsTable";

interface MyDistributionsSummary {
  totalBatches: number;
  totalBooks: number;
  approvedBatches: number;
  pendingBatches: number;
  rejectedBatches: number;
  templeBooks: number;
  personalBooks: number;
  paidBooks: number;
  freeBooks: number;
  totalPaidAmount: number;
}

const DEFAULT_SUMMARY: MyDistributionsSummary = {
  totalBatches: 0,
  totalBooks: 0,
  approvedBatches: 0,
  pendingBatches: 0,
  rejectedBatches: 0,
  templeBooks: 0,
  personalBooks: 0,
  paidBooks: 0,
  freeBooks: 0,
  totalPaidAmount: 0,
};

export function MyDistributionMain() {
  const [rows, setRows] = useState<MyDistributionRow[]>([]);
  const [summary, setSummary] =
    useState<MyDistributionsSummary>(DEFAULT_SUMMARY);
  const [pagination, setPagination] = useState<MyDistributionsPaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [stockSource, setStockSource] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      setListError(null);
      const params: Record<string, string> = {
        page: String(page),
        limit: String(pagination.limit),
      };
      if (status) params.status = status;
      if (stockSource) params.stockSource = stockSource;
      if (paymentType) params.paymentType = paymentType;

      const res = await distributionsApi.myList(params);
      setRows((res as any).data ?? []);
      const p = (res as any).pagination;
      if (p) {
        setPagination({
          page: p.page ?? page,
          limit: p.limit ?? pagination.limit,
          total: p.total ?? 0,
          totalPages: p.totalPages ?? 0,
        });
      }
    } catch (err: unknown) {
      setListError(
        err instanceof Error ? err.message : "Failed to load distributions"
      );
    } finally {
      setLoading(false);
    }
  }, [page, pagination.limit, status, stockSource, paymentType]);

  const loadSummary = useCallback(async () => {
    try {
      setSummaryLoading(true);
      setSummaryError(null);
      const res = await distributionsApi.mySummary();
      setSummary((res as any).data ?? DEFAULT_SUMMARY);
    } catch (err: unknown) {
      setSummaryError(
        err instanceof Error ? err.message : "Failed to load summary"
      );
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    setPagination((prev) => ({ ...prev, page: newPage }));
  }, []);

  const handleStatusChange = useCallback((value: string) => {
    setStatus(value);
    setPage(1);
  }, []);

  const handleSourceChange = useCallback((value: string) => {
    setStockSource(value);
    setPage(1);
  }, []);

  const handlePaymentTypeChange = useCallback((value: string) => {
    setPaymentType(value);
    setPage(1);
  }, []);

  return (
    <div className="min-h-0 bg-gray-50/40 p-4 sm:p-6">
      <MyDistributionsHeader
        totalBatches={summary.totalBatches}
        totalBooks={summary.totalBooks}
        approvedBatches={summary.approvedBatches}
        pendingBatches={summary.pendingBatches}
        rejectedBatches={summary.rejectedBatches}
      />

      {summaryError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {summaryError}
        </div>
      )}

      <MyDistributionsFilters
        status={status}
        stockSource={stockSource}
        paymentType={paymentType}
        onStatusChange={handleStatusChange}
        onStockSourceChange={handleSourceChange}
        onPaymentTypeChange={handlePaymentTypeChange}
      />

      {listError ? (
        <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Couldn’t load distributions
              </p>
              <p className="mt-1 text-sm text-gray-600">{listError}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setListError(null);
                loadList();
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <RefreshCw size={16} aria-hidden />
              Retry
            </button>
          </div>
        </div>
      ) : (
        <section
          className="mt-2 flex min-h-[40vh] flex-col overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm"
          aria-label="My distributions"
        >
          <div className="min-h-0 flex-1 overflow-auto">
            <MyDistributionsTable rows={rows} loading={loading || summaryLoading} />
          </div>
          <MyDistributionsPagination
            pagination={pagination}
            onPageChange={handlePageChange}
            disabled={loading}
          />
        </section>
      )}
    </div>
  );
}

