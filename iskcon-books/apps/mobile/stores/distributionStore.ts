import { create } from "zustand";

interface BookLine {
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

  setStockSource: (source: "TEMPLE" | "PERSONAL") => void;
  setPaymentType: (type: "FREE" | "PAID") => void;
  setPaidToTemple: (paid: boolean) => void;
  setPaymentMethod: (method: string) => void;
  setNotes: (notes: string) => void;
  addLine: (book: {
    id: string;
    title: string;
    size: string;
    currentPrice: number | null;
  }) => void;
  updateQuantity: (bookId: string, delta: number) => void;
  removeLine: (bookId: string) => void;
  getSessionTotal: () => number;
  getTotalBooks: () => number;
  reset: () => void;
}

export const useDistributionStore = create<DistributionDraftState>(
  (set, get) => ({
    stockSource: "TEMPLE",
    paymentType: "FREE",
    paidToTemple: false,
    paymentMethod: "",
    notes: "",
    lines: [],

    setStockSource: (source) => set({ stockSource: source }),
    setPaymentType: (type) => set({ paymentType: type }),
    setPaidToTemple: (paid) => set({ paidToTemple: paid }),
    setPaymentMethod: (method) => set({ paymentMethod: method }),
    setNotes: (notes) => set({ notes }),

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
            {
              bookId: book.id,
              bookTitle: book.title,
              bookSize: book.size,
              quantity: 1,
              unitPrice: book.currentPrice,
            },
          ],
        });
      }
    },

    updateQuantity: (bookId, delta) => {
      const lines = get().lines.map((l) => {
        if (l.bookId === bookId) {
          const newQty = Math.max(0, l.quantity + delta);
          return { ...l, quantity: newQty };
        }
        return l;
      });
      set({ lines: lines.filter((l) => l.quantity > 0) });
    },

    removeLine: (bookId) => {
      set({ lines: get().lines.filter((l) => l.bookId !== bookId) });
    },

    getSessionTotal: () => {
      return get().lines.reduce(
        (sum, l) => sum + (l.unitPrice || 0) * l.quantity,
        0
      );
    },

    getTotalBooks: () => {
      return get().lines.reduce((sum, l) => sum + l.quantity, 0);
    },

    reset: () =>
      set({
        stockSource: "TEMPLE",
        paymentType: "FREE",
        paidToTemple: false,
        paymentMethod: "",
        notes: "",
        lines: [],
      }),
  })
);
