import { Search, Plus } from "lucide-react";

interface InventoryHeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
  onAddClick: () => void;
  canEdit: boolean;
}

export function InventoryHeader({
  search,
  onSearchChange,
  onAddClick,
  canEdit,
}: InventoryHeaderProps) {
  return (
    <div className="rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by book title…"
            className="w-full rounded-lg border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
            aria-label="Search inventory by book title"
          />
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={onAddClick}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/40 focus:ring-offset-2"
            aria-label="Add or adjust stock"
          >
            <Plus size={18} aria-hidden />
            Add / Adjust Stock
          </button>
        )}
      </div>
    </div>
  );
}
