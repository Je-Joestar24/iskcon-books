import { useState, useEffect, useCallback } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { auditApi } from "../services/api";

interface AuditEvent {
  id: string;
  actorId: string | null;
  actor: { name: string; identifier: string } | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

const ACTION_COLORS: Record<string, string> = {
  DISTRIBUTION_APPROVED: "bg-green-100 text-green-700",
  DISTRIBUTION_REJECTED: "bg-red-100 text-danger",
  DISTRIBUTION_CREATED: "bg-blue-100 text-blue-700",
  DISTRIBUTION_SUBMITTED: "bg-amber-100 text-amber-700",
  INVENTORY_ADJUSTED: "bg-purple-100 text-purple-700",
  LEDGER_PAYMENT_RECORDED: "bg-teal-100 text-teal-700",
  USER_ROLE_CHANGED: "bg-orange-100 text-orange-700",
  USER_STATUS_CHANGED: "bg-orange-100 text-orange-700",
};

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = { page: String(page), limit: "30" };
      if (actionFilter) params.action = actionFilter;
      if (entityFilter) params.entityType = entityFilter;
      const res = await auditApi.list(params);
      setEvents(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, entityFilter]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="p-4">
      <h1 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">Audit Log</h1>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-2">
        <select
          value={actionFilter}
          onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary"
        >
          <option value="">All Actions</option>
          <option value="DISTRIBUTION_CREATED">Distribution Created</option>
          <option value="DISTRIBUTION_SUBMITTED">Distribution Submitted</option>
          <option value="DISTRIBUTION_APPROVED">Distribution Approved</option>
          <option value="DISTRIBUTION_REJECTED">Distribution Rejected</option>
          <option value="INVENTORY_ADJUSTED">Inventory Adjusted</option>
          <option value="LEDGER_PAYMENT_RECORDED">Payment Recorded</option>
          <option value="BOOK_CREATED">Book Created</option>
          <option value="BOOK_UPDATED">Book Updated</option>
          <option value="PRICE_CHANGED">Price Changed</option>
          <option value="USER_ROLE_CHANGED">Role Changed</option>
          <option value="USER_STATUS_CHANGED">Status Changed</option>
        </select>
        <select
          value={entityFilter}
          onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary"
        >
          <option value="">All Entities</option>
          <option value="DistributionBatch">Distribution</option>
          <option value="StockMovement">Stock Movement</option>
          <option value="LedgerEntry">Ledger Entry</option>
          <option value="Book">Book</option>
          <option value="User">User</option>
          <option value="PriceRule">Price Rule</option>
          <option value="Allocation">Allocation</option>
        </select>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
      ) : events.length === 0 ? (
        <p className="py-16 text-center text-sm text-gray-400">No audit events found</p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-gray-200 md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left">
                  <th className="px-4 py-3 font-medium text-gray-600">Time</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Actor</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Action</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                      {new Date(ev.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {ev.actor?.name || "System"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${ACTION_COLORS[ev.action] || "bg-gray-100 text-gray-600"}`}>
                        {ev.action.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{ev.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-2 md:hidden">
            {events.map((ev) => (
              <div key={ev.id} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-gray-100">
                <div className="mb-1 flex items-center justify-between">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${ACTION_COLORS[ev.action] || "bg-gray-100 text-gray-600"}`}>
                    {ev.action.replace(/_/g, " ")}
                  </span>
                  <span className="text-[10px] text-gray-400">{new Date(ev.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-700">{ev.summary}</p>
                <p className="mt-1 text-xs text-gray-400">by {ev.actor?.name || "System"}</p>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-30"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-30"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
