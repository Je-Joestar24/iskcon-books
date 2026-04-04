import { z } from "zod";
export declare const loginSchema: z.ZodEffects<z.ZodObject<{
    identifier: z.ZodOptional<z.ZodString>;
    email: z.ZodOptional<z.ZodString>;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    password: string;
    identifier?: string | undefined;
    email?: string | undefined;
}, {
    password: string;
    identifier?: string | undefined;
    email?: string | undefined;
}>, {
    password: string;
    identifier?: string | undefined;
    email?: string | undefined;
}, {
    password: string;
    identifier?: string | undefined;
    email?: string | undefined;
}>;
export declare const registerSchema: z.ZodObject<{
    identifier: z.ZodString;
    email: z.ZodString;
    password: z.ZodString;
    name: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    identifier: string;
    email: string;
    password: string;
}, {
    name: string;
    identifier: string;
    email: string;
    password: string;
}>;
export declare const refreshTokenSchema: z.ZodObject<{
    refreshToken: z.ZodString;
}, "strip", z.ZodTypeAny, {
    refreshToken: string;
}, {
    refreshToken: string;
}>;
export declare const updateProfileSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    identifier: z.ZodOptional<z.ZodString>;
    email: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    identifier?: string | undefined;
    email?: string | undefined;
}, {
    name?: string | undefined;
    identifier?: string | undefined;
    email?: string | undefined;
}>;
export declare const changePasswordSchema: z.ZodObject<{
    currentPassword: z.ZodString;
    newPassword: z.ZodString;
}, "strip", z.ZodTypeAny, {
    currentPassword: string;
    newPassword: string;
}, {
    currentPassword: string;
    newPassword: string;
}>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
