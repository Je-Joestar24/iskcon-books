import { useState, useEffect, useCallback } from "react";
import { CheckCircle, XCircle, BookOpen, DollarSign, Clock } from "lucide-react";
import { distributionsApi } from "../services/api";

interface DistributionBatch {
  id: string;
  volunteer: { name: string; identifier?: string };
  stockSource: string;
  paymentType: string;
  sessionTotal: number | null;
  createdAt: string;
  lines: { id: string; bookId: string; quantity: number; unitPrice: number | null; bookTitle: string; bookSize: string }[];
}

const SIZE_COLORS: Record<string, string> = {
  SMALL: "bg-green-100 text-green-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LARGE: "bg-blue-100 text-blue-700",
};

export default function ApprovalsPage() {
  const [batches, setBatches] = useState<DistributionBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await distributionsApi.list({ status: "PENDING_APPROVAL" });
      setBatches(res.data || []);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const handleApprove = async (batch: DistributionBatch) => {
    const totalBooks = batch.lines.reduce((s, l) => s + l.quantity, 0);
    if (!confirm(`Approve ${batch.volunteer.name}'s distribution?\n\n${totalBooks} books (${batch.paymentType})\nThis will reduce temple inventory.`)) return;
    try {
      setProcessing(batch.id);
      await distributionsApi.approve(batch.id);
      showToast("Distribution approved!");
      load();
    } catch (err: any) { alert(err.message); }
    finally { setProcessing(null); }
  };

  const handleReject = async (batch: DistributionBatch) => {
    if (!confirm(`Reject ${batch.volunteer.name}'s distribution?\nNo inventory changes will be made.`)) return;
    try {
      setProcessing(batch.id);
      await distributionsApi.reject(batch.id);
      showToast("Distribution rejected");
      load();
    } catch (err: any) { alert(err.message); }
    finally { setProcessing(null); }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="p-4">
      <h1 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">Pending Approvals</h1>

      {batches.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-gray-400">
          <CheckCircle size={48} strokeWidth={1} />
          <p className="mt-3 text-sm">No pending approvals</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {batches.map((batch) => {
            const totalBooks = batch.lines.reduce((s, l) => s + l.quantity, 0);
            const isProc = processing === batch.id;

            return (
              <div key={batch.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                {/* Header */}
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{batch.volunteer.name}</p>
                    <p className="flex items-center gap-1 text-xs text-gray-400">
                      <Clock size={12} /> {new Date(batch.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Chips */}
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                    <BookOpen size={12} /> {totalBooks} books
                  </span>
                  <span className="inline-block rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                    {batch.paymentType}
                  </span>
                  {batch.paymentType === "PAID" && batch.sessionTotal && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                      <DollarSign size={12} /> ${Number(batch.sessionTotal).toFixed(2)}
                    </span>
                  )}
                </div>

                {/* Lines */}
                <div className="mb-4 divide-y divide-gray-100 rounded-lg bg-gray-50 p-2">
                  {batch.lines.map((line) => (
                    <div key={line.id} className="flex items-center justify-between py-1.5 text-sm">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${SIZE_COLORS[line.bookSize] ?? ""}`}>
                          {line.bookSize?.[0] ?? ""}
                        </span>
                        <span className="truncate text-gray-700">{line.bookTitle}</span>
                      </div>
                      <span className="ml-2 font-bold text-primary">x{line.quantity}</span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleReject(batch)}
                    disabled={isProc}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 py-2.5 text-sm font-medium text-danger transition hover:bg-red-50 disabled:opacity-50"
                  >
                    <XCircle size={16} /> Reject
                  </button>
                  <button
                    onClick={() => handleApprove(batch)}
                    disabled={isProc}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-white transition hover:bg-primary-dark disabled:opacity-50"
                  >
                    {isProc ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <><CheckCircle size={16} /> Approve</>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm text-white shadow-lg md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
