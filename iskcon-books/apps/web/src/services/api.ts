import type { ApiResponse, PaginatedResponse, AuthUser } from "@iskcon/shared";
import type { ReportsSummary } from "../types/reports";

const API_URL = "/api";

let accessToken: string | null = localStorage.getItem("accessToken");
let refreshToken: string | null = localStorage.getItem("refreshToken");
let onTokenRefreshFailed: (() => void) | null = null;

export function setTokens(access: string, refresh: string) {
  accessToken = access;
  refreshToken = refresh;
  localStorage.setItem("accessToken", access);
  localStorage.setItem("refreshToken", refresh);
}

export function clearTokens() {
  accessToken = null;
  refreshToken = null;
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}

export function setOnTokenRefreshFailed(callback: () => void) {
  onTokenRefreshFailed = callback;
}

/** Build login body: email if value looks like an email, else username identifier. */
export function buildLoginPayload(loginId: string, password: string) {
  const trimmed = loginId.trim();
  const body: { password: string; identifier?: string; email?: string } = { password };
  if (trimmed.includes("@")) {
    body.email = trimmed.toLowerCase();
  } else {
    body.identifier = trimmed;
  }
  return body;
}

async function tryRefresh(): Promise<boolean> {
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data.success && data.data) {
      setTokens(data.data.accessToken, data.data.refreshToken);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

  let res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (res.status === 401 && refreshToken) {
    const ok = await tryRefresh();
    if (ok) {
      headers["Authorization"] = `Bearer ${accessToken}`;
      res = await fetch(`${API_URL}${path}`, { ...options, headers });
    } else {
      onTokenRefreshFailed?.();
      throw new Error("Session expired. Please log in again.");
    }
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || "Request failed");
  return data;
}

/* ─── Auth ─── */
export const authApi = {
  login: (loginId: string, password: string) =>
    apiFetch<ApiResponse<{ accessToken: string; refreshToken: string; user: AuthUser }>>(
      "/auth/login",
      { method: "POST", body: JSON.stringify(buildLoginPayload(loginId, password)) }
    ),
  register: (identifier: string, email: string, password: string, name: string) =>
    apiFetch<ApiResponse<AuthUser>>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ identifier, email: email.trim().toLowerCase(), password, name }),
    }),
  profile: () => apiFetch<ApiResponse<AuthUser>>("/auth/profile"),
  updateProfile: (data: { name?: string; identifier?: string; email?: string }) =>
    apiFetch<ApiResponse<AuthUser>>("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiFetch<ApiResponse<{ message: string }>>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

/* ─── Books ─── */
export const DEFAULT_BOOKS_PAGE_SIZE = 10;

export const booksApi = {
  list: (params?: Record<string, string | number>) => {
    const normalized = params
      ? Object.fromEntries(
          Object.entries(params).map(([k, v]) => [k, String(v)])
        )
      : {};
    const qs = Object.keys(normalized).length
      ? "?" + new URLSearchParams(normalized).toString()
      : "";
    return apiFetch<PaginatedResponse<any>>(`/books${qs}`);
  },
  defaultPageSize: DEFAULT_BOOKS_PAGE_SIZE,
  getById: (id: string) => apiFetch<ApiResponse<any>>(`/books/${id}`),
  create: (data: any) =>
    apiFetch<ApiResponse<any>>("/books", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: any) =>
    apiFetch<ApiResponse<any>>(`/books/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  setPrice: (id: string, price: number) =>
    apiFetch<ApiResponse<any>>(`/books/${id}/price`, { method: "POST", body: JSON.stringify({ price }) }),
};

/* ─── Distributions ─── */
export const distributionsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<PaginatedResponse<any>>(`/distributions${qs}`);
  },
  getById: (id: string) => apiFetch<ApiResponse<any>>(`/distributions/${id}`),
  create: (data: any) =>
    apiFetch<ApiResponse<any>>("/distributions", { method: "POST", body: JSON.stringify(data) }),
  submit: (id: string) =>
    apiFetch<ApiResponse<any>>(`/distributions/${id}/submit`, { method: "POST" }),
  approve: (id: string) =>
    apiFetch<ApiResponse<any>>(`/distributions/${id}/approve`, { method: "POST" }),
  reject: (id: string, reason?: string) =>
    apiFetch<ApiResponse<any>>(`/distributions/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  myList: (params?: Record<string, string | number>) => {
    const normalized: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== "") normalized[k] = String(v);
      });
    }
    const qs = Object.keys(normalized).length
      ? "?" + new URLSearchParams(normalized).toString()
      : "";
    return apiFetch<PaginatedResponse<any>>(`/distributions/my${qs}`);
  },
  mySummary: (params?: { from?: string; to?: string }) => {
    const normalized: Record<string, string> = {};
    if (params?.from) normalized.from = params.from;
    if (params?.to) normalized.to = params.to;
    const qs = Object.keys(normalized).length
      ? "?" + new URLSearchParams(normalized).toString()
      : "";
    return apiFetch<ApiResponse<any>>(`/distributions/my/summary${qs}`);
  },
};

/* ─── Inventory ─── */
export const INVENTORY_PAGE_LIMIT = 10;

export interface InventoryListResponse {
  success: boolean;
  data: Array<{ bookId: string; bookTitle: string; bookSize: string; currentStock: number }>;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface InventorySummary {
  totalStock: number;
  outOfStock: number;
  lowStock: number;
}

export const inventoryApi = {
  list: (params: { page: number; limit: number; search?: string }) => {
    const normalized: Record<string, string> = {
      page: String(params.page),
      limit: String(params.limit),
    };
    if (params.search != null && params.search !== "") normalized.search = params.search;
    const qs = "?" + new URLSearchParams(normalized).toString();
    return apiFetch<InventoryListResponse>(`/inventory${qs}`);
  },
  getSummary: () =>
    apiFetch<ApiResponse<InventorySummary>>("/inventory/summary"),
  getBookStock: (bookId: string) => apiFetch<ApiResponse<any>>(`/inventory/${bookId}`),
  adjust: (bookId: string, quantity: number, notes: string) =>
    apiFetch<ApiResponse<any>>("/inventory/adjust", {
      method: "POST",
      body: JSON.stringify({ bookId, quantity, notes }),
    }),
};

/* ─── Ledger ─── */
export const ledgerApi = {
  getBalance: (userId: string) => apiFetch<ApiResponse<any>>(`/ledger/balance/${userId}`),
  getAllBalances: () => apiFetch<ApiResponse<any[]>>("/ledger/balances"),
  getEntries: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<PaginatedResponse<any>>(`/ledger/entries${qs}`);
  },
  recordPayment: (userId: string, amount: number, description?: string) =>
    apiFetch<ApiResponse<any>>("/ledger/payment", {
      method: "POST",
      body: JSON.stringify({ userId, amount, description }),
    }),
};

/* ─── Reports ─── */
export const reportsApi = {
  summary: () => apiFetch<ApiResponse<ReportsSummary>>("/reports/summary"),
  distributionTotals: (startDate: string, endDate: string) =>
    apiFetch<ApiResponse<any>>(`/reports/distribution-totals?startDate=${startDate}&endDate=${endDate}`),
  inventory: () => apiFetch<ApiResponse<any[]>>("/reports/inventory"),
};

/* ─── Audit ─── */
export const auditApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<PaginatedResponse<any>>(`/audit-events${qs}`);
  },
};

/* ─── Users ─── */
export const USERS_PAGE_LIMIT = 10;

export interface UserListItem {
  id: string;
  identifier: string;
  email?: string;
  name: string;
  role: string;
  status: string;
  createdAt: string;
}

export interface UserDetail extends UserListItem {
  updatedAt?: string;
}

export const usersApi = {
  list: (params?: Record<string, string | number>) => {
    const normalized: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== "") normalized[k] = String(v);
      });
    }
    const qs = Object.keys(normalized).length ? "?" + new URLSearchParams(normalized).toString() : "";
    return apiFetch<PaginatedResponse<UserListItem>>(`/users${qs}`);
  },
  getById: (id: string) =>
    apiFetch<ApiResponse<UserDetail>>(`/users/${id}`),
  create: (data: {
    identifier: string;
    email: string;
    password: string;
    name: string;
    role?: string;
    status?: string;
  }) =>
    apiFetch<ApiResponse<UserDetail>>("/users", {
      method: "POST",
      body: JSON.stringify({ ...data, email: data.email.trim().toLowerCase() }),
    }),
  update: (id: string, data: { name?: string; identifier?: string; email?: string }) =>
    apiFetch<ApiResponse<UserDetail>>(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  updateRole: (id: string, role: string) =>
    apiFetch<ApiResponse<any>>(`/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }),
  updateStatus: (id: string, status: string) =>
    apiFetch<ApiResponse<any>>(`/users/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
};
