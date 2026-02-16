import { Prisma } from "@prisma/client";
import { prisma } from "../../config";
import { NotFoundError, ConflictError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";

export class PurchasesService {
  static async create(
    data: {
      supplier?: string;
      notes?: string;
      lines: { bookId: string; quantity: number; unitCost?: number }[];
    },
    actorId: string
  ) {
    const totalAmount = data.lines.reduce(
      (sum, l) => sum + (l.unitCost || 0) * l.quantity,
      0
    );

    const po = await prisma.purchaseOrder.create({
      data: {
        supplier: data.supplier,
        notes: data.notes,
        totalAmount,
        status: "DRAFT",
        lines: {
          create: data.lines.map((l) => ({
            bookId: l.bookId,
            quantity: l.quantity,
            unitCost: l.unitCost,
          })),
        },
      },
      include: { lines: true },
    });

    await AuditService.log({
      actorId,
      action: "PURCHASE_ORDER_CREATED",
      entityType: "PurchaseOrder",
      entityId: po.id,
      summary: `Purchase order created: ${data.lines.length} line items`,
      meta: { supplier: data.supplier, totalAmount },
    });

    return po;
  }

  static async receive(poId: string, actorId: string) {
    return prisma.$transaction(async (tx) => {
      const po = await tx.purchaseOrder.findUnique({
        where: { id: poId },
        include: { lines: true },
      });

      if (!po) throw new NotFoundError("Purchase order");
      if (po.status === "RECEIVED") {
        throw new ConflictError("Purchase order already received");
      }
      if (po.status === "CANCELLED") {
        throw new ConflictError("Purchase order is cancelled");
      }

      await tx.purchaseOrder.update({
        where: { id: poId },
        data: { status: "RECEIVED", receivedAt: new Date() },
      });

      for (const line of po.lines) {
        await tx.stockMovement.create({
          data: {
            bookId: line.bookId,
            movementType: "PURCHASE_IN",
            quantity: line.quantity,
            referenceType: "purchase_order",
            referenceId: poId,
            performedById: actorId,
            notes: `Received from PO ${poId}`,
          },
        });
      }

      await AuditService.log(
        {
          actorId,
          action: "PURCHASE_ORDER_RECEIVED",
          entityType: "PurchaseOrder",
          entityId: poId,
          summary: `Purchase order received: ${po.lines.length} line items`,
        },
        tx
      );

      return po;
    });
  }

  static async findMany(options: {
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.PurchaseOrderWhereInput = {};
    if (options.status) where.status = options.status;

    const [orders, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where,
        include: { lines: true },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.purchaseOrder.count({ where }),
    ]);

    return {
      data: orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
