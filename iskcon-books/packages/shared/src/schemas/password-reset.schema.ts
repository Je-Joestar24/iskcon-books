import { z } from "zod";

const sixDigitCode = z
  .string()
  .regex(/^\d{6}$/, "Code must be exactly 6 digits");

export const passwordResetRequestSchema = z.object({
  email: z.string().email("A valid email is required"),
});

export const passwordResetVerifyCodeSchema = z.object({
  email: z.string().email("A valid email is required"),
  code: sixDigitCode,
});

export const passwordResetCompleteSchema = z.object({
  email: z.string().email("A valid email is required"),
  code: sixDigitCode,
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export type PasswordResetRequestInput = z.infer<typeof passwordResetRequestSchema>;
export type PasswordResetVerifyCodeInput = z.infer<typeof passwordResetVerifyCodeSchema>;
export type PasswordResetCompleteInput = z.infer<typeof passwordResetCompleteSchema>;
