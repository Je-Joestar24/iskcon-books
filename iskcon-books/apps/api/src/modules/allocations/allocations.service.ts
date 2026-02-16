import { Prisma } from "@prisma/client";
import { prisma } from "../../config";
import { NotFoundError, ConflictError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";

export class AllocationsService {
  static async create(
    volunteerId: string,
    bookId: string,
    quantity: number,
    actorId: string
  ) {
    const allocation = await prisma.allocation.create({
      data: {
        volunteerId,
        bookId,
        quantity,
        status: "PENDING",
      },
      include: {
        volunteer: { select: { id: true, name: true } },
        book: { select: { id: true, title: true, size: true } },
      },
    });

    await AuditService.log({
      actorId,
      action: "ALLOCATION_CREATED",
      entityType: "Allocation",
      entityId: allocation.id,
      summary: `Allocation of ${quantity} books created for volunteer`,
      meta: { volunteerId, bookId, quantity },
    });

    return allocation;
  }

  static async approve(allocationId: string, approverId: string) {
    return prisma.$transaction(async (tx) => {
      const allocation = await tx.allocation.findUnique({
        where: { id: allocationId },
        include: { book: true },
      });

      if (!allocation) throw new NotFoundError("Allocation");
      if (allocation.status !== "PENDING") {
        throw new ConflictError(
          `Cannot approve allocation with status '${allocation.status}'`
        );
      }

      const updated = await tx.allocation.update({
        where: { id: allocationId },
        data: {
          status: "APPROVED",
          approvedById: approverId,
          approvedAt: new Date(),
        },
      });

      await tx.stockMovement.create({
        data: {
          bookId: allocation.bookId,
          movementType: "ALLOCATION_OUT",
          quantity: -allocation.quantity,
          referenceType: "allocation",
          referenceId: allocationId,
          performedById: approverId,
          notes: `Allocated to volunteer ${allocation.volunteerId}`,
        },
      });

      const priceRule = await tx.priceRule.findFirst({
        where: { bookId: allocation.bookId, isActive: true },
        orderBy: { createdAt: "desc" },
      });

      if (priceRule) {
        const chargeAmount =
          Number(priceRule.price) * allocation.quantity;
        await tx.ledgerEntry.create({
          data: {
            userId: allocation.volunteerId,
            entryType: "CHARGE",
            amount: chargeAmount,
            referenceType: "allocation",
            referenceId: allocationId,
            description: `Allocation charge: ${allocation.quantity}x ${allocation.book.title}`,
          },
        });
      }

      await AuditService.log(
        {
          actorId: approverId,
          action: "ALLOCATION_APPROVED",
          entityType: "Allocation",
          entityId: allocationId,
          summary: `Allocation approved: ${allocation.quantity}x ${allocation.book.title}`,
          meta: {
            volunteerId: allocation.volunteerId,
            bookId: allocation.bookId,
            quantity: allocation.quantity,
          },
        },
        tx
      );

      return updated;
    });
  }

  static async reject(allocationId: string, approverId: string) {
    return prisma.$transaction(async (tx) => {
      const allocation = await tx.allocation.findUnique({
        where: { id: allocationId },
      });

      if (!allocation) throw new NotFoundError("Allocation");
      if (allocation.status !== "PENDING") {
        throw new ConflictError(
          `Cannot reject allocation with status '${allocation.status}'`
        );
      }

      const updated = await tx.allocation.update({
        where: { id: allocationId },
        data: {
          status: "REJECTED",
          approvedById: approverId,
          approvedAt: new Date(),
        },
      });

      await AuditService.log(
        {
          actorId: approverId,
          action: "ALLOCATION_REJECTED",
          entityType: "Allocation",
          entityId: allocationId,
          summary: `Allocation rejected`,
        },
        tx
      );

      return updated;
    });
  }

  static async findMany(options: {
    volunteerId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.AllocationWhereInput = {};
    if (options.volunteerId) where.volunteerId = options.volunteerId;
    if (options.status) where.status = options.status;

    const [allocations, total] = await Promise.all([
      prisma.allocation.findMany({
        where,
        include: {
          volunteer: { select: { id: true, name: true } },
          book: { select: { id: true, title: true, size: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.allocation.count({ where }),
    ]);

    return {
      data: allocations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
