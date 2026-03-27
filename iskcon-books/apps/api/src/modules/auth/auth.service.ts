import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getDb, toObjectId, env } from "../../config";
import { UnauthorizedError, ConflictError, ForbiddenError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { LoginInput, RegisterInput, UpdateProfileInput } from "@iskcon/shared";

const BCRYPT_ROUNDS = 12;

export class AuthService {
  static async register(input: RegisterInput) {
    const db = getDb();
    const usersCol = db.collection("users");

    const normalizedEmail = input.email.toLowerCase();
    const [existingIdentifier, existingEmail] = await Promise.all([
      usersCol.findOne({ identifier: input.identifier }),
      usersCol.findOne({ email: normalizedEmail }),
    ]);
    if (existingIdentifier) throw new ConflictError("Identifier already taken");
    if (existingEmail) throw new ConflictError("Email already taken");

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    const result = await usersCol.insertOne({
      identifier: input.identifier,
      email: normalizedEmail,
      passwordHash,
      name: input.name,
      role: "VOLUNTEER",
      status: "PENDING",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const userId = result.insertedId.toString();

    await AuditService.log({
      actorId: userId,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: userId,
      summary: `New user registered: ${input.name} (${input.identifier}, ${normalizedEmail})`,
    });

    return {
      id: userId,
      identifier: input.identifier,
      email: normalizedEmail,
      name: input.name,
      role: "VOLUNTEER",
      status: "PENDING",
      createdAt: new Date(),
    };
  }

  static async login(input: LoginInput) {
    const db = getDb();
    const normalizedEmail = input.email?.toLowerCase();
    const filters: Record<string, string>[] = [];
    if (input.identifier) filters.push({ identifier: input.identifier });
    if (normalizedEmail) filters.push({ email: normalizedEmail });

    const user = await db.collection("users").findOne({
      $or: filters,
    });
    if (!user) throw new UnauthorizedError("Invalid credentials");

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Invalid credentials");

    if (user.status === "PENDING") {
      throw new ForbiddenError("Account is pending approval. Please contact an admin.");
    }
    if (user.status === "SUSPENDED") {
      throw new ForbiddenError("Account has been suspended.");
    }

    const accessToken = jwt.sign(
      { userId: user._id.toString(), role: user.role },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );
    const refreshToken = jwt.sign(
      { userId: user._id.toString(), type: "refresh" },
      env.JWT_REFRESH_SECRET,
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user._id.toString(),
        identifier: user.identifier,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    };
  }

  static async refresh(refreshToken: string) {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { userId: string; type: string };
      if (decoded.type !== "refresh") throw new UnauthorizedError("Invalid refresh token");

      const db = getDb();
      const user = await db.collection("users").findOne({ _id: toObjectId(decoded.userId) });
      if (!user || user.status !== "ACTIVE") {
        throw new UnauthorizedError("User not found or inactive");
      }

      const accessToken = jwt.sign(
        { userId: user._id.toString(), role: user.role },
        env.JWT_SECRET,
        { expiresIn: env.JWT_EXPIRES_IN }
      );
      const newRefreshToken = jwt.sign(
        { userId: user._id.toString(), type: "refresh" },
        env.JWT_REFRESH_SECRET,
        { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
      );

      return {
        accessToken,
        refreshToken: newRefreshToken,
        user: {
          id: user._id.toString(),
          identifier: user.identifier,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status,
        },
      };
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
        throw new UnauthorizedError("Invalid or expired refresh token");
      }
      throw error;
    }
  }

  static async getProfile(userId: string) {
    const db = getDb();
    const user = await db.collection("users").findOne({ _id: toObjectId(userId) });
    if (!user) throw new UnauthorizedError("User not found");

    return {
      id: user._id.toString(),
      identifier: user.identifier,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    };
  }

  static async updateProfile(userId: string, input: UpdateProfileInput) {
    const db = getDb();
    const usersCol = db.collection("users");
    const user = await usersCol.findOne({ _id: toObjectId(userId) });
    if (!user) throw new UnauthorizedError("User not found");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.name !== undefined) updates.name = input.name;
    if (input.identifier !== undefined && input.identifier !== user.identifier) {
      const existing = await usersCol.findOne({ identifier: input.identifier });
      if (existing) throw new ConflictError("Identifier already taken");
      updates.identifier = input.identifier;
    }
    if (input.email !== undefined) {
      const normalizedEmail = input.email.toLowerCase();
      if (normalizedEmail !== user.email) {
        const existing = await usersCol.findOne({ email: normalizedEmail });
        if (existing) throw new ConflictError("Email already taken");
        updates.email = normalizedEmail;
      }
    }

    if (Object.keys(updates).length <= 1) {
      return this.getProfile(userId);
    }

    await usersCol.updateOne(
      { _id: toObjectId(userId) },
      { $set: updates }
    );

    await AuditService.log({
      actorId: userId,
      action: "PROFILE_UPDATED",
      entityType: "User",
      entityId: userId,
      summary: "Profile updated",
      meta: input,
    });

    return this.getProfile(userId);
  }

  static async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const db = getDb();
    const user = await db.collection("users").findOne({ _id: toObjectId(userId) });
    if (!user) throw new UnauthorizedError("User not found");

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Current password is incorrect");

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await db.collection("users").updateOne(
      { _id: toObjectId(userId) },
      { $set: { passwordHash, updatedAt: new Date() } }
    );

    await AuditService.log({
      actorId: userId,
      action: "PASSWORD_CHANGED",
      entityType: "User",
      entityId: userId,
      summary: "Password changed",
    });

    return { success: true };
  }
}
