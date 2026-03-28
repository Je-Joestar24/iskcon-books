import { Eye, Pencil } from "lucide-react";
import type { UserListItem } from "../../services/api";

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: "bg-red-100 text-red-800",
  ADMIN: "bg-blue-100 text-blue-800",
  COORDINATOR: "bg-amber-100 text-amber-800",
  VOLUNTEER: "bg-green-100 text-green-800",
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  PENDING: "bg-amber-100 text-amber-700",
  SUSPENDED: "bg-red-100 text-red-700",
};

interface UsersTableProps {
  users: UserListItem[];
  loading: boolean;
  currentUserId: string | undefined;
  currentUserRole: string | undefined;
  canEditDetails: boolean;
  onRoleChange: (userId: string, role: string) => void;
  onStatusChange: (userId: string, status: string) => void;
  onView: (user: UserListItem) => void;
  onEditDetails: (user: UserListItem) => void;
}

export function UsersTable({
  users,
  loading,
  currentUserId,
  currentUserRole,
  canEditDetails,
  onRoleChange,
  onStatusChange,
  onView,
  onEditDetails,
}: UsersTableProps) {
  if (loading) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-16"
        role="status"
        aria-label="Loading users"
      >
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-gray-500">Loading users…</p>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="py-16 text-center" role="status">
        <p className="text-gray-500">No users found.</p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
      <div className="overflow-x-auto">
        <table
          className="w-full min-w-[760px] border-collapse"
          role="table"
          aria-label="Users list"
        >
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50/80">
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Name
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Identifier
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Email
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Role
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Joined
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              const roleClass = ROLE_COLORS[u.role] ?? "bg-gray-100 text-gray-700";
              const statusClass = STATUS_COLORS[u.status] ?? "bg-gray-100 text-gray-600";
              return (
                <tr key={u.id} className="transition-colors hover:bg-gray-50/80">
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900">{u.name}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">@{u.identifier}</td>
                  <td className="max-w-[200px] truncate px-4 py-3 text-sm text-gray-600" title={u.email}>
                    {u.email ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => onRoleChange(u.id, e.target.value)}
                      disabled={isSelf}
                      className={`rounded-md border-0 py-1 pr-7 text-xs font-medium focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 ${roleClass}`}
                      aria-label={`Role for ${u.name}`}
                    >
                      <option value="VOLUNTEER">Volunteer</option>
                      <option value="COORDINATOR">Coordinator</option>
                      <option value="ADMIN">Admin</option>
                      {currentUserRole === "SUPER_ADMIN" && (
                        <option value="SUPER_ADMIN">Super Admin</option>
                      )}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.status}
                      onChange={(e) => onStatusChange(u.id, e.target.value)}
                      disabled={isSelf}
                      className={`rounded-md border-0 py-1 pr-8 text-xs font-medium focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 ${statusClass}`}
                      aria-label={`Status for ${u.name}`}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="ACTIVE">Active</option>
                      <option value="SUSPENDED">Suspended</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onView(u)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                        aria-label={`View details for ${u.name}`}
                      >
                        <Eye size={14} aria-hidden />
                        View
                      </button>
                      {canEditDetails && (
                        <button
                          type="button"
                          onClick={() => onEditDetails(u)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                          aria-label={`Edit details for ${u.name}`}
                        >
                          <Pencil size={14} aria-hidden />
                          Edit
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {users.map((u) => {
          const isSelf = u.id === currentUserId;
          const roleClass = ROLE_COLORS[u.role] ?? "bg-gray-100 text-gray-700";
          const statusClass = STATUS_COLORS[u.status] ?? "bg-gray-100 text-gray-600";
          return (
            <div
              key={u.id}
              className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-200"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-gray-900">{u.name}</p>
                  <p className="text-sm text-gray-500">@{u.identifier}</p>
                  {u.email && (
                    <p className="truncate text-xs text-gray-400" title={u.email}>
                      {u.email}
                    </p>
                  )}
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${statusClass}`}>
                  {u.status}
                </span>
              </div>
              <div className="mb-3 flex flex-wrap gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${roleClass}`}>
                  {u.role.replace("_", " ")}
                </span>
                <span className="text-xs text-gray-400">
                  Joined {new Date(u.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <label className="w-16 shrink-0 text-xs text-gray-500">Role</label>
                  <select
                    value={u.role}
                    onChange={(e) => onRoleChange(u.id, e.target.value)}
                    disabled={isSelf}
                    className={`min-w-0 flex-1 rounded-md border-0 py-1 pr-6 text-xs font-medium focus:ring-2 focus:ring-primary/20 disabled:opacity-60 ${roleClass}`}
                  >
                    <option value="VOLUNTEER">Volunteer</option>
                    <option value="COORDINATOR">Coordinator</option>
                    <option value="ADMIN">Admin</option>
                    {currentUserRole === "SUPER_ADMIN" && (
                      <option value="SUPER_ADMIN">Super Admin</option>
                    )}
                  </select>
                </div>
                <div className="flex gap-2">
                  <label className="w-16 shrink-0 text-xs text-gray-500">Status</label>
                  <select
                    value={u.status}
                    onChange={(e) => onStatusChange(u.id, e.target.value)}
                    disabled={isSelf}
                    className={`min-w-0 flex-1 rounded-md border-0 py-1 pr-6 text-xs font-medium focus:ring-2 focus:ring-primary/20 disabled:opacity-60 ${statusClass}`}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                </div>
              </div>
              <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => onView(u)}
                  className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  View
                </button>
                {canEditDetails && (
                  <button
                    type="button"
                    onClick={() => onEditDetails(u)}
                    className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Edit
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
