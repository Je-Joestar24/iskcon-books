import { useState, useEffect, useCallback } from "react";
import { auditApi } from "../services/api";
import { AuditHeader, type AuditFilters } from "../components/Audit/AuditHeader";
import { AuditTable, type AuditEvent } from "../components/Audit/AuditTable";
import { AuditPagination } from "../components/Audit/AuditPagination";

const AUDIT_PAGE_LIMIT = 10;

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<AuditFilters>({
    search: "",
    action: "",
    entityType: "",
  });
  const [appliedSearch, setAppliedSearch] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {
        page: String(page),
        limit: String(AUDIT_PAGE_LIMIT),
      };
      if (appliedSearch) params.search = appliedSearch;
      if (filters.action) params.action = filters.action;
      if (filters.entityType) params.entityType = filters.entityType;

      const res = await auditApi.list(params);
      setEvents(res.data || []);
      setTotalPages(res.pagination?.totalPages ?? 1);
      setTotal(res.pagination?.total ?? 0);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load audit log";
      alert(message);
    } finally {
      setLoading(false);
    }
  }, [page, appliedSearch, filters.action, filters.entityType]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFiltersChange = useCallback((newFilters: AuditFilters) => {
    setFilters(newFilters);
    setPage(1);
  }, []);

  const handleSearchSubmit = useCallback(() => {
    setAppliedSearch(filters.search.trim());
    setPage(1);
  }, [filters.search]);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  return (
    <div className="min-h-0 p-4 sm:p-6">
      <AuditHeader
        filters={filters}
        onFiltersChange={handleFiltersChange}
        onSearchSubmit={handleSearchSubmit}
        resultCount={events.length}
        total={total}
        loading={loading}
      />

      {loading ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-gray-200/80 bg-white">
          <div
            className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent"
            role="status"
            aria-label="Loading"
          />
        </div>
      ) : events.length === 0 ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-gray-200/80 bg-white py-16 text-center">
          <p className="text-sm text-gray-500">
            {appliedSearch || filters.action || filters.entityType
              ? "No audit events match your filters."
              : "No audit events yet."}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Try changing filters or search.
          </p>
        </div>
      ) : (
        <>
          <AuditTable events={events} />
          <AuditPagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={AUDIT_PAGE_LIMIT}
            onPageChange={handlePageChange}
            disabled={loading}
          />
        </>
      )}
    </div>
  );
}
