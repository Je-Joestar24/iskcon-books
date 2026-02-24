import { useState, useEffect, useCallback } from "react";
import { inventoryApi, INVENTORY_PAGE_LIMIT } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import { InventoryCounts } from "../components/Inventory/InventoryCounts";
import { InventoryHeader } from "../components/Inventory/InventoryHeader";
import { InventoryTable } from "../components/Inventory/InventoryTable";
import type { InventoryItem } from "../components/Inventory/InventoryTable";
import { InventoryPagination } from "../components/Inventory/InventoryPagination";
import type { InventoryPaginationInfo } from "../components/Inventory/InventoryPagination";
import { InventoryAddModal } from "../components/Inventory/InventoryAddModal";
import { InventoryEditModal } from "../components/Inventory/InventoryEditModal";

export default function InventoryPage() {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [summary, setSummary] = useState({
    totalStock: 0,
    outOfStock: 0,
    lowStock: 0,
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<InventoryPaginationInfo>({
    page: 1,
    limit: INVENTORY_PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const res = await inventoryApi.getSummary();
      if (res.data) setSummary(res.data);
    } catch {
      // ignore; summary is non-critical
    }
  }, []);

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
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
      alert(err instanceof Error ? err.message : "Failed to load inventory");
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

  return (
    <div className="p-4">
      <h1 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">
        Temple Inventory
      </h1>

      <InventoryCounts summary={summary} loading={loading} />

      <div className="mb-4">
        <InventoryHeader
          search={search}
          onSearchChange={handleSearchChange}
          onAddClick={() => setAddModalOpen(true)}
          canEdit={canEdit}
        />
      </div>

      <InventoryTable
        items={items}
        loading={loading}
        canEdit={canEdit}
        onEdit={setEditItem}
      />

      <div className="rounded-b-xl bg-white shadow-sm ring-1 ring-gray-200 ring-t-0">
        <InventoryPagination
          pagination={pagination}
          onPageChange={handlePageChange}
          disabled={loading}
        />
      </div>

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
