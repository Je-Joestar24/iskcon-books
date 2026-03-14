import { ChevronLeft, ChevronRight } from "lucide-react";

export interface MyDistributionsPaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface MyDistributionsPaginationProps {
  pagination: MyDistributionsPaginationInfo;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function MyDistributionsPagination({
  pagination,
  onPageChange,
  disabled = false,
}: MyDistributionsPaginationProps) {
  const { page, limit, total, totalPages } = pagination;
  const hasPrev = page > 1;
  const hasNext = page < totalPages;
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200/80 bg-white px-4 py-3"
      role="navigation"
      aria-label="My distributions pagination"
    >
      <p className="text-sm text-gray-600" aria-live="polite">
        {total === 0 ? (
          "No distributions"
        ) : (
          <>
            Showing{" "}
            <span className="font-semibold text-gray-900">{start}</span>
            {" – "}
            <span className="font-semibold text-gray-900">{end}</span>
            {" of "}
            <span className="font-semibold text-gray-900">{total}</span>
            {" batches"}
          </>
        )}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={!hasPrev || disabled}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
            aria-label="Previous page"
          >
            <ChevronLeft size={18} aria-hidden />
            <span className="hidden sm:inline">Previous</span>
          </button>
          <span
            className="px-3 py-1.5 text-sm font-medium text-gray-700"
            aria-live="polite"
          >
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={!hasNext || disabled}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
            aria-label="Next page"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      )}
    </nav>
  );
}

