import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { booksApi } from "../../services/api";

interface BookOption {
  id: string;
  title: string;
  size: string;
}

interface InventoryAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  submitAdjust: (bookId: string, quantity: number, notes: string) => Promise<void>;
}

export function InventoryAddModal({
  isOpen,
  onClose,
  onSuccess,
  submitAdjust,
}: InventoryAddModalProps) {
  const [books, setBooks] = useState<BookOption[]>([]);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [bookId, setBookId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setBookId("");
      setQuantity("");
      setNotes("");
      setError("");
      setLoadingBooks(true);
      booksApi
        .list({ limit: 500 })
        .then((res) => {
          const data = (res as { data?: Array<{ id: string; title: string; size: string }> }).data ?? [];
          setBooks(
            Array.isArray(data)
              ? data.map((b) => ({ id: b.id, title: b.title, size: b.size }))
              : []
          );
          if (data?.length) setBookId(data[0].id);
        })
        .catch(() => setBooks([]))
        .finally(() => setLoadingBooks(false));
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const q = parseInt(quantity, 10);
    if (!bookId) {
      setError("Please select a book.");
      return;
    }
    if (Number.isNaN(q)) {
      setError("Please enter a valid quantity.");
      return;
    }
    if (q === 0) {
      setError("Quantity must not be zero.");
      return;
    }
    setSubmitting(true);
    try {
      await submitAdjust(bookId, q, notes.trim() || "Stock adjustment");
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to adjust stock.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-stock-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 id="add-stock-title" className="text-lg font-semibold text-gray-900">
            Add / Adjust Stock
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
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <div>
            <label htmlFor="add-book" className="mb-1 block text-sm font-medium text-gray-700">
              Book
            </label>
            <select
              id="add-book"
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              required
              disabled={loadingBooks}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select a book</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.size})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="add-quantity" className="mb-1 block text-sm font-medium text-gray-700">
              Quantity (use negative to reduce)
            </label>
            <input
              id="add-quantity"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="e.g. 50 or -10"
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label htmlFor="add-notes" className="mb-1 block text-sm font-medium text-gray-700">
              Notes (optional)
            </label>
            <input
              id="add-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Initial stock, correction"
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
