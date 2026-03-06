import { BookOpen, DollarSign, Building2, User, Gift, CreditCard } from "lucide-react";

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

function SegmentedOption<T extends string>({
  options,
  value,
  onChange,
  label,
  getLabel,
  getIcon,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  getLabel: (v: T) => string;
  getIcon?: (v: T) => React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </span>
      <div
        className="grid gap-2 "
        role="group"
        aria-label={label}
      >
        {options.map((opt) => {
          const isSelected = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(opt)}
              className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:ring-offset-2 ${
                isSelected
                  ? "border-primary bg-primary/10 text-primary shadow-sm"
                  : "border-gray-200/80 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50/80"
              }`}
            >
              {getIcon?.(opt)}
              {getLabel(opt)}
            </button>
          );
        })}
      </div>
    </div>
  );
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
    <section
      className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-sm"
      role="region"
      aria-label="Distribution options"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <SegmentedOption
            label="Stock source"
            options={["TEMPLE", "PERSONAL"] as const}
            value={stockSource}
            onChange={onStockSourceChange}
            getLabel={(v) => (v === "TEMPLE" ? "Temple Stock" : "Personal Stock")}
            getIcon={(v) =>
              v === "TEMPLE" ? (
                <Building2 size={18} className="shrink-0" aria-hidden />
              ) : (
                <User size={18} className="shrink-0" aria-hidden />
              )
            }
          />
          <SegmentedOption
            label="Payment"
            options={["FREE", "PAID"] as const}
            value={paymentType}
            onChange={onPaymentTypeChange}
            getLabel={(v) => (v === "FREE" ? "Free" : "Paid (Donation)")}
            getIcon={(v) =>
              v === "FREE" ? (
                <Gift size={18} className="shrink-0" aria-hidden />
              ) : (
                <CreditCard size={18} className="shrink-0" aria-hidden />
              )
            }
          />
        </div>

        <div className="flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex min-h-12 flex-1 items-center gap-2 rounded-xl border border-gray-200/80 bg-gray-50/50 px-4 py-3"
              aria-live="polite"
            >
              <BookOpen size={20} className="shrink-0 text-primary" aria-hidden />
              <span className="text-sm font-medium text-gray-600">Books in cart</span>
              <span className="ml-auto text-xl font-bold tabular-nums text-gray-900">
                {totalBooks}
              </span>
            </div>
            {paymentType === "PAID" && (
              <div
                className="inline-flex min-h-12 flex-1 items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3"
                aria-live="polite"
              >
                <DollarSign size={20} className="shrink-0 text-primary" aria-hidden />
                <span className="text-sm font-medium text-gray-600">Session total</span>
                <span className="ml-auto text-xl font-bold tabular-nums text-primary">
                  ${sessionTotal.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {paymentType === "PAID" && (
            <div className="space-y-3 rounded-xl border border-gray-200/80 bg-gray-50/30 p-4">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={paidToTemple}
                  onChange={(e) => onPaidToTempleChange(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary/20"
                  aria-describedby="payment-method-desc"
                />
                <span className="text-sm font-medium text-gray-700">Paid to temple</span>
              </label>
              <div>
                <label htmlFor="payment-method-desc" className="sr-only">
                  Payment method
                </label>
                <input
                  id="payment-method-desc"
                  type="text"
                  value={paymentMethod}
                  onChange={(e) => onPaymentMethodChange(e.target.value)}
                  placeholder="Payment method (e.g. Cash, Card)"
                  className="w-full rounded-lg border border-gray-200/80 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
