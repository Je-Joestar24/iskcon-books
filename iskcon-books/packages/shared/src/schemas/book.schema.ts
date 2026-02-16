import { z } from "zod";

const bookSizeEnum = z.enum(["SMALL", "MEDIUM", "LARGE"]);

export const createBookSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  author: z.string().max(200).optional(),
  size: bookSizeEnum,
  sku: z.string().max(50).optional(),
  sortOrder: z.number().int().default(0),
});

export const updateBookSchema = createBookSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;
