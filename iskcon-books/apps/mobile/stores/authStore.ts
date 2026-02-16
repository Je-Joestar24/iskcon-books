import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  authApi,
  setTokens,
  clearTokens,
  setOnTokenRefreshFailed,
} from "../services/api";
import type { AuthUser } from "@iskcon/shared";

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (identifier: string, password: string) => Promise<void>;
  register: (
    identifier: string,
    password: string,
    name: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => {
  setOnTokenRefreshFailed(() => {
    set({ user: null, isAuthenticated: false });
    AsyncStorage.multiRemove(["accessToken", "refreshToken", "user"]);
    clearTokens();
  });

  return {
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,

    login: async (identifier, password) => {
      set({ isLoading: true, error: null });
      try {
        const result = await authApi.login(identifier, password);
        const { accessToken, refreshToken, user } = result.data!;

        setTokens(accessToken, refreshToken);
        await AsyncStorage.setItem("accessToken", accessToken);
        await AsyncStorage.setItem("refreshToken", refreshToken);
        await AsyncStorage.setItem("user", JSON.stringify(user));

        set({ user, isAuthenticated: true, isLoading: false });
      } catch (error: any) {
        set({
          error: error.message || "Login failed",
          isLoading: false,
        });
        throw error;
      }
    },

    register: async (identifier, password, name) => {
      set({ isLoading: true, error: null });
      try {
        await authApi.register(identifier, password, name);
        set({ isLoading: false });
      } catch (error: any) {
        set({
          error: error.message || "Registration failed",
          isLoading: false,
        });
        throw error;
      }
    },

    logout: async () => {
      clearTokens();
      await AsyncStorage.multiRemove(["accessToken", "refreshToken", "user"]);
      set({ user: null, isAuthenticated: false, error: null });
    },

    loadStoredAuth: async () => {
      try {
        const [storedAccess, storedRefresh, storedUser] = await Promise.all([
          AsyncStorage.getItem("accessToken"),
          AsyncStorage.getItem("refreshToken"),
          AsyncStorage.getItem("user"),
        ]);

        if (storedAccess && storedRefresh && storedUser) {
          setTokens(storedAccess, storedRefresh);
          const user = JSON.parse(storedUser);
          set({ user, isAuthenticated: true, isLoading: false });

          // Verify token is still valid by fetching profile
          try {
            const profileRes = await authApi.profile();
            if (profileRes.data) {
              set({ user: profileRes.data });
              await AsyncStorage.setItem(
                "user",
                JSON.stringify(profileRes.data)
              );
            }
          } catch {
            // Token expired or invalid - will be handled by refresh mechanism
          }
        } else {
          set({ isLoading: false });
        }
      } catch {
        set({ isLoading: false });
      }
    },

    clearError: () => set({ error: null }),
  };
});
