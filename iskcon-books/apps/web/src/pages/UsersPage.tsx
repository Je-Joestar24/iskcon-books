import { useState, useEffect, useCallback } from "react";
import { Search, Shield, ChevronLeft, ChevronRight } from "lucide-react";
import { usersApi } from "../services/api";
import { useAuthStore } from "../stores/authStore";

interface UserItem {
  id: string;
  identifier: string;
  name: string;
  role: string;
  status: string;
  createdAt: string;
}

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: "bg-red-100 text-danger",
  ADMIN: "bg-blue-100 text-blue-700",
  COORDINATOR: "bg-amber-100 text-amber-700",
  VOLUNTEER: "bg-green-100 text-green-700",
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  PENDING: "bg-amber-100 text-amber-700",
  SUSPENDED: "bg-red-100 text-danger",
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const currentUser = useAuthStore((s) => s.user);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = { page: String(page) };
      if (search) params.search = search;
      const res = await usersApi.list(params);
      setUsers(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await usersApi.updateRole(userId, newRole);
      showToast("Role updated");
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleStatusChange = async (userId: string, newStatus: string) => {
    try {
      await usersApi.updateStatus(userId, newStatus);
      showToast("Status updated");
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="p-4">
      <h1 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">Manage Users</h1>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by name or identifier..."
          className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
        />
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-gray-200 md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left">
                  <th className="px-4 py-3 font-medium text-gray-600">Name</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Identifier</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Role</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Joined</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{u.name}</td>
                    <td className="px-4 py-3 text-gray-500">@{u.identifier}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        disabled={u.id === currentUser?.id}
                        className="rounded border border-gray-200 px-2 py-1 text-xs outline-none focus:border-primary disabled:opacity-50"
                      >
                        <option value="VOLUNTEER">Volunteer</option>
                        <option value="COORDINATOR">Coordinator</option>
                        <option value="ADMIN">Admin</option>
                        {currentUser?.role === "SUPER_ADMIN" && <option value="SUPER_ADMIN">Super Admin</option>}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.status}
                        onChange={(e) => handleStatusChange(u.id, e.target.value)}
                        disabled={u.id === currentUser?.id}
                        className="rounded border border-gray-200 px-2 py-1 text-xs outline-none focus:border-primary disabled:opacity-50"
                      >
                        <option value="PENDING">Pending</option>
                        <option value="ACTIVE">Active</option>
                        <option value="SUSPENDED">Suspended</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-2 md:hidden">
            {users.map((u) => (
              <div key={u.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{u.name}</p>
                    <p className="text-xs text-gray-400">@{u.identifier}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_COLORS[u.status]}`}>
                    {u.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-500">Role:</label>
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    disabled={u.id === currentUser?.id}
                    className="flex-1 rounded border border-gray-200 px-2 py-1.5 text-xs outline-none focus:border-primary disabled:opacity-50"
                  >
                    <option value="VOLUNTEER">Volunteer</option>
                    <option value="COORDINATOR">Coordinator</option>
                    <option value="ADMIN">Admin</option>
                    {currentUser?.role === "SUPER_ADMIN" && <option value="SUPER_ADMIN">Super Admin</option>}
                  </select>
                  <label className="text-xs text-gray-500">Status:</label>
                  <select
                    value={u.status}
                    onChange={(e) => handleStatusChange(u.id, e.target.value)}
                    disabled={u.id === currentUser?.id}
                    className="flex-1 rounded border border-gray-200 px-2 py-1.5 text-xs outline-none focus:border-primary disabled:opacity-50"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-30">
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm text-white shadow-lg md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
