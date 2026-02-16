import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query, env } from "../../config";
import { UnauthorizedError, ConflictError, ForbiddenError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { LoginInput, RegisterInput } from "@iskcon/shared";

const BCRYPT_ROUNDS = 12;

export class AuthService {
  static async register(input: RegisterInput) {
    const { rows: existing } = await query(
      "SELECT id FROM users WHERE identifier = $1",
      [input.identifier]
    );
    if (existing.length > 0) throw new ConflictError("Identifier already taken");

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    const { rows } = await query(
      `INSERT INTO users (identifier, password_hash, name, role, status)
       VALUES ($1, $2, $3, 'VOLUNTEER', 'PENDING')
       RETURNING id, identifier, name, role, status, created_at`,
      [input.identifier, passwordHash, input.name]
    );
    const user = rows[0];

    await AuditService.log({
      actorId: user.id,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: user.id,
      summary: `New user registered: ${user.name} (${user.identifier})`,
    });

    return {
      id: user.id,
      identifier: user.identifier,
      name: user.name,
      role: user.role,
      status: user.status,
      createdAt: user.created_at,
    };
  }

  static async login(input: LoginInput) {
    const { rows } = await query(
      "SELECT * FROM users WHERE identifier = $1",
      [input.identifier]
    );
    if (rows.length === 0) throw new UnauthorizedError("Invalid credentials");

    const user = rows[0];
    const valid = await bcrypt.compare(input.password, user.password_hash);
    if (!valid) throw new UnauthorizedError("Invalid credentials");

    if (user.status === "PENDING") {
      throw new ForbiddenError("Account is pending approval. Please contact an admin.");
    }
    if (user.status === "SUSPENDED") {
      throw new ForbiddenError("Account has been suspended.");
    }

    const accessToken = jwt.sign(
      { userId: user.id, role: user.role },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );
    const refreshToken = jwt.sign(
      { userId: user.id, type: "refresh" },
      env.JWT_REFRESH_SECRET,
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
    );

    return {
      accessToken,
      refreshToken,
      user: { id: user.id, identifier: user.identifier, name: user.name, role: user.role, status: user.status },
    };
  }

  static async refresh(refreshToken: string) {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { userId: string; type: string };
      if (decoded.type !== "refresh") throw new UnauthorizedError("Invalid refresh token");

      const { rows } = await query("SELECT * FROM users WHERE id = $1", [decoded.userId]);
      if (rows.length === 0 || rows[0].status !== "ACTIVE") {
        throw new UnauthorizedError("User not found or inactive");
      }

      const user = rows[0];
      const accessToken = jwt.sign(
        { userId: user.id, role: user.role },
        env.JWT_SECRET,
        { expiresIn: env.JWT_EXPIRES_IN }
      );
      const newRefreshToken = jwt.sign(
        { userId: user.id, type: "refresh" },
        env.JWT_REFRESH_SECRET,
        { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
      );

      return {
        accessToken,
        refreshToken: newRefreshToken,
        user: { id: user.id, identifier: user.identifier, name: user.name, role: user.role, status: user.status },
      };
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
        throw new UnauthorizedError("Invalid or expired refresh token");
      }
      throw error;
    }
  }

  static async getProfile(userId: string) {
    const { rows } = await query(
      "SELECT id, identifier, name, role, status, created_at FROM users WHERE id = $1",
      [userId]
    );
    if (rows.length === 0) throw new UnauthorizedError("User not found");
    const u = rows[0];
    return { id: u.id, identifier: u.identifier, name: u.name, role: u.role, status: u.status, createdAt: u.created_at };
  }
}
