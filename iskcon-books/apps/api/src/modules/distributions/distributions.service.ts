import { Prisma } from "@prisma/client";
import { prisma } from "../../config";
import {
  NotFoundError,
  ForbiddenError,
  ConflictError,
  ValidationError,
} from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { CreateDistributionInput } from "@iskcon/shared";

export class DistributionsService {
  /**
   * Create a distribution batch with lines.
   * - Personal stock: saved as APPROVED immediately (no inventory/ledger impact).
   * - Temple stock: saved as DRAFT for later submission.
   */
  static async create(input: CreateDistributionInput, volunteerId: string) {
    const bookIds = input.lines.map((l) => l.bookId);
    const books = await prisma.book.findMany({
      where: { id: { in: bookIds }, isActive: true },
      include: {
        priceRules: {
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (books.length !== bookIds.length) {
      throw new ValidationError("One or more books are invalid or inactive");
    }

    const bookMap = new Map(books.map((b) => [b.id, b]));

    const isPersonal = input.stockSource === "PERSONAL";
    const status = isPersonal ? "APPROVED" : "DRAFT";

    const batch = await prisma.distributionBatch.create({
      data: {
        volunteerId,
        stockSource: input.stockSource as any,
        paymentType: input.paymentType as any,
        sessionTotal: input.sessionTotal,
        paidToTemple: input.paidToTemple,
        paymentMethod: input.paymentMethod,
        notes: input.notes,
        status: status as any,
        lines: {
          create: input.lines.map((line) => {
            const book = bookMap.get(line.bookId)!;
            const currentPrice = book.priceRules[0]
              ? Number(book.priceRules[0].price)
              : null;
            return {
              bookId: line.bookId,
              quantity: line.quantity,
              unitPrice: currentPrice,
            };
          }),
        },
      },
      include: {
        lines: { include: { book: true } },
        volunteer: { select: { id: true, name: true, identifier: true } },
      },
    });

    await AuditService.log({
      actorId: volunteerId,
      action: "DISTRIBUTION_CREATED",
      entityType: "DistributionBatch",
      entityId: batch.id,
      summary: `Distribution created (${input.stockSource}, ${input.paymentType}, ${input.lines.length} books)`,
      meta: {
        stockSource: input.stockSource,
        paymentType: input.paymentType,
        lineCount: input.lines.length,
        status,
      },
    });

    return batch;
  }

  /**
   * Submit a DRAFT temple-stock distribution for approval.
   * Transitions: DRAFT -> PENDING_APPROVAL
   */
  static async submit(batchId: string, volunteerId: string) {
    const batch = await prisma.distributionBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) throw new NotFoundError("Distribution");
    if (batch.volunteerId !== volunteerId) {
      throw new ForbiddenError("You can only submit your own distributions");
    }
    if (batch.status !== "DRAFT") {
      throw new ConflictError(
        `Cannot submit distribution with status '${batch.status}'`
      );
    }
    if (batch.stockSource !== "TEMPLE") {
      throw new ConflictError("Only temple stock distributions need approval");
    }

    const updated = await prisma.distributionBatch.update({
      where: { id: batchId },
      data: { status: "PENDING_APPROVAL" },
      include: {
        lines: { include: { book: true } },
        volunteer: { select: { id: true, name: true } },
      },
    });

    await AuditService.log({
      actorId: volunteerId,
      action: "DISTRIBUTION_SUBMITTED",
      entityType: "DistributionBatch",
      entityId: batchId,
      summary: `Distribution submitted for approval`,
    });

    return updated;
  }

  /**
   * Approve a PENDING_APPROVAL distribution.
   * Within a single transaction:
   *   1. Update status to APPROVED
   *   2. Create StockMovement entries (reduce temple inventory)
   *   3. If PAID, create LedgerEntry CHARGE
   *   4. Create AuditEvent
   *
   * Idempotent: rejects if already approved/rejected.
   */
  static async approve(batchId: string, approverId: string) {
    return prisma.$transaction(async (tx) => {
      const batch = await tx.distributionBatch.findUnique({
        where: { id: batchId },
        include: { lines: { include: { book: true } } },
      });

      if (!batch) throw new NotFoundError("Distribution");

      if (batch.status === "APPROVED") {
        throw new ConflictError("Distribution is already approved");
      }
      if (batch.status === "REJECTED") {
        throw new ConflictError("Distribution is already rejected");
      }
      if (batch.status !== "PENDING_APPROVAL") {
        throw new ConflictError(
          `Cannot approve distribution with status '${batch.status}'`
        );
      }

      // 1. Update status
      const updated = await tx.distributionBatch.update({
        where: { id: batchId },
        data: {
          status: "APPROVED",
          approvedById: approverId,
          approvedAt: new Date(),
        },
      });

      // 2. Create stock movements (reduce inventory for each line)
      for (const line of batch.lines) {
        await tx.stockMovement.create({
          data: {
            bookId: line.bookId,
            movementType: "DISTRIBUTION_OUT",
            quantity: -line.quantity,
            referenceType: "distribution",
            referenceId: batchId,
            performedById: approverId,
            notes: `Distribution approved for batch ${batchId}`,
          },
        });
      }

      // 3. If PAID, create ledger charge against the volunteer
      if (batch.paymentType === "PAID") {
        const totalCharge = batch.lines.reduce((sum, line) => {
          const price = line.unitPrice ? Number(line.unitPrice) : 0;
          return sum + price * line.quantity;
        }, 0);

        if (totalCharge > 0) {
          await tx.ledgerEntry.create({
            data: {
              userId: batch.volunteerId,
              entryType: "CHARGE",
              amount: totalCharge,
              referenceType: "distribution",
              referenceId: batchId,
              description: `Charge for distribution batch ${batchId}`,
            },
          });
        }
      }

      // 4. Audit
      await AuditService.log(
        {
          actorId: approverId,
          action: "DISTRIBUTION_APPROVED",
          entityType: "DistributionBatch",
          entityId: batchId,
          summary: `Distribution approved (${batch.lines.length} lines)`,
          meta: {
            volunteerId: batch.volunteerId,
            paymentType: batch.paymentType,
            lineCount: batch.lines.length,
          },
        },
        tx
      );

      return updated;
    });
  }

  /**
   * Reject a PENDING_APPROVAL distribution.
   * No stock movement, no ledger entry.
   */
  static async reject(
    batchId: string,
    approverId: string,
    reason?: string
  ) {
    return prisma.$transaction(async (tx) => {
      const batch = await tx.distributionBatch.findUnique({
        where: { id: batchId },
      });

      if (!batch) throw new NotFoundError("Distribution");

      if (batch.status === "REJECTED") {
        throw new ConflictError("Distribution is already rejected");
      }
      if (batch.status === "APPROVED") {
        throw new ConflictError("Cannot reject an already approved distribution");
      }
      if (batch.status !== "PENDING_APPROVAL") {
        throw new ConflictError(
          `Cannot reject distribution with status '${batch.status}'`
        );
      }

      const updated = await tx.distributionBatch.update({
        where: { id: batchId },
        data: {
          status: "REJECTED",
          approvedById: approverId,
          approvedAt: new Date(),
          notes: reason
            ? `${batch.notes || ""}\nRejection reason: ${reason}`.trim()
            : batch.notes,
        },
      });

      await AuditService.log(
        {
          actorId: approverId,
          action: "DISTRIBUTION_REJECTED",
          entityType: "DistributionBatch",
          entityId: batchId,
          summary: `Distribution rejected${reason ? `: ${reason}` : ""}`,
          meta: { volunteerId: batch.volunteerId, reason },
        },
        tx
      );

      return updated;
    });
  }

  static async findMany(options: {
    page?: number;
    limit?: number;
    volunteerId?: string;
    status?: string;
    stockSource?: string;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.DistributionBatchWhereInput = {};
    if (options.volunteerId) where.volunteerId = options.volunteerId;
    if (options.status) where.status = options.status as any;
    if (options.stockSource) where.stockSource = options.stockSource as any;

    const [batches, total] = await Promise.all([
      prisma.distributionBatch.findMany({
        where,
        include: {
          lines: { include: { book: true } },
          volunteer: { select: { id: true, name: true, identifier: true } },
          approvedBy: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.distributionBatch.count({ where }),
    ]);

    return {
      data: batches,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async findById(id: string) {
    const batch = await prisma.distributionBatch.findUnique({
      where: { id },
      include: {
        lines: { include: { book: true } },
        volunteer: { select: { id: true, name: true, identifier: true } },
        approvedBy: { select: { id: true, name: true } },
      },
    });

    if (!batch) throw new NotFoundError("Distribution");
    return batch;
  }
}
