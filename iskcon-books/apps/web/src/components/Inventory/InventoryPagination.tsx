import { ChevronLeft, ChevronRight } from "lucide-react";

export interface InventoryPaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface InventoryPaginationProps {
  pagination: InventoryPaginationInfo;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function InventoryPagination({
  pagination,
  onPageChange,
  disabled = false,
}: InventoryPaginationProps) {
  const { page, limit, total, totalPages } = pagination;
  const hasPrev = page > 1;
  const hasNext = page < totalPages;
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  if (totalPages <= 1 && total <= limit) {
    return (
      <div
        className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 text-sm text-gray-600"
        role="navigation"
        aria-label="Pagination summary"
      >
        <span>
          {total === 0
            ? "No items"
            : `Showing ${total} ${total === 1 ? "item" : "items"}`}
        </span>
      </div>
    );
  }

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-4 py-3"
      role="navigation"
      aria-label="Inventory pagination"
    >
      <p className="text-sm text-gray-600">
        Showing{" "}
        <span className="font-medium text-gray-900">{start}</span>
        {" – "}
        <span className="font-medium text-gray-900">{end}</span>
        {" of "}
        <span className="font-medium text-gray-900">{total}</span>
        {" items"}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPrev || disabled}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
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
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={18} aria-hidden />
        </button>
      </div>
    </nav>
  );
}
