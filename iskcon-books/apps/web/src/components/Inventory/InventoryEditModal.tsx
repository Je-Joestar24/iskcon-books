import { useState } from "react";
import { X } from "lucide-react";

export interface InventoryItem {
  bookId: string;
  bookTitle: string;
  bookSize: string;
  currentStock: number;
}

interface InventoryEditModalProps {
  isOpen: boolean;
  item: InventoryItem | null;
  onClose: () => void;
  onSuccess: () => void;
  submitAdjust: (bookId: string, quantity: number, notes: string) => Promise<void>;
}

export function InventoryEditModal({
  isOpen,
  item,
  onClose,
  onSuccess,
  submitAdjust,
}: InventoryEditModalProps) {
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setError("");
    const q = parseInt(quantity, 10);
    if (Number.isNaN(q)) {
      setError("Please enter a valid quantity change.");
      return;
    }
    if (q === 0) {
      setError("Quantity change must not be zero (use positive to add, negative to remove).");
      return;
    }
    setSubmitting(true);
    try {
      await submitAdjust(item.bookId, q, notes.trim() || "Stock adjustment");
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to adjust stock.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-stock-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 id="edit-stock-title" className="text-lg font-semibold text-gray-900">
            Adjust Stock
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Close modal"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <p className="text-sm text-gray-600">
            <span className="font-medium text-gray-900">{item.bookTitle}</span>
            {" · "}
            <span className="text-gray-500">Current stock: {item.currentStock}</span>
          </p>
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <div>
            <label htmlFor="edit-quantity" className="mb-1 block text-sm font-medium text-gray-700">
              Quantity change (positive to add, negative to remove)
            </label>
            <input
              id="edit-quantity"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="e.g. 20 or -5"
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label htmlFor="edit-notes" className="mb-1 block text-sm font-medium text-gray-700">
              Notes (optional)
            </label>
            <input
              id="edit-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Correction, received shipment"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
