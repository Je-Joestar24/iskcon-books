import { Search } from "lucide-react";

const ACTION_OPTIONS = [
  { value: "", label: "All actions" },
  { value: "DISTRIBUTION_CREATED", label: "Distribution created" },
  { value: "DISTRIBUTION_SUBMITTED", label: "Distribution submitted" },
  { value: "DISTRIBUTION_APPROVED", label: "Distribution approved" },
  { value: "DISTRIBUTION_REJECTED", label: "Distribution rejected" },
  { value: "INVENTORY_ADJUSTED", label: "Inventory adjusted" },
  { value: "LEDGER_PAYMENT_RECORDED", label: "Payment recorded" },
  { value: "BOOK_CREATED", label: "Book created" },
  { value: "BOOK_UPDATED", label: "Book updated" },
  { value: "PRICE_CHANGED", label: "Price changed" },
  { value: "USER_ROLE_CHANGED", label: "Role changed" },
  { value: "USER_STATUS_CHANGED", label: "Status changed" },
];

const ENTITY_OPTIONS = [
  { value: "", label: "All entities" },
  { value: "DistributionBatch", label: "Distribution" },
  { value: "StockMovement", label: "Stock movement" },
  { value: "LedgerEntry", label: "Ledger entry" },
  { value: "Book", label: "Book" },
  { value: "User", label: "User" },
  { value: "PriceRule", label: "Price rule" },
  { value: "Allocation", label: "Allocation" },
];

export interface AuditFilters {
  search: string;
  action: string;
  entityType: string;
}

interface AuditHeaderProps {
  filters: AuditFilters;
  onFiltersChange: (f: AuditFilters) => void;
  onSearchSubmit: () => void;
  resultCount: number;
  total: number;
  loading?: boolean;
}

export function AuditHeader({
  filters,
  onFiltersChange,
  onSearchSubmit,
  resultCount,
  total,
  loading,
}: AuditHeaderProps) {
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") onSearchSubmit();
  };

  return (
    <header className="mb-6">
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 md:text-3xl">
            Audit log
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {loading
              ? "Loading…"
              : total === 0
                ? "No events"
                : `${resultCount} of ${total} event${total !== 1 ? "s" : ""}`}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm ring-1 ring-gray-200/50 sm:gap-4 sm:p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden
            />
            <input
              type="search"
              value={filters.search}
              onChange={(e) =>
                onFiltersChange({ ...filters, search: e.target.value })
              }
              onKeyDown={handleSearchKeyDown}
              placeholder="Search by summary or actor…"
              className="w-full rounded-lg border border-gray-200 bg-gray-50/80 py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
              aria-label="Search audit events"
            />
          </div>
          <button
            type="button"
            onClick={onSearchSubmit}
            className="shrink-0 rounded-lg border border-primary bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            Search
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filters.action}
            onChange={(e) => {
              onFiltersChange({ ...filters, action: e.target.value });
            }}
            className="rounded-lg border border-gray-200 bg-gray-50/80 px-3 py-2 text-sm text-gray-700 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
            aria-label="Filter by action"
          >
            {ACTION_OPTIONS.map((o) => (
              <option key={o.value || "all"} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            value={filters.entityType}
            onChange={(e) => {
              onFiltersChange({ ...filters, entityType: e.target.value });
            }}
            className="rounded-lg border border-gray-200 bg-gray-50/80 px-3 py-2 text-sm text-gray-700 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
            aria-label="Filter by entity type"
          >
            {ENTITY_OPTIONS.map((o) => (
              <option key={o.value || "all"} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
