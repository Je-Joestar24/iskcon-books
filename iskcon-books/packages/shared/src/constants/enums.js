"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PurchaseOrderStatus = exports.AllocationStatus = exports.LedgerEntryType = exports.StockMovementType = exports.PaymentType = exports.StockSource = exports.DistributionStatus = exports.BookSize = void 0;
exports.BookSize = {
    SMALL: "SMALL",
    MEDIUM: "MEDIUM",
    LARGE: "LARGE",
};
exports.DistributionStatus = {
    DRAFT: "DRAFT",
    PENDING_APPROVAL: "PENDING_APPROVAL",
    APPROVED: "APPROVED",
    REJECTED: "REJECTED",
};
exports.StockSource = {
    TEMPLE: "TEMPLE",
    PERSONAL: "PERSONAL",
};
exports.PaymentType = {
    FREE: "FREE",
    PAID: "PAID",
};
exports.StockMovementType = {
    PURCHASE_IN: "PURCHASE_IN",
    ALLOCATION_OUT: "ALLOCATION_OUT",
    DISTRIBUTION_OUT: "DISTRIBUTION_OUT",
    ADJUSTMENT: "ADJUSTMENT",
    RETURN_IN: "RETURN_IN",
};
exports.LedgerEntryType = {
    CHARGE: "CHARGE",
    PAYMENT: "PAYMENT",
    ADJUSTMENT: "ADJUSTMENT",
    CREDIT: "CREDIT",
};
exports.AllocationStatus = {
    PENDING: "PENDING",
    APPROVED: "APPROVED",
    REJECTED: "REJECTED",
};
exports.PurchaseOrderStatus = {
    DRAFT: "DRAFT",
    ORDERED: "ORDERED",
    RECEIVED: "RECEIVED",
    CANCELLED: "CANCELLED",
};
//# sourceMappingURL=enums.js.map