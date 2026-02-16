import { Prisma } from "@prisma/client";
import { prisma } from "../../config";
import { AuditService } from "../audit/audit.service";

export class LedgerService {
  /**
   * Get balance for a user (derived from SUM of LedgerEntry amounts).
   * Positive balance = user owes temple.
   */
  static async getBalance(userId: string) {
    const result = await prisma.ledgerEntry.aggregate({
      where: { userId },
      _sum: { amount: true },
    });

    return {
      userId,
      balance: Number(result._sum.amount ?? 0),
    };
  }

  /**
   * Get all balances (admin view).
   */
  static async getAllBalances() {
    const balances = await prisma.ledgerEntry.groupBy({
      by: ["userId"],
      _sum: { amount: true },
    });

    const userIds = balances.map((b) => b.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, identifier: true },
    });

    const userMap = new Map(users.map((u) => [u.id, u]));

    return balances.map((b) => ({
      userId: b.userId,
      userName: userMap.get(b.userId)?.name ?? "Unknown",
      userIdentifier: userMap.get(b.userId)?.identifier ?? "Unknown",
      balance: Number(b._sum.amount ?? 0),
    }));
  }

  /**
   * Get ledger entries for a user.
   */
  static async getEntries(options: {
    userId?: string;
    page?: number;
    limit?: number;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.LedgerEntryWhereInput = {};
    if (options.userId) where.userId = options.userId;

    const [entries, total] = await Promise.all([
      prisma.ledgerEntry.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, identifier: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.ledgerEntry.count({ where }),
    ]);

    return {
      data: entries.map((e) => ({
        ...e,
        amount: Number(e.amount),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Record a payment from a volunteer.
   */
  static async recordPayment(
    userId: string,
    amount: number,
    description: string,
    actorId: string
  ) {
    const entry = await prisma.ledgerEntry.create({
      data: {
        userId,
        entryType: "PAYMENT",
        amount: -Math.abs(amount),
        referenceType: "payment",
        description,
      },
    });

    await AuditService.log({
      actorId,
      action: "LEDGER_PAYMENT_RECORDED",
      entityType: "LedgerEntry",
      entityId: entry.id,
      summary: `Payment of $${amount} recorded for user ${userId}`,
      meta: { userId, amount, description },
    });

    return { ...entry, amount: Number(entry.amount) };
  }
}
