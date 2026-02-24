import { Package, AlertTriangle, XCircle } from "lucide-react";

export interface InventorySummary {
  totalStock: number;
  outOfStock: number;
  lowStock: number;
}

interface InventoryCountsProps {
  summary: InventorySummary;
  loading?: boolean;
}

export function InventoryCounts({ summary, loading = false }: InventoryCountsProps) {
  return (
    <div
      className="mb-4 grid grid-cols-3 gap-3"
      role="region"
      aria-label="Inventory summary"
    >
      <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-gray-200">
        <Package
          size={20}
          className="mx-auto mb-1 text-gray-400"
          aria-hidden
        />
        <p
          className="text-2xl font-bold text-gray-900 tabular-nums"
          aria-live="polite"
        >
          {loading ? "—" : summary.totalStock}
        </p>
        <p className="text-xs text-gray-500">Total Stock</p>
      </div>
      <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-gray-200">
        <XCircle
          size={20}
          className="mx-auto mb-1 text-red-600"
          aria-hidden
        />
        <p
          className="text-2xl font-bold text-red-600 tabular-nums"
          aria-live="polite"
        >
          {loading ? "—" : summary.outOfStock}
        </p>
        <p className="text-xs text-gray-500">Out of Stock</p>
      </div>
      <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-gray-200">
        <AlertTriangle
          size={20}
          className="mx-auto mb-1 text-amber-600"
          aria-hidden
        />
        <p
          className="text-2xl font-bold text-amber-600 tabular-nums"
          aria-live="polite"
        >
          {loading ? "—" : summary.lowStock}
        </p>
        <p className="text-xs text-gray-500">Low Stock</p>
      </div>
    </div>
  );
}
