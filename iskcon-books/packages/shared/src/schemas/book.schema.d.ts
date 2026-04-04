import { z } from "zod";
export declare const createBookSchema: z.ZodObject<{
    title: z.ZodString;
    author: z.ZodOptional<z.ZodString>;
    size: z.ZodEnum<["SMALL", "MEDIUM", "LARGE"]>;
    sku: z.ZodOptional<z.ZodString>;
    sortOrder: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    title: string;
    size: "SMALL" | "MEDIUM" | "LARGE";
    sortOrder: number;
    author?: string | undefined;
    sku?: string | undefined;
}, {
    title: string;
    size: "SMALL" | "MEDIUM" | "LARGE";
    author?: string | undefined;
    sku?: string | undefined;
    sortOrder?: number | undefined;
}>;
export declare const updateBookSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    author: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    size: z.ZodOptional<z.ZodEnum<["SMALL", "MEDIUM", "LARGE"]>>;
    sku: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    sortOrder: z.ZodOptional<z.ZodDefault<z.ZodNumber>>;
} & {
    isActive: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    title?: string | undefined;
    author?: string | undefined;
    size?: "SMALL" | "MEDIUM" | "LARGE" | undefined;
    sku?: string | undefined;
    sortOrder?: number | undefined;
    isActive?: boolean | undefined;
}, {
    title?: string | undefined;
    author?: string | undefined;
    size?: "SMALL" | "MEDIUM" | "LARGE" | undefined;
    sku?: string | undefined;
    sortOrder?: number | undefined;
    isActive?: boolean | undefined;
}>;
export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;
