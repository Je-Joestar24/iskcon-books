import { useState, useEffect, useCallback } from "react";
import { Search, Package, AlertTriangle, XCircle } from "lucide-react";
import { inventoryApi } from "../services/api";

interface InventoryItem {
  bookId: string;
  bookTitle: string;
  bookSize: string;
  currentStock: number;
}

const SIZE_COLORS: Record<string, string> = {
  SMALL: "bg-green-100 text-green-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LARGE: "bg-blue-100 text-blue-700",
};

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await inventoryApi.list();
      setItems(res.data || []);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = items.filter((i) => i.bookTitle.toLowerCase().includes(search.toLowerCase()));
  const totalStock = items.reduce((s, i) => s + i.currentStock, 0);
  const outOfStock = items.filter((i) => i.currentStock <= 0).length;
  const lowStock = items.filter((i) => i.currentStock > 0 && i.currentStock <= 10).length;

  const stockColor = (n: number) => (n <= 0 ? "text-danger" : n <= 10 ? "text-warning" : "text-success");

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="p-4">
      <h1 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">Temple Inventory</h1>

      {/* Summary Cards */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-gray-200">
          <Package size={20} className="mx-auto mb-1 text-gray-400" />
          <p className="text-2xl font-bold text-gray-900">{totalStock}</p>
          <p className="text-xs text-gray-500">Total Stock</p>
        </div>
        <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-gray-200">
          <XCircle size={20} className="mx-auto mb-1 text-danger" />
          <p className="text-2xl font-bold text-danger">{outOfStock}</p>
          <p className="text-xs text-gray-500">Out of Stock</p>
        </div>
        <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-gray-200">
          <AlertTriangle size={20} className="mx-auto mb-1 text-warning" />
          <p className="text-2xl font-bold text-warning">{lowStock}</p>
          <p className="text-xs text-gray-500">Low Stock</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search books..."
          className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
        />
      </div>

      {/* Table (desktop) / Cards (mobile) */}
      <div className="hidden md:block overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-left">
              <th className="px-4 py-3 font-medium text-gray-600">Book</th>
              <th className="px-4 py-3 font-medium text-gray-600">Size</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((item) => (
              <tr key={item.bookId} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{item.bookTitle}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${SIZE_COLORS[item.bookSize]}`}>
                    {item.bookSize}
                  </span>
                </td>
                <td className={`px-4 py-3 text-right text-lg font-bold ${stockColor(item.currentStock)}`}>
                  {item.currentStock}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-2 md:hidden">
        {filtered.map((item) => (
          <div key={item.bookId} className="flex items-center justify-between rounded-xl bg-white p-3 shadow-sm ring-1 ring-gray-100">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">{item.bookTitle}</p>
              <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${SIZE_COLORS[item.bookSize]}`}>
                {item.bookSize}
              </span>
            </div>
            <div className="ml-3 text-center">
              <p className={`text-xl font-bold ${stockColor(item.currentStock)}`}>{item.currentStock}</p>
              <p className="text-[10px] text-gray-400">in stock</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
