import { prisma } from "../../config";
import { Prisma } from "@prisma/client";

interface TotalsBySize {
  SMALL: number;
  MEDIUM: number;
  LARGE: number;
  total: number;
}

interface PeriodReport {
  period: string;
  bySize: TotalsBySize;
  bySource: { TEMPLE: number; PERSONAL: number };
  byPayment: { FREE: number; PAID: number };
}

export class ReportsService {
  /**
   * Distribution totals for a given date range.
   * Only APPROVED distributions count for temple stock.
   * Personal stock distributions are always APPROVED on creation.
   */
  static async getDistributionTotals(options: {
    startDate: Date;
    endDate: Date;
    volunteerId?: string;
  }): Promise<PeriodReport> {
    const where: Prisma.DistributionBatchWhereInput = {
      status: "APPROVED",
      createdAt: {
        gte: options.startDate,
        lte: options.endDate,
      },
    };

    if (options.volunteerId) {
      where.volunteerId = options.volunteerId;
    }

    const batches = await prisma.distributionBatch.findMany({
      where,
      include: {
        lines: {
          include: { book: { select: { size: true } } },
        },
      },
    });

    const bySize: TotalsBySize = { SMALL: 0, MEDIUM: 0, LARGE: 0, total: 0 };
    const bySource = { TEMPLE: 0, PERSONAL: 0 };
    const byPayment = { FREE: 0, PAID: 0 };

    for (const batch of batches) {
      for (const line of batch.lines) {
        const qty = line.quantity;
        bySize[line.book.size] += qty;
        bySize.total += qty;
        bySource[batch.stockSource] += qty;
        byPayment[batch.paymentType] += qty;
      }
    }

    return {
      period: `${options.startDate.toISOString().split("T")[0]} to ${options.endDate.toISOString().split("T")[0]}`,
      bySize,
      bySource,
      byPayment,
    };
  }

  /**
   * Summary report with yesterday, last 7 days, and last 30 days.
   */
  static async getSummaryReport(volunteerId?: string) {
    const now = new Date();

    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    const start7Days = new Date(startOfToday);
    start7Days.setDate(start7Days.getDate() - 7);

    const start30Days = new Date(startOfToday);
    start30Days.setDate(start30Days.getDate() - 30);

    const [yesterday, last7Days, last30Days] = await Promise.all([
      this.getDistributionTotals({
        startDate: startOfYesterday,
        endDate: startOfToday,
        volunteerId,
      }),
      this.getDistributionTotals({
        startDate: start7Days,
        endDate: now,
        volunteerId,
      }),
      this.getDistributionTotals({
        startDate: start30Days,
        endDate: now,
        volunteerId,
      }),
    ]);

    return { yesterday, last7Days, last30Days };
  }

  /**
   * Inventory summary report.
   */
  static async getInventoryReport() {
    const movements = await prisma.stockMovement.groupBy({
      by: ["bookId"],
      _sum: { quantity: true },
    });

    const books = await prisma.book.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    const movementMap = new Map(
      movements.map((m) => [m.bookId, m._sum.quantity ?? 0])
    );

    return books.map((book) => ({
      bookId: book.id,
      bookTitle: book.title,
      bookSize: book.size,
      currentStock: movementMap.get(book.id) ?? 0,
    }));
  }
}
