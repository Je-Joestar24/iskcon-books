"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserStatus = exports.ROLE_HIERARCHY = exports.UserRole = void 0;
exports.UserRole = {
    SUPER_ADMIN: "SUPER_ADMIN",
    ADMIN: "ADMIN",
    COORDINATOR: "COORDINATOR",
    VOLUNTEER: "VOLUNTEER",
};
exports.ROLE_HIERARCHY = {
    SUPER_ADMIN: 4,
    ADMIN: 3,
    COORDINATOR: 2,
    VOLUNTEER: 1,
};
exports.UserStatus = {
    PENDING: "PENDING",
    ACTIVE: "ACTIVE",
    SUSPENDED: "SUSPENDED",
};
//# sourceMappingURL=roles.js.map