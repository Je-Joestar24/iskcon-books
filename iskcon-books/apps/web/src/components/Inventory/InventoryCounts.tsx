import { Package, PackageX, AlertTriangle } from "lucide-react";
import type { InventorySummary } from "../../services/api";

interface InventoryCountsProps {
  summary: InventorySummary;
  loading?: boolean;
}

const formatCount = (n: number, loading: boolean) =>
  loading ? "—" : new Intl.NumberFormat(undefined).format(Math.max(0, n));

export function InventoryCounts({ summary, loading = false }: InventoryCountsProps) {
  return (
    <section
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      role="region"
      aria-label="Inventory summary"
    >
      <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Package size={20} aria-hidden />
          </div>
          <p
            className="text-2xl font-bold tabular-nums text-primary"
            aria-live="polite"
          >
            {formatCount(summary.totalStock, loading)}
          </p>
        </div>
        <p className="mt-2 text-xs font-medium text-gray-500">Total Stock</p>
      </div>

      <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 ring-1 ring-gray-200/80">
            <PackageX size={20} aria-hidden />
          </div>
          <p
            className="text-2xl font-bold tabular-nums text-gray-900"
            aria-live="polite"
          >
            {formatCount(summary.outOfStock, loading)}
          </p>
        </div>
        <p className="mt-2 text-xs font-medium text-gray-500">Out of Stock</p>
      </div>

      <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 ring-1 ring-gray-200/80">
            <AlertTriangle size={20} aria-hidden />
          </div>
          <p
            className="text-2xl font-bold tabular-nums text-gray-900"
            aria-live="polite"
          >
            {formatCount(summary.lowStock, loading)}
          </p>
        </div>
        <p className="mt-2 text-xs font-medium text-gray-500">Low Stock</p>
      </div>
    </section>
  );
}
