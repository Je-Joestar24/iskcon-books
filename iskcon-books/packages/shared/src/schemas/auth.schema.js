"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.changePasswordSchema = exports.updateProfileSchema = exports.refreshTokenSchema = exports.registerSchema = exports.loginSchema = void 0;
const zod_1 = require("zod");
exports.loginSchema = zod_1.z.object({
    identifier: zod_1.z
        .string()
        .min(3, "Identifier must be at least 3 characters")
        .max(50)
        .optional(),
    email: zod_1.z.string().email("A valid email is required").optional(),
    password: zod_1.z.string().min(6, "Password must be at least 6 characters"),
}).refine((data) => data.identifier || data.email, {
    message: "Either identifier or email is required",
    path: ["identifier"],
});
exports.registerSchema = zod_1.z.object({
    identifier: zod_1.z
        .string()
        .min(3, "Identifier must be at least 3 characters")
        .max(50)
        .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, dots, hyphens, and underscores"),
    email: zod_1.z.string().email("A valid email is required"),
    password: zod_1.z.string().min(6, "Password must be at least 6 characters"),
    name: zod_1.z.string().min(1, "Name is required").max(100),
});
exports.refreshTokenSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(1, "Refresh token is required"),
});
const identifierSchema = zod_1.z
    .string()
    .min(3, "Identifier must be at least 3 characters")
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, dots, hyphens, and underscores");
exports.updateProfileSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, "Name is required").max(100).optional(),
    identifier: identifierSchema.optional(),
    email: zod_1.z.string().email("A valid email is required").optional(),
});
exports.changePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1, "Current password is required"),
    newPassword: zod_1.z.string().min(6, "New password must be at least 6 characters"),
});
//# sourceMappingURL=auth.schema.js.map