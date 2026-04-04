import type { UserRole, UserStatus, BookSize, DistributionStatus, StockSource, PaymentType, LedgerEntryType } from "../constants";
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}
export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}
export interface AuthUser {
    id: string;
    identifier: string;
    email?: string;
    name: string;
    role: UserRole;
    status: UserStatus;
}
export interface BookDTO {
    id: string;
    title: string;
    author: string | null;
    size: BookSize;
    sku: string | null;
    isActive: boolean;
    sortOrder: number;
    currentPrice: number | null;
}
export interface DistributionBatchDTO {
    id: string;
    volunteerId: string;
    volunteerName: string;
    status: DistributionStatus;
    stockSource: StockSource;
    paymentType: PaymentType;
    sessionTotal: number | null;
    paidToTemple: boolean | null;
    paymentMethod: string | null;
    notes: string | null;
    approvedByName: string | null;
    approvedAt: string | null;
    createdAt: string;
    lines: DistributionLineDTO[];
}
export interface DistributionLineDTO {
    id: string;
    bookId: string;
    bookTitle: string;
    bookSize: BookSize;
    quantity: number;
    unitPrice: number | null;
}
export interface InventoryItem {
    bookId: string;
    bookTitle: string;
    bookSize: BookSize;
    currentStock: number;
}
export interface LedgerEntryDTO {
    id: string;
    userId: string;
    entryType: LedgerEntryType;
    amount: number;
    referenceType: string | null;
    referenceId: string | null;
    description: string | null;
    createdAt: string;
}
export interface ReportTotals {
    period: string;
    small: number;
    medium: number;
    large: number;
    total: number;
    templeStock: number;
    personalStock: number;
    free: number;
    paid: number;
}
export interface AuditEventDTO {
    id: string;
    actorId: string | null;
    actorName: string | null;
    action: string;
    entityType: string;
    entityId: string;
    summary: string;
    meta: Record<string, unknown> | null;
    createdAt: string;
}
