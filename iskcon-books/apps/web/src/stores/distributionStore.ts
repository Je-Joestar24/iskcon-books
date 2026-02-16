import { create } from "zustand";

export interface BookLine {
  bookId: string;
  bookTitle: string;
  bookSize: string;
  quantity: number;
  unitPrice: number | null;
}

interface DistributionDraftState {
  stockSource: "TEMPLE" | "PERSONAL";
  paymentType: "FREE" | "PAID";
  paidToTemple: boolean;
  paymentMethod: string;
  notes: string;
  lines: BookLine[];
  setStockSource: (s: "TEMPLE" | "PERSONAL") => void;
  setPaymentType: (t: "FREE" | "PAID") => void;
  setPaidToTemple: (v: boolean) => void;
  setPaymentMethod: (m: string) => void;
  setNotes: (n: string) => void;
  addLine: (book: { id: string; title: string; size: string; currentPrice: number | null }) => void;
  updateQuantity: (bookId: string, delta: number) => void;
  removeLine: (bookId: string) => void;
  getSessionTotal: () => number;
  getTotalBooks: () => number;
  reset: () => void;
}

export const useDistributionStore = create<DistributionDraftState>((set, get) => ({
  stockSource: "TEMPLE",
  paymentType: "FREE",
  paidToTemple: false,
  paymentMethod: "",
  notes: "",
  lines: [],

  setStockSource: (s) => set({ stockSource: s }),
  setPaymentType: (t) => set({ paymentType: t }),
  setPaidToTemple: (v) => set({ paidToTemple: v }),
  setPaymentMethod: (m) => set({ paymentMethod: m }),
  setNotes: (n) => set({ notes: n }),

  addLine: (book) => {
    const existing = get().lines.find((l) => l.bookId === book.id);
    if (existing) {
      set({
        lines: get().lines.map((l) =>
          l.bookId === book.id ? { ...l, quantity: l.quantity + 1 } : l
        ),
      });
    } else {
      set({
        lines: [
          ...get().lines,
          { bookId: book.id, bookTitle: book.title, bookSize: book.size, quantity: 1, unitPrice: book.currentPrice },
        ],
      });
    }
  },

  updateQuantity: (bookId, delta) => {
    set({
      lines: get()
        .lines.map((l) => (l.bookId === bookId ? { ...l, quantity: Math.max(0, l.quantity + delta) } : l))
        .filter((l) => l.quantity > 0),
    });
  },

  removeLine: (bookId) => set({ lines: get().lines.filter((l) => l.bookId !== bookId) }),

  getSessionTotal: () => get().lines.reduce((s, l) => s + (l.unitPrice || 0) * l.quantity, 0),
  getTotalBooks: () => get().lines.reduce((s, l) => s + l.quantity, 0),

  reset: () =>
    set({ stockSource: "TEMPLE", paymentType: "FREE", paidToTemple: false, paymentMethod: "", notes: "", lines: [] }),
}));
