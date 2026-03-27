import bcrypt from "bcryptjs";
import { getDb, toObjectId } from "../../config";
import { NotFoundError, ForbiddenError, ConflictError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { CreateUserInput, UpdateUserInput } from "./users.schema";

const BCRYPT_ROUNDS = 12;

export class UsersService {
  static async findMany(options: { page?: number; limit?: number; role?: string; status?: string; search?: string }) {
    const db = getDb();
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (options.role) filter.role = options.role;
    if (options.status) filter.status = options.status;
    if (options.search) {
      filter.$or = [
        { name: { $regex: options.search, $options: "i" } },
        { identifier: { $regex: options.search, $options: "i" } },
        { email: { $regex: options.search, $options: "i" } },
      ];
    }

    const total = await db.collection("users").countDocuments(filter);
    const rows = await db
      .collection("users")
      .find(filter, { projection: { passwordHash: 0 } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return {
      data: rows.map((u) => ({
        id: u._id.toString(),
        identifier: u.identifier,
        email: u.email,
        name: u.name,
        role: u.role,
        status: u.status,
        createdAt: u.createdAt,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async findById(id: string) {
    const db = getDb();
    const user = await db.collection("users").findOne(
      { _id: toObjectId(id) },
      { projection: { passwordHash: 0 } }
    );
    if (!user) throw new NotFoundError("User");

    return {
      id: user._id.toString(),
      identifier: user.identifier,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  static async create(input: CreateUserInput, actorId: string) {
    const db = getDb();
    const usersCol = db.collection("users");

    const [existingIdentifier, existingEmail] = await Promise.all([
      usersCol.findOne({ identifier: input.identifier }),
      usersCol.findOne({ email: input.email.toLowerCase() }),
    ]);
    if (existingIdentifier) throw new ConflictError("Identifier already taken");
    if (existingEmail) throw new ConflictError("Email already taken");

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const now = new Date();

    const result = await usersCol.insertOne({
      identifier: input.identifier,
      email: input.email.toLowerCase(),
      passwordHash,
      name: input.name,
      role: input.role,
      status: input.status,
      createdAt: now,
      updatedAt: now,
    });

    const userId = result.insertedId.toString();

    await AuditService.log({
      actorId,
      action: "USER_CREATED",
      entityType: "User",
      entityId: userId,
      summary: `User created: ${input.name} (${input.identifier}) with role ${input.role}`,
      meta: { email: input.email.toLowerCase(), role: input.role, status: input.status },
    });

    return {
      id: userId,
      identifier: input.identifier,
      email: input.email.toLowerCase(),
      name: input.name,
      role: input.role,
      status: input.status,
      createdAt: now,
    };
  }

  static async updateDetails(userId: string, input: UpdateUserInput, actorId: string) {
    const db = getDb();
    const user = await db.collection("users").findOne({ _id: toObjectId(userId) });
    if (!user) throw new NotFoundError("User");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.name !== undefined) updates.name = input.name;
    if (input.identifier !== undefined) {
      if (input.identifier !== user.identifier) {
        const existing = await db.collection("users").findOne({ identifier: input.identifier });
        if (existing) throw new ConflictError("Identifier already taken");
        updates.identifier = input.identifier;
      }
    }
    if (input.email !== undefined) {
      const normalizedEmail = input.email.toLowerCase();
      if (normalizedEmail !== user.email) {
        const existing = await db.collection("users").findOne({ email: normalizedEmail });
        if (existing) throw new ConflictError("Email already taken");
        updates.email = normalizedEmail;
      }
    }

    if (Object.keys(updates).length <= 1) {
      return this.findById(userId);
    }

    await db.collection("users").updateOne(
      { _id: toObjectId(userId) },
      { $set: updates }
    );

    await AuditService.log({
      actorId,
      action: "USER_UPDATED",
      entityType: "User",
      entityId: userId,
      summary: `User details updated: ${user.name}`,
      meta: input,
    });

    return this.findById(userId);
  }

  static async updateRole(userId: string, newRole: string, actorId: string, actorRole: string) {
    const db = getDb();
    const user = await db.collection("users").findOne({ _id: toObjectId(userId) });
    if (!user) throw new NotFoundError("User");

    if (newRole === "SUPER_ADMIN" && actorRole !== "SUPER_ADMIN") {
      throw new ForbiddenError("Only SUPER_ADMIN can assign SUPER_ADMIN role");
    }

    const oldRole = user.role;
    await db.collection("users").updateOne(
      { _id: toObjectId(userId) },
      { $set: { role: newRole, updatedAt: new Date() } }
    );

    await AuditService.log({
      actorId,
      action: "USER_ROLE_CHANGED",
      entityType: "User",
      entityId: userId,
      summary: `Role changed from ${oldRole} to ${newRole} for ${user.name}`,
      meta: { oldRole, newRole },
    });

    return {
      id: userId,
      identifier: user.identifier,
      email: user.email,
      name: user.name,
      role: newRole,
      status: user.status,
    };
  }

  static async updateStatus(userId: string, newStatus: string, actorId: string) {
    const db = getDb();
    const user = await db.collection("users").findOne({ _id: toObjectId(userId) });
    if (!user) throw new NotFoundError("User");

    const oldStatus = user.status;
    await db.collection("users").updateOne(
      { _id: toObjectId(userId) },
      { $set: { status: newStatus, updatedAt: new Date() } }
    );

    await AuditService.log({
      actorId,
      action: "USER_STATUS_CHANGED",
      entityType: "User",
      entityId: userId,
      summary: `Status changed from ${oldStatus} to ${newStatus} for ${user.name}`,
      meta: { oldStatus, newStatus },
    });

    return {
      id: userId,
      identifier: user.identifier,
      email: user.email,
      name: user.name,
      role: user.role,
      status: newStatus,
    };
  }
}
