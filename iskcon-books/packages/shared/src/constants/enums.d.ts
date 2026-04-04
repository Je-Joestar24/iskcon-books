export declare const BookSize: {
    readonly SMALL: "SMALL";
    readonly MEDIUM: "MEDIUM";
    readonly LARGE: "LARGE";
};
export type BookSize = (typeof BookSize)[keyof typeof BookSize];
export declare const DistributionStatus: {
    readonly DRAFT: "DRAFT";
    readonly PENDING_APPROVAL: "PENDING_APPROVAL";
    readonly APPROVED: "APPROVED";
    readonly REJECTED: "REJECTED";
};
export type DistributionStatus = (typeof DistributionStatus)[keyof typeof DistributionStatus];
export declare const StockSource: {
    readonly TEMPLE: "TEMPLE";
    readonly PERSONAL: "PERSONAL";
};
export type StockSource = (typeof StockSource)[keyof typeof StockSource];
export declare const PaymentType: {
    readonly FREE: "FREE";
    readonly PAID: "PAID";
};
export type PaymentType = (typeof PaymentType)[keyof typeof PaymentType];
export declare const StockMovementType: {
    readonly PURCHASE_IN: "PURCHASE_IN";
    readonly ALLOCATION_OUT: "ALLOCATION_OUT";
    readonly DISTRIBUTION_OUT: "DISTRIBUTION_OUT";
    readonly ADJUSTMENT: "ADJUSTMENT";
    readonly RETURN_IN: "RETURN_IN";
};
export type StockMovementType = (typeof StockMovementType)[keyof typeof StockMovementType];
export declare const LedgerEntryType: {
    readonly CHARGE: "CHARGE";
    readonly PAYMENT: "PAYMENT";
    readonly ADJUSTMENT: "ADJUSTMENT";
    readonly CREDIT: "CREDIT";
};
export type LedgerEntryType = (typeof LedgerEntryType)[keyof typeof LedgerEntryType];
export declare const AllocationStatus: {
    readonly PENDING: "PENDING";
    readonly APPROVED: "APPROVED";
    readonly REJECTED: "REJECTED";
};
export type AllocationStatus = (typeof AllocationStatus)[keyof typeof AllocationStatus];
export declare const PurchaseOrderStatus: {
    readonly DRAFT: "DRAFT";
    readonly ORDERED: "ORDERED";
    readonly RECEIVED: "RECEIVED";
    readonly CANCELLED: "CANCELLED";
};
export type PurchaseOrderStatus = (typeof PurchaseOrderStatus)[keyof typeof PurchaseOrderStatus];
