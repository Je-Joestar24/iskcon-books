import { X } from "lucide-react";
import type { UserDetail } from "../../services/api";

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

interface UsersViewModalProps {
  isOpen: boolean;
  user: UserDetail | null;
  onClose: () => void;
  onEdit: (user: UserDetail) => void;
  canEdit: boolean;
}

export function UsersViewModal({
  isOpen,
  user,
  onClose,
  onEdit,
  canEdit,
}: UsersViewModalProps) {
  if (!isOpen || !user) return null;

  const roleClass = ROLE_COLORS[user.role] ?? "bg-gray-100 text-gray-700";
  const statusClass = STATUS_COLORS[user.status] ?? "bg-gray-100 text-gray-600";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-user-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 id="view-user-title" className="text-lg font-semibold text-gray-900">
            User Details
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Close modal"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className="space-y-4 p-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Name</p>
            <p className="mt-0.5 text-gray-900">{user.name}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Identifier</p>
            <p className="mt-0.5 font-mono text-gray-900">@{user.identifier}</p>
          </div>
          {user.email && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Email</p>
              <p className="mt-0.5 text-gray-900">{user.email}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Role</p>
              <span className={`mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleClass}`}>
                {user.role.replace("_", " ")}
              </span>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Status</p>
              <span className={`mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClass}`}>
                {user.status}
              </span>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Joined</p>
            <p className="mt-0.5 text-sm text-gray-600">
              {new Date(user.createdAt).toLocaleString()}
            </p>
          </div>
          {user.updatedAt && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Last updated</p>
              <p className="mt-0.5 text-sm text-gray-600">
                {new Date(user.updatedAt).toLocaleString()}
              </p>
            </div>
          )}
          {canEdit && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => { onClose(); onEdit(user); }}
                className="w-full rounded-lg border border-primary bg-white px-4 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                Edit details
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
