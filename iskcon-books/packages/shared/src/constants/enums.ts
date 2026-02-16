export const BookSize = {
  SMALL: "SMALL",
  MEDIUM: "MEDIUM",
  LARGE: "LARGE",
} as const;

export type BookSize = (typeof BookSize)[keyof typeof BookSize];

export const DistributionStatus = {
  DRAFT: "DRAFT",
  PENDING_APPROVAL: "PENDING_APPROVAL",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;

export type DistributionStatus =
  (typeof DistributionStatus)[keyof typeof DistributionStatus];

export const StockSource = {
  TEMPLE: "TEMPLE",
  PERSONAL: "PERSONAL",
} as const;

export type StockSource = (typeof StockSource)[keyof typeof StockSource];

export const PaymentType = {
  FREE: "FREE",
  PAID: "PAID",
} as const;

export type PaymentType = (typeof PaymentType)[keyof typeof PaymentType];

export const StockMovementType = {
  PURCHASE_IN: "PURCHASE_IN",
  ALLOCATION_OUT: "ALLOCATION_OUT",
  DISTRIBUTION_OUT: "DISTRIBUTION_OUT",
  ADJUSTMENT: "ADJUSTMENT",
  RETURN_IN: "RETURN_IN",
} as const;

export type StockMovementType =
  (typeof StockMovementType)[keyof typeof StockMovementType];

export const LedgerEntryType = {
  CHARGE: "CHARGE",
  PAYMENT: "PAYMENT",
  ADJUSTMENT: "ADJUSTMENT",
  CREDIT: "CREDIT",
} as const;

export type LedgerEntryType =
  (typeof LedgerEntryType)[keyof typeof LedgerEntryType];

export const AllocationStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;

export type AllocationStatus =
  (typeof AllocationStatus)[keyof typeof AllocationStatus];

export const PurchaseOrderStatus = {
  DRAFT: "DRAFT",
  ORDERED: "ORDERED",
  RECEIVED: "RECEIVED",
  CANCELLED: "CANCELLED",
} as const;

export type PurchaseOrderStatus =
  (typeof PurchaseOrderStatus)[keyof typeof PurchaseOrderStatus];
