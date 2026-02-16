import { z } from "zod";

const stockSourceEnum = z.enum(["TEMPLE", "PERSONAL"]);
const paymentTypeEnum = z.enum(["FREE", "PAID"]);

export const distributionLineSchema = z.object({
  bookId: z.string().min(1, "Book ID is required"),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
});

export const createDistributionSchema = z.object({
  stockSource: stockSourceEnum,
  paymentType: paymentTypeEnum,
  sessionTotal: z.number().min(0).optional(),
  paidToTemple: z.boolean().optional(),
  paymentMethod: z.string().max(50).optional(),
  notes: z.string().max(500).optional(),
  lines: z
    .array(distributionLineSchema)
    .min(1, "At least one book is required"),
});

export type CreateDistributionInput = z.infer<
  typeof createDistributionSchema
>;
export type DistributionLineInput = z.infer<typeof distributionLineSchema>;
