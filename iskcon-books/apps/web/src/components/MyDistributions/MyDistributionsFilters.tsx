interface MyDistributionsFiltersProps {
  status: string;
  stockSource: string;
  paymentType: string;
  onStatusChange: (v: string) => void;
  onStockSourceChange: (v: string) => void;
  onPaymentTypeChange: (v: string) => void;
}

export function MyDistributionsFilters({
  status,
  stockSource,
  paymentType,
  onStatusChange,
  onStockSourceChange,
  onPaymentTypeChange,
}: MyDistributionsFiltersProps) {
  return (
    <section className="mb-4 rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm sm:mb-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <FilterSelect
          label="Status"
          value={status}
          onChange={onStatusChange}
          options={[
            { value: "", label: "All" },
            { value: "DRAFT", label: "Draft" },
            { value: "PENDING_APPROVAL", label: "Pending approval" },
            { value: "APPROVED", label: "Approved" },
            { value: "REJECTED", label: "Rejected" },
          ]}
        />
        <FilterSelect
          label="Source"
          value={stockSource}
          onChange={onStockSourceChange}
          options={[
            { value: "", label: "All" },
            { value: "TEMPLE", label: "Temple" },
            { value: "PERSONAL", label: "Personal" },
          ]}
        />
        <FilterSelect
          label="Payment"
          value={paymentType}
          onChange={onPaymentTypeChange}
          options={[
            { value: "", label: "All" },
            { value: "FREE", label: "Free" },
            { value: "PAID", label: "Paid" },
          ]}
        />
      </div>
    </section>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

