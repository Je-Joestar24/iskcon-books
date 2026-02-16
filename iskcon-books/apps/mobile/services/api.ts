import type {
  ApiResponse,
  AuthTokens,
  AuthUser,
  PaginatedResponse,
} from "@iskcon/shared";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000/api";

let accessToken: string | null = null;
let refreshToken: string | null = null;
let onTokenRefreshFailed: (() => void) | null = null;

export function setTokens(access: string, refresh: string) {
  accessToken = access;
  refreshToken = refresh;
}

export function clearTokens() {
  accessToken = null;
  refreshToken = null;
}

export function setOnTokenRefreshFailed(callback: () => void) {
  onTokenRefreshFailed = callback;
}

async function refreshAccessToken(): Promise<boolean> {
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
      accessToken = data.data.accessToken;
      refreshToken = data.data.refreshToken;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  let res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && refreshToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      headers["Authorization"] = `Bearer ${accessToken}`;
      res = await fetch(`${API_URL}${path}`, {
        ...options,
        headers,
      });
    } else {
      onTokenRefreshFailed?.();
      throw new Error("Session expired. Please log in again.");
    }
  }

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || data.message || "Request failed");
  }

  return data;
}

// Auth
export const authApi = {
  login: (identifier: string, password: string) =>
    apiFetch<ApiResponse<{ accessToken: string; refreshToken: string; user: AuthUser }>>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      }
    ),

  register: (identifier: string, password: string, name: string) =>
    apiFetch<ApiResponse<AuthUser>>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ identifier, password, name }),
    }),

  profile: () => apiFetch<ApiResponse<AuthUser>>("/auth/profile"),
};

// Books
export const booksApi = {
  list: (params?: { search?: string; size?: string }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return apiFetch<PaginatedResponse<any>>(`/books${qs ? `?${qs}` : ""}`);
  },
  getById: (id: string) => apiFetch<ApiResponse<any>>(`/books/${id}`),
  create: (data: any) =>
    apiFetch<ApiResponse<any>>("/books", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: string, data: any) =>
    apiFetch<ApiResponse<any>>(`/books/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  setPrice: (id: string, price: number) =>
    apiFetch<ApiResponse<any>>(`/books/${id}/price`, {
      method: "POST",
      body: JSON.stringify({ price }),
    }),
};

// Distributions
export const distributionsApi = {
  list: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<PaginatedResponse<any>>(
      `/distributions${qs ? `?${qs}` : ""}`
    );
  },
  getById: (id: string) =>
    apiFetch<ApiResponse<any>>(`/distributions/${id}`),
  create: (data: any) =>
    apiFetch<ApiResponse<any>>("/distributions", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  submit: (id: string) =>
    apiFetch<ApiResponse<any>>(`/distributions/${id}/submit`, {
      method: "POST",
    }),
  approve: (id: string) =>
    apiFetch<ApiResponse<any>>(`/distributions/${id}/approve`, {
      method: "POST",
    }),
  reject: (id: string, reason?: string) =>
    apiFetch<ApiResponse<any>>(`/distributions/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};

// Inventory
export const inventoryApi = {
  list: () => apiFetch<ApiResponse<any[]>>("/inventory"),
  getBookStock: (bookId: string) =>
    apiFetch<ApiResponse<any>>(`/inventory/${bookId}`),
  adjust: (bookId: string, quantity: number, notes: string) =>
    apiFetch<ApiResponse<any>>("/inventory/adjust", {
      method: "POST",
      body: JSON.stringify({ bookId, quantity, notes }),
    }),
};

// Ledger
export const ledgerApi = {
  getBalance: (userId: string) =>
    apiFetch<ApiResponse<any>>(`/ledger/balance/${userId}`),
  getAllBalances: () => apiFetch<ApiResponse<any[]>>("/ledger/balances"),
  getEntries: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<PaginatedResponse<any>>(
      `/ledger/entries${qs ? `?${qs}` : ""}`
    );
  },
  recordPayment: (userId: string, amount: number, description?: string) =>
    apiFetch<ApiResponse<any>>("/ledger/payment", {
      method: "POST",
      body: JSON.stringify({ userId, amount, description }),
    }),
};

// Reports
export const reportsApi = {
  summary: () => apiFetch<ApiResponse<any>>("/reports/summary"),
  distributionTotals: (startDate: string, endDate: string) =>
    apiFetch<ApiResponse<any>>(
      `/reports/distribution-totals?startDate=${startDate}&endDate=${endDate}`
    ),
  inventory: () => apiFetch<ApiResponse<any[]>>("/reports/inventory"),
};

// Audit
export const auditApi = {
  list: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<PaginatedResponse<any>>(
      `/audit-events${qs ? `?${qs}` : ""}`
    );
  },
};

// Users
export const usersApi = {
  list: (params?: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<PaginatedResponse<any>>(`/users${qs ? `?${qs}` : ""}`);
  },
  updateRole: (id: string, role: string) =>
    apiFetch<ApiResponse<any>>(`/users/${id}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),
  updateStatus: (id: string, status: string) =>
    apiFetch<ApiResponse<any>>(`/users/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};
