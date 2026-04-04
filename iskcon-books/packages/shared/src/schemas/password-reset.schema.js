"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.passwordResetCompleteSchema = exports.passwordResetVerifyCodeSchema = exports.passwordResetRequestSchema = void 0;
const zod_1 = require("zod");
const sixDigitCode = zod_1.z
    .string()
    .regex(/^\d{6}$/, "Code must be exactly 6 digits");
exports.passwordResetRequestSchema = zod_1.z.object({
    email: zod_1.z.string().email("A valid email is required"),
});
exports.passwordResetVerifyCodeSchema = zod_1.z.object({
    email: zod_1.z.string().email("A valid email is required"),
    code: sixDigitCode,
});
exports.passwordResetCompleteSchema = zod_1.z.object({
    email: zod_1.z.string().email("A valid email is required"),
    code: sixDigitCode,
    newPassword: zod_1.z.string().min(6, "Password must be at least 6 characters"),
});
//# sourceMappingURL=password-reset.schema.js.map