import { create } from "zustand";
import { authApi, setTokens, clearTokens, setOnTokenRefreshFailed } from "../services/api";
import type { AuthUser } from "@iskcon/shared";

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (loginId: string, password: string) => Promise<void>;
  register: (identifier: string, email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  loadStoredAuth: () => Promise<void>;
  clearError: () => void;
  updateProfile: (data: { name?: string; identifier?: string; email?: string }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => {
  setOnTokenRefreshFailed(() => {
    set({ user: null, isAuthenticated: false });
    clearTokens();
  });

  return {
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,

    login: async (loginId, password) => {
      set({ isLoading: true, error: null });
      try {
        const result = await authApi.login(loginId, password);
        const { accessToken, refreshToken, user } = result.data!;
        setTokens(accessToken, refreshToken);
        localStorage.setItem("user", JSON.stringify(user));
        set({ user, isAuthenticated: true, isLoading: false });
      } catch (error: any) {
        set({ error: error.message || "Login failed", isLoading: false });
        throw error;
      }
    },

    register: async (identifier, email, password, name) => {
      set({ isLoading: true, error: null });
      try {
        await authApi.register(identifier, email, password, name);
        set({ isLoading: false });
      } catch (error: any) {
        set({ error: error.message || "Registration failed", isLoading: false });
        throw error;
      }
    },

    logout: () => {
      clearTokens();
      set({ user: null, isAuthenticated: false, error: null });
    },

    loadStoredAuth: async () => {
      const storedUser = localStorage.getItem("user");
      const storedToken = localStorage.getItem("accessToken");
      if (storedUser && storedToken) {
        const user = JSON.parse(storedUser) as AuthUser;
        set({ user, isAuthenticated: true, isLoading: false });
        try {
          const res = await authApi.profile();
          if (res.data) {
            set({ user: res.data });
            localStorage.setItem("user", JSON.stringify(res.data));
          }
        } catch {
          /* token will refresh automatically */
        }
      } else {
        set({ isLoading: false });
      }
    },

    clearError: () => set({ error: null }),

    updateProfile: async (data) => {
      try {
        const updated = await authApi.updateProfile(data);
        if (updated.data) {
          set({ user: updated.data });
          localStorage.setItem("user", JSON.stringify(updated.data));
        }
      } catch (error: any) {
        set({ error: error.message || "Update failed" });
        throw error;
      }
    },

    changePassword: async (currentPassword, newPassword) => {
      try {
        await authApi.changePassword(currentPassword, newPassword);
      } catch (error: any) {
        set({ error: error.message || "Password change failed" });
        throw error;
      }
    },
  };
});
