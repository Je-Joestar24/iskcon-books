import { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { UserListItem } from "../../services/api";

interface UsersEditModalProps {
  isOpen: boolean;
  user: UserListItem | null;
  onClose: () => void;
  onSuccess: () => void;
  onSubmit: (id: string, data: { name?: string; identifier?: string; email?: string }) => Promise<void>;
}

export function UsersEditModal({
  isOpen,
  user,
  onClose,
  onSuccess,
  onSubmit,
}: UsersEditModalProps) {
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setIdentifier(user.identifier);
      setEmail(user.email ?? "");
      setError("");
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError("");
    const nameTrim = name.trim();
    const idTrim = identifier.trim();
    if (!nameTrim) {
      setError("Name is required.");
      return;
    }
    if (!idTrim || idTrim.length < 3) {
      setError("Identifier must be at least 3 characters.");
      return;
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(idTrim)) {
      setError("Identifier can only contain letters, numbers, dots, hyphens, and underscores.");
      return;
    }
    const emailTrim = email.trim().toLowerCase();
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setError("A valid email is required.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(user.id, { name: nameTrim, identifier: idTrim, email: emailTrim });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update user.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !user) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-user-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 id="edit-user-title" className="text-lg font-semibold text-gray-900">
            Edit User
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Close modal"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          {error && (
            <p
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
              role="alert"
            >
              {error}
            </p>
          )}
          <div>
            <label htmlFor="edit-name" className="mb-1 block text-sm font-medium text-gray-700">
              Name
            </label>
            <input
              id="edit-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label htmlFor="edit-identifier" className="mb-1 block text-sm font-medium text-gray-700">
              Identifier (login)
            </label>
            <input
              id="edit-identifier"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <p className="mt-0.5 text-xs text-gray-500">
              Letters, numbers, dots, hyphens, underscores. Min 3 characters.
            </p>
          </div>
          <div>
            <label htmlFor="edit-email" className="mb-1 block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="edit-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
