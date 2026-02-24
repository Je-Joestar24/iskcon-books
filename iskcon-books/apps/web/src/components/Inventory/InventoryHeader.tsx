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
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex-1">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          aria-hidden
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search books..."
          className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          aria-label="Search inventory by book title"
        />
      </div>
      {canEdit && (
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          aria-label="Add or adjust stock"
        >
          <Plus size={18} aria-hidden />
          Add / Adjust Stock
        </button>
      )}
    </div>
  );
}
