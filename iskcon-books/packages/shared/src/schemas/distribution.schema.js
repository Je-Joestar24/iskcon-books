"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDistributionSchema = exports.distributionLineSchema = void 0;
const zod_1 = require("zod");
const stockSourceEnum = zod_1.z.enum(["TEMPLE", "PERSONAL"]);
const paymentTypeEnum = zod_1.z.enum(["FREE", "PAID"]);
exports.distributionLineSchema = zod_1.z.object({
    bookId: zod_1.z.string().min(1, "Book ID is required"),
    quantity: zod_1.z.number().int().min(1, "Quantity must be at least 1"),
});
exports.createDistributionSchema = zod_1.z.object({
    stockSource: stockSourceEnum,
    paymentType: paymentTypeEnum,
    sessionTotal: zod_1.z.number().min(0).optional(),
    paidToTemple: zod_1.z.boolean().optional(),
    paymentMethod: zod_1.z.string().max(50).optional(),
    notes: zod_1.z.string().max(500).optional(),
    lines: zod_1.z
        .array(exports.distributionLineSchema)
        .min(1, "At least one book is required"),
});
//# sourceMappingURL=distribution.schema.js.map