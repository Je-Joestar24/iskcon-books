import { z } from "zod";
export declare const distributionLineSchema: z.ZodObject<{
    bookId: z.ZodString;
    quantity: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    bookId: string;
    quantity: number;
}, {
    bookId: string;
    quantity: number;
}>;
export declare const createDistributionSchema: z.ZodObject<{
    stockSource: z.ZodEnum<["TEMPLE", "PERSONAL"]>;
    paymentType: z.ZodEnum<["FREE", "PAID"]>;
    sessionTotal: z.ZodOptional<z.ZodNumber>;
    paidToTemple: z.ZodOptional<z.ZodBoolean>;
    paymentMethod: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodString>;
    lines: z.ZodArray<z.ZodObject<{
        bookId: z.ZodString;
        quantity: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        bookId: string;
        quantity: number;
    }, {
        bookId: string;
        quantity: number;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    stockSource: "TEMPLE" | "PERSONAL";
    paymentType: "FREE" | "PAID";
    lines: {
        bookId: string;
        quantity: number;
    }[];
    sessionTotal?: number | undefined;
    paidToTemple?: boolean | undefined;
    paymentMethod?: string | undefined;
    notes?: string | undefined;
}, {
    stockSource: "TEMPLE" | "PERSONAL";
    paymentType: "FREE" | "PAID";
    lines: {
        bookId: string;
        quantity: number;
    }[];
    sessionTotal?: number | undefined;
    paidToTemple?: boolean | undefined;
    paymentMethod?: string | undefined;
    notes?: string | undefined;
}>;
export type CreateDistributionInput = z.infer<typeof createDistributionSchema>;
export type DistributionLineInput = z.infer<typeof distributionLineSchema>;
