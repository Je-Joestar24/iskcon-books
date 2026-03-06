import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { inventoryApi, INVENTORY_PAGE_LIMIT } from "../services/api";
import type { InventorySummary } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import type { InventoryItem } from "../types/inventory";
import { InventoryPageHeader } from "../components/Inventory/InventoryPageHeader";
import { InventoryCounts } from "../components/Inventory/InventoryCounts";
import { InventoryHeader } from "../components/Inventory/InventoryHeader";
import { InventoryTable } from "../components/Inventory/InventoryTable";
import { InventoryPagination } from "../components/Inventory/InventoryPagination";
import type { InventoryPaginationInfo } from "../components/Inventory/InventoryPagination";
import { InventoryAddModal } from "../components/Inventory/InventoryAddModal";
import { InventoryEditModal } from "../components/Inventory/InventoryEditModal";

const DEFAULT_SUMMARY: InventorySummary = {
  totalStock: 0,
  outOfStock: 0,
  lowStock: 0,
};

export default function InventoryPage() {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [summary, setSummary] = useState<InventorySummary>(DEFAULT_SUMMARY);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<InventoryPaginationInfo>({
    page: 1,
    limit: INVENTORY_PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const res = await inventoryApi.getSummary();
      if (res.data) setSummary(res.data);
    } catch {
      // non-critical
    }
  }, []);

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      setListError(null);
      const res = await inventoryApi.list({
        page,
        limit: INVENTORY_PAGE_LIMIT,
        search: search.trim() || undefined,
      });
      setItems(res.data ?? []);
      const p = res.pagination;
      setPagination({
        page: p?.page ?? page,
        limit: p?.limit ?? INVENTORY_PAGE_LIMIT,
        total: p?.total ?? 0,
        totalPages: p?.totalPages ?? 1,
      });
    } catch (err: unknown) {
      setListError(err instanceof Error ? err.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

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

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const submitAdjust = useCallback(
    async (bookId: string, quantity: number, notes: string) => {
      await inventoryApi.adjust(bookId, quantity, notes);
    },
    []
  );

  const handleAdjustSuccess = useCallback(() => {
    loadList();
    loadSummary();
  }, [loadList, loadSummary]);

  if (listError) {
    return (
      <div className="min-h-0 bg-gray-50/40 p-4 sm:p-6">
        <InventoryPageHeader />
        <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900">Couldn’t load inventory</p>
              <p className="mt-1 text-sm text-gray-600">{listError}</p>
            </div>
            <button
              type="button"
              onClick={() => { setListError(null); loadList(); }}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <RefreshCw size={16} aria-hidden />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 bg-gray-50/40 p-4 sm:p-6">
      <InventoryPageHeader />
      <section aria-label="Inventory summary" className="mb-4 sm:mb-6">
        <InventoryCounts summary={summary} loading={loading} />
      </section>

      <div className="mb-4 sm:mb-6">
        <InventoryHeader
          search={search}
          onSearchChange={handleSearchChange}
          onAddClick={() => setAddModalOpen(true)}
          canEdit={canEdit}
        />
      </div>

      <section
        className="overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm"
        aria-label="Inventory list"
      >
        <InventoryTable
          items={items}
          loading={loading}
          canEdit={canEdit}
          onEdit={setEditItem}
        />
        <InventoryPagination
          pagination={pagination}
          onPageChange={handlePageChange}
          disabled={loading}
        />
      </section>

      <InventoryAddModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={handleAdjustSuccess}
        submitAdjust={submitAdjust}
      />
      <InventoryEditModal
        isOpen={editItem !== null}
        item={editItem}
        onClose={() => setEditItem(null)}
        onSuccess={handleAdjustSuccess}
        submitAdjust={submitAdjust}
      />
    </div>
  );
}
