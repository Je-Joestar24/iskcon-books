import { Warehouse } from "lucide-react";

export function InventoryPageHeader({
  title = "Temple Inventory",
  subtitle = "View and manage stock levels.",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-4 sm:mb-6">
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15"
          aria-hidden
        >
          <Warehouse size={20} />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-gray-900 md:text-2xl">
            {title}
          </h1>
          <p className="mt-0.5 text-sm text-gray-600">{subtitle}</p>
        </div>
      </div>
    </header>
  );
}
