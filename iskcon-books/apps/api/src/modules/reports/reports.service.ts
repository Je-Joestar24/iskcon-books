import { getDb, toObjectId } from "../../config";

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
  /** Distribution totals. Only APPROVED distributions count. */
  static async getDistributionTotals(options: {
    startDate: Date;
    endDate: Date;
    volunteerId?: string;
  }): Promise<PeriodReport> {
    const db = getDb();

    const matchFilter: Record<string, any> = {
      status: "APPROVED",
      createdAt: { $gte: options.startDate, $lte: options.endDate },
    };
    if (options.volunteerId) {
      matchFilter.volunteerId = toObjectId(options.volunteerId);
    }

    const pipeline = [
      { $match: matchFilter },
      { $unwind: "$lines" },
      {
        $group: {
          _id: {
            bookSize: "$lines.bookSize",
            stockSource: "$stockSource",
            paymentType: "$paymentType",
          },
          qty: { $sum: "$lines.quantity" },
        },
      },
    ];

    const rows = await db.collection("distributionBatches").aggregate(pipeline).toArray();

    const bySize: TotalsBySize = { SMALL: 0, MEDIUM: 0, LARGE: 0, total: 0 };
    const bySource = { TEMPLE: 0, PERSONAL: 0 };
    const byPayment = { FREE: 0, PAID: 0 };

    for (const r of rows) {
      const qty = r.qty;
      const size = r._id.bookSize as keyof TotalsBySize;
      if (size in bySize) bySize[size] += qty;
      bySize.total += qty;
      bySource[r._id.stockSource as "TEMPLE" | "PERSONAL"] += qty;
      byPayment[r._id.paymentType as "FREE" | "PAID"] += qty;
    }

    return {
      period: `${options.startDate.toISOString().split("T")[0]} to ${options.endDate.toISOString().split("T")[0]}`,
      bySize,
      bySource,
      byPayment,
    };
  }

  static async getSummaryReport(volunteerId?: string) {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    const start7 = new Date(startOfToday);
    start7.setDate(start7.getDate() - 7);
    const start30 = new Date(startOfToday);
    start30.setDate(start30.getDate() - 30);

    const [yesterday, last7Days, last30Days] = await Promise.all([
      this.getDistributionTotals({ startDate: startOfYesterday, endDate: startOfToday, volunteerId }),
      this.getDistributionTotals({ startDate: start7, endDate: now, volunteerId }),
      this.getDistributionTotals({ startDate: start30, endDate: now, volunteerId }),
    ]);

    return { yesterday, last7Days, last30Days };
  }

  static async getInventoryReport() {
    const db = getDb();

    const pipeline = [
      { $match: { isActive: true } },
      {
        $lookup: {
          from: "stockMovements",
          localField: "_id",
          foreignField: "bookId",
          as: "movements",
        },
      },
      {
        $project: {
          bookId: "$_id",
          bookTitle: "$title",
          bookSize: "$size",
          sortOrder: 1,
          currentStock: {
            $reduce: {
              input: "$movements",
              initialValue: 0,
              in: { $add: ["$$value", "$$this.quantity"] },
            },
          },
        },
      },
      { $sort: { sortOrder: 1 as const } },
    ];

    const rows = await db.collection("books").aggregate(pipeline).toArray();
    return rows.map((r) => ({
      bookId: r.bookId.toString(),
      bookTitle: r.bookTitle,
      bookSize: r.bookSize,
      currentStock: r.currentStock,
    }));
  }
}
