import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma, env } from "../../config";
import {
  UnauthorizedError,
  ConflictError,
  ForbiddenError,
} from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { LoginInput, RegisterInput } from "@iskcon/shared";

const BCRYPT_ROUNDS = 12;

export class AuthService {
  static async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({
      where: { identifier: input.identifier },
    });

    if (existing) {
      throw new ConflictError("Identifier already taken");
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        identifier: input.identifier,
        passwordHash,
        name: input.name,
        role: "VOLUNTEER",
        status: "PENDING",
      },
      select: {
        id: true,
        identifier: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    await AuditService.log({
      actorId: user.id,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: user.id,
      summary: `New user registered: ${user.name} (${user.identifier})`,
    });

    return user;
  }

  static async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { identifier: input.identifier },
    });

    if (!user) {
      throw new UnauthorizedError("Invalid credentials");
    }

    const passwordValid = await bcrypt.compare(
      input.password,
      user.passwordHash
    );

    if (!passwordValid) {
      throw new UnauthorizedError("Invalid credentials");
    }

    if (user.status === "PENDING") {
      throw new ForbiddenError(
        "Account is pending approval. Please contact an admin."
      );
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
      user: {
        id: user.id,
        identifier: user.identifier,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    };
  }

  static async refresh(refreshToken: string) {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
        userId: string;
        type: string;
      };

      if (decoded.type !== "refresh") {
        throw new UnauthorizedError("Invalid refresh token");
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });

      if (!user || user.status !== "ACTIVE") {
        throw new UnauthorizedError("User not found or inactive");
      }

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
        user: {
          id: user.id,
          identifier: user.identifier,
          name: user.name,
          role: user.role,
          status: user.status,
        },
      };
    } catch (error) {
      if (
        error instanceof jwt.JsonWebTokenError ||
        error instanceof jwt.TokenExpiredError
      ) {
        throw new UnauthorizedError("Invalid or expired refresh token");
      }
      throw error;
    }
  }

  static async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        identifier: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    return user;
  }
}
