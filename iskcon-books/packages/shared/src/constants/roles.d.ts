export declare const UserRole: {
    readonly SUPER_ADMIN: "SUPER_ADMIN";
    readonly ADMIN: "ADMIN";
    readonly COORDINATOR: "COORDINATOR";
    readonly VOLUNTEER: "VOLUNTEER";
};
export type UserRole = (typeof UserRole)[keyof typeof UserRole];
export declare const ROLE_HIERARCHY: Record<UserRole, number>;
export declare const UserStatus: {
    readonly PENDING: "PENDING";
    readonly ACTIVE: "ACTIVE";
    readonly SUSPENDED: "SUSPENDED";
};
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];
