import { Prisma } from "@prisma/client";
import { prisma } from "../../config";
import { NotFoundError, ForbiddenError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";

export class UsersService {
  static async findMany(options: {
    page?: number;
    limit?: number;
    role?: string;
    status?: string;
    search?: string;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};
    if (options.role) where.role = options.role as any;
    if (options.status) where.status = options.status as any;
    if (options.search) {
      where.OR = [
        { name: { contains: options.search, mode: "insensitive" } },
        { identifier: { contains: options.search, mode: "insensitive" } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          identifier: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return {
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async findById(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        identifier: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) throw new NotFoundError("User");
    return user;
  }

  static async updateRole(
    userId: string,
    newRole: string,
    actorId: string,
    actorRole: string
  ) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError("User");

    if (newRole === "SUPER_ADMIN" && actorRole !== "SUPER_ADMIN") {
      throw new ForbiddenError("Only SUPER_ADMIN can assign SUPER_ADMIN role");
    }

    const oldRole = user.role;
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role: newRole as any },
      select: {
        id: true,
        identifier: true,
        name: true,
        role: true,
        status: true,
      },
    });

    await AuditService.log({
      actorId,
      action: "USER_ROLE_CHANGED",
      entityType: "User",
      entityId: userId,
      summary: `Role changed from ${oldRole} to ${newRole} for ${user.name}`,
      meta: { oldRole, newRole },
    });

    return updated;
  }

  static async updateStatus(
    userId: string,
    newStatus: string,
    actorId: string
  ) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError("User");

    const oldStatus = user.status;
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { status: newStatus as any },
      select: {
        id: true,
        identifier: true,
        name: true,
        role: true,
        status: true,
      },
    });

    await AuditService.log({
      actorId,
      action: "USER_STATUS_CHANGED",
      entityType: "User",
      entityId: userId,
      summary: `Status changed from ${oldStatus} to ${newStatus} for ${user.name}`,
      meta: { oldStatus, newStatus },
    });

    return updated;
  }
}
