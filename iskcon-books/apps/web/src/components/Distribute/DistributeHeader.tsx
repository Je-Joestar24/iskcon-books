import { BookOpen, DollarSign } from "lucide-react";

interface DistributeHeaderProps {
  stockSource: "TEMPLE" | "PERSONAL";
  paymentType: "FREE" | "PAID";
  paidToTemple: boolean;
  paymentMethod: string;
  sessionTotal: number;
  totalBooks: number;
  onStockSourceChange: (src: "TEMPLE" | "PERSONAL") => void;
  onPaymentTypeChange: (t: "FREE" | "PAID") => void;
  onPaidToTempleChange: (v: boolean) => void;
  onPaymentMethodChange: (m: string) => void;
}

export function DistributeHeader({
  stockSource,
  paymentType,
  paidToTemple,
  paymentMethod,
  sessionTotal,
  totalBooks,
  onStockSourceChange,
  onPaymentTypeChange,
  onPaidToTempleChange,
  onPaymentMethodChange,
}: DistributeHeaderProps) {
  return (
    <header
      className="space-y-4 border-b border-slate-200 bg-white px-4 py-4 shadow-sm"
      role="region"
      aria-label="Distribution options"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3">
          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Stock source
            </span>
            <div className="flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Stock source">
              {(["TEMPLE", "PERSONAL"] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => onStockSourceChange(src)}
                  className={`flex-1 rounded-md px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    stockSource === src
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {src === "TEMPLE" ? "Temple Stock" : "Personal Stock"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Payment
            </span>
            <div className="flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Payment type">
              {(["FREE", "PAID"] as const).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => onPaymentTypeChange(pt)}
                  className={`flex-1 rounded-md px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    paymentType === pt
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {pt === "FREE" ? "Free" : "Paid (Donation)"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700"
            aria-live="polite"
          >
            <BookOpen size={14} aria-hidden /> {totalBooks} books
          </span>
          {paymentType === "PAID" && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary/20 px-3 py-1.5 text-sm font-medium text-secondary-dark"
              aria-live="polite"
            >
              <DollarSign size={14} aria-hidden /> ${sessionTotal.toFixed(2)}
            </span>
          )}
        </div>
      </div>

      {paymentType === "PAID" && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={paidToTemple}
              onChange={(e) => onPaidToTempleChange(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-2 focus:ring-primary/20"
              aria-describedby="payment-method-desc"
            />
            Paid to temple
          </label>
          <input
            id="payment-method-desc"
            type="text"
            value={paymentMethod}
            onChange={(e) => onPaymentMethodChange(e.target.value)}
            placeholder="Payment method (e.g. Cash, Card)"
            className="min-w-[140px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
            aria-label="Payment method"
          />
        </div>
      )}
    </header>
  );
}
