import { PrismaClient, Prisma } from "@prisma/client";
import { prisma } from "../../config";

interface CreateAuditEventParams {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  meta?: Record<string, unknown>;
}

export class AuditService {
  /**
   * Create an audit event. Can be used inside a Prisma transaction
   * by passing the transaction client.
   */
  static async log(
    params: CreateAuditEventParams,
    tx?: Prisma.TransactionClient
  ) {
    const client = tx || prisma;
    return client.auditEvent.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        summary: params.summary,
        meta: params.meta ?? Prisma.JsonNull,
      },
    });
  }

  static async findMany(options: {
    page?: number;
    limit?: number;
    actorId?: string;
    action?: string;
    entityType?: string;
    entityId?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditEventWhereInput = {};

    if (options.actorId) where.actorId = options.actorId;
    if (options.action) where.action = options.action;
    if (options.entityType) where.entityType = options.entityType;
    if (options.entityId) where.entityId = options.entityId;
    if (options.startDate || options.endDate) {
      where.createdAt = {};
      if (options.startDate) where.createdAt.gte = options.startDate;
      if (options.endDate) where.createdAt.lte = options.endDate;
    }

    const [events, total] = await Promise.all([
      prisma.auditEvent.findMany({
        where,
        include: {
          actor: { select: { id: true, name: true, identifier: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.auditEvent.count({ where }),
    ]);

    return {
      data: events,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
