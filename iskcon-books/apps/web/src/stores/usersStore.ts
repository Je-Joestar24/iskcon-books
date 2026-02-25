import { create } from "zustand";

interface UsersState {
  toast: string | null;
  setToast: (message: string | null) => void;
  showToast: (message: string, durationMs?: number) => void;
}

export const useUsersStore = create<UsersState>((set) => ({
  toast: null,
  setToast: (message) => set({ toast: message }),
  showToast: (message, durationMs = 3000) => {
    set({ toast: message });
    if (durationMs > 0) {
      setTimeout(() => set({ toast: null }), durationMs);
    }
  },
}));
