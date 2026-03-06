import { BarChart3, RefreshCw } from "lucide-react";

export function ReportsHeader({
  title = "Reports",
  subtitle = "Distribution summary and composition across time periods.",
  lastUpdatedAt,
  onRefresh,
  refreshDisabled,
}: {
  title?: string;
  subtitle?: string;
  lastUpdatedAt?: Date | null;
  onRefresh: () => void;
  refreshDisabled?: boolean;
}) {
  return (
    <header className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <BarChart3 size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-gray-900 md:text-2xl">{title}</h1>
            <p className="mt-0.5 text-sm text-gray-600">{subtitle}</p>
          </div>
        </div>
        {lastUpdatedAt ? (
          <p className="mt-2 text-xs text-gray-500" aria-live="polite">
            Updated {lastUpdatedAt.toLocaleString()}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshDisabled}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
      </div>
    </header>
  );
}

