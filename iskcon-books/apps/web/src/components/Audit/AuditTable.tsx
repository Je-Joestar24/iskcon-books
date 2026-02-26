export interface AuditEvent {
    id: string;
    actorId: string | null;
    actor: { name: string; identifier: string } | null;
    action: string;
    entityType: string;
    entityId: string;
    summary: string;
    meta: Record<string, unknown> | null;
    createdAt: string;
}

const ACTION_COLORS: Record<string, string> = {
    DISTRIBUTION_APPROVED: "bg-green-100 text-green-700",
    DISTRIBUTION_REJECTED: "bg-red-100 text-danger",
    DISTRIBUTION_CREATED: "bg-blue-100 text-blue-700",
    DISTRIBUTION_SUBMITTED: "bg-amber-100 text-amber-700",
    INVENTORY_ADJUSTED: "bg-purple-100 text-purple-700",
    LEDGER_PAYMENT_RECORDED: "bg-teal-100 text-teal-700",
    USER_ROLE_CHANGED: "bg-orange-100 text-orange-700",
    USER_STATUS_CHANGED: "bg-orange-100 text-orange-700",
};

function formatAction(action: string): string {
    return action.replace(/_/g, " ").toLowerCase();
}

function getActionBadgeClass(action: string): string {
    return (
        ACTION_COLORS[action] ??
        "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300"
    );
}

interface AuditTableProps {
    events: AuditEvent[];
}

export function AuditTable({ events }: AuditTableProps) {
    return (
        <div className="space-y-4">
            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm ring-1 ring-gray-200/50 md:block">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm" role="grid" aria-label="Audit events">
                        <thead>
                            <tr className="border-b border-gray-200 bg-gray-50/80">
                                <th
                                    scope="col"
                                    className="px-4 py-3.5 text-left font-medium text-gray-600"
                                >
                                    Time
                                </th>
                                <th
                                    scope="col"
                                    className="px-4 py-3.5 text-left font-medium text-gray-600"
                                >
                                    Actor
                                </th>
                                <th
                                    scope="col"
                                    className="px-4 py-3.5 text-left font-medium text-gray-600"
                                >
                                    Action
                                </th>
                                <th
                                    scope="col"
                                    className="px-4 py-3.5 text-left font-medium text-gray-600"
                                >
                                    Summary
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {events.map((ev) => (
                                <tr
                                    key={ev.id}
                                    className="transition-colors hover:bg-gray-50/80"
                                >
                                    <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                                        {new Date(ev.createdAt).toLocaleString(undefined, {
                                            dateStyle: "short",
                                            timeStyle: "medium",
                                        })}
                                    </td>
                                    <td className="px-4 py-3 font-medium text-gray-900">
                                        {ev.actor?.name ?? "System"}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getActionBadgeClass(ev.action)}`}
                                        >
                                            {formatAction(ev.action)}
                                        </span>
                                    </td>
                                    <td className="max-w-md px-4 py-3 text-gray-600">
                                        {ev.summary}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
                {events.map((ev) => (
                    <article
                        key={ev.id}
                        className="rounded-xl border border-gray-200/80 bg-white p-4 shadow-sm ring-1 ring-gray-200/50"
                    >
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getActionBadgeClass(ev.action)}`}
                            >
                                {formatAction(ev.action)}
                            </span>
                            <time
                                className="text-xs text-gray-500"
                                dateTime={ev.createdAt}
                            >
                                {new Date(ev.createdAt).toLocaleString(undefined, {
                                    dateStyle: "short",
                                    timeStyle: "short",
                                })}
                            </time>
                        </div>
                        <p className="text-sm text-gray-800">{ev.summary}</p>
                        <p className="mt-1.5 text-xs text-gray-500">
                            by {ev.actor?.name ?? "System"}
                        </p>
                    </article>
                ))}
            </div>
        </div>
    );
}
