import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .min(3, "Identifier must be at least 3 characters")
    .max(50)
    .optional(),
  email: z.string().email("A valid email is required").optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
}).refine((data) => data.identifier || data.email, {
  message: "Either identifier or email is required",
  path: ["identifier"],
});

export const registerSchema = z.object({
  identifier: z
    .string()
    .min(3, "Identifier must be at least 3 characters")
    .max(50)
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Only letters, numbers, dots, hyphens, and underscores"
    ),
  email: z.string().email("A valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required").max(100),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

const identifierSchema = z
  .string()
  .min(3, "Identifier must be at least 3 characters")
  .max(50)
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    "Only letters, numbers, dots, hyphens, and underscores"
  );

export const updateProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100).optional(),
  identifier: identifierSchema.optional(),
  email: z.string().email("A valid email is required").optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
