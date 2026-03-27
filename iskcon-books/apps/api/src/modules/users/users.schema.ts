import { z } from "zod";

const identifierSchema = z
  .string()
  .min(3, "Identifier must be at least 3 characters")
  .max(50)
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    "Only letters, numbers, dots, hyphens, and underscores"
  );

const passwordSchema = z
  .string()
  .min(6, "Password must be at least 6 characters");

const emailSchema = z.string().email("A valid email is required");

export const createUserSchema = z.object({
  identifier: identifierSchema,
  email: emailSchema,
  password: passwordSchema,
  name: z.string().min(1, "Name is required").max(100),
  role: z.enum(["VOLUNTEER", "COORDINATOR", "ADMIN"]).default("VOLUNTEER"),
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED"]).default("PENDING"),
});

export const updateUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(100).optional(),
  identifier: identifierSchema.optional(),
  email: emailSchema.optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
