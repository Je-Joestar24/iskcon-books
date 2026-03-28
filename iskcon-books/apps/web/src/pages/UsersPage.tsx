import { useState, useEffect, useCallback } from "react";
import { usersApi, USERS_PAGE_LIMIT } from "../services/api";
import type { UserListItem, UserDetail } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import { useUsersStore } from "../stores/usersStore";
import { UsersHeader } from "../components/Users/UsersHeader";
import { UsersTable } from "../components/Users/UsersTable";
import { UsersPagination } from "../components/Users/UsersPagination";
import type { UsersPaginationInfo } from "../components/Users/UsersPagination";
import { UsersAddModal } from "../components/Users/UsersAddModal";
import { UsersEditModal } from "../components/Users/UsersEditModal";
import { UsersViewModal } from "../components/Users/UsersViewModal";

export default function UsersPage() {
  const user = useAuthStore((s) => s.user);
  const toast = useUsersStore((s) => s.toast);
  const showToast = useUsersStore((s) => s.showToast);

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [users, setUsers] = useState<UserListItem[]>([]);
  const [pagination, setPagination] = useState<UsersPaginationInfo>({
    page: 1,
    limit: USERS_PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserListItem | null>(null);
  const [viewUser, setViewUser] = useState<UserDetail | null>(null);

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string | number> = {
        page: pagination.page,
        limit: USERS_PAGE_LIMIT,
      };
      if (search.trim()) params.search = search.trim();
      const res = await usersApi.list(params);
      setUsers(res.data ?? []);
      const p = res.pagination;
      setPagination((prev) => ({
        ...prev,
        page: p?.page ?? prev.page,
        limit: p?.limit ?? USERS_PAGE_LIMIT,
        total: p?.total ?? 0,
        totalPages: p?.totalPages ?? 1,
      }));
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [pagination.page, search]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const handlePageChange = useCallback((newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const handleRoleChange = useCallback(
    async (userId: string, role: string) => {
      try {
        await usersApi.updateRole(userId, role);
        showToast("Role updated");
        loadList();
      } catch (err: unknown) {
        showToast(err instanceof Error ? err.message : "Failed to update role");
      }
    },
    [loadList, showToast]
  );

  const handleStatusChange = useCallback(
    async (userId: string, status: string) => {
      try {
        await usersApi.updateStatus(userId, status);
        showToast("Status updated");
        loadList();
      } catch (err: unknown) {
        showToast(err instanceof Error ? err.message : "Failed to update status");
      }
    },
    [loadList, showToast]
  );

  const handleView = useCallback(async (u: UserListItem) => {
    try {
      const res = await usersApi.getById(u.id);
      if (res.data) setViewUser(res.data);
    } catch {
      showToast("Failed to load user details");
    }
  }, [showToast]);

  const handleAddSuccess = useCallback(() => {
    showToast("User created");
    loadList();
  }, [loadList, showToast]);

  const handleEditSuccess = useCallback(() => {
    showToast("User updated");
    loadList();
    setEditUser(null);
  }, [loadList, showToast]);

  const handleCreateUser = useCallback(
    async (data: {
      identifier: string;
      email: string;
      password: string;
      name: string;
      role: string;
      status: string;
    }) => {
      await usersApi.create(data);
    },
    []
  );

  const handleUpdateUser = useCallback(
    async (id: string, data: { name?: string; identifier?: string; email?: string }) => {
      await usersApi.update(id, data);
    },
    []
  );

  return (
    <div className="p-4">
      <h1 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">
        Manage Users
      </h1>

      <div className="mb-4">
        <UsersHeader
          search={search}
          onSearchChange={handleSearchChange}
          onAddClick={() => setAddModalOpen(true)}
          canAdd={isSuperAdmin}
        />
      </div>

      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
        <UsersTable
          users={users}
          loading={loading}
          currentUserId={user?.id}
          currentUserRole={user?.role}
          canEditDetails={isSuperAdmin}
          onRoleChange={handleRoleChange}
          onStatusChange={handleStatusChange}
          onView={handleView}
          onEditDetails={setEditUser}
        />
        <UsersPagination
          pagination={pagination}
          onPageChange={handlePageChange}
          disabled={loading}
        />
      </div>

      <UsersAddModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={handleAddSuccess}
        onSubmit={handleCreateUser}
      />

      <UsersEditModal
        isOpen={editUser !== null}
        user={editUser}
        onClose={() => setEditUser(null)}
        onSuccess={handleEditSuccess}
        onSubmit={handleUpdateUser}
      />

      <UsersViewModal
        isOpen={viewUser !== null}
        user={viewUser}
        onClose={() => setViewUser(null)}
        onEdit={(u) => {
          setViewUser(null);
          setEditUser(u);
        }}
        canEdit={isSuperAdmin}
      />

      {toast && (
        <div
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm text-white shadow-lg md:bottom-6"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
