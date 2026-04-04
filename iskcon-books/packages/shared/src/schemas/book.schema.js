"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateBookSchema = exports.createBookSchema = void 0;
const zod_1 = require("zod");
const bookSizeEnum = zod_1.z.enum(["SMALL", "MEDIUM", "LARGE"]);
exports.createBookSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, "Title is required").max(200),
    author: zod_1.z.string().max(200).optional(),
    size: bookSizeEnum,
    sku: zod_1.z.string().max(50).optional(),
    sortOrder: zod_1.z.number().int().default(0),
});
exports.updateBookSchema = exports.createBookSchema.partial().extend({
    isActive: zod_1.z.boolean().optional(),
});
//# sourceMappingURL=book.schema.js.map