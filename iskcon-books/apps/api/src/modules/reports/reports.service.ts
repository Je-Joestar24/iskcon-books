import { query } from "../../config";

interface TotalsBySize { SMALL: number; MEDIUM: number; LARGE: number; total: number }
interface PeriodReport {
  period: string;
  bySize: TotalsBySize;
  bySource: { TEMPLE: number; PERSONAL: number };
  byPayment: { FREE: number; PAID: number };
}

export class ReportsService {
  /** Distribution totals. Only APPROVED distributions count. */
  static async getDistributionTotals(options: {
    startDate: Date; endDate: Date; volunteerId?: string;
  }): Promise<PeriodReport> {
    const conditions = ["db.status = 'APPROVED'", "db.created_at >= $1", "db.created_at <= $2"];
    const values: any[] = [options.startDate, options.endDate];
    let idx = 3;

    if (options.volunteerId) {
      conditions.push(`db.volunteer_id = $${idx++}`);
      values.push(options.volunteerId);
    }
    const where = "WHERE " + conditions.join(" AND ");

    const { rows } = await query(
      `SELECT bk.size, db.stock_source, db.payment_type, SUM(dl.quantity)::int AS qty
       FROM distribution_batches db
       JOIN distribution_lines dl ON dl.batch_id = db.id
       JOIN books bk ON bk.id = dl.book_id
       ${where}
       GROUP BY bk.size, db.stock_source, db.payment_type`,
      values
    );

    const bySize: TotalsBySize = { SMALL: 0, MEDIUM: 0, LARGE: 0, total: 0 };
    const bySource = { TEMPLE: 0, PERSONAL: 0 };
    const byPayment = { FREE: 0, PAID: 0 };

    for (const r of rows) {
      const qty = r.qty;
      bySize[r.size as keyof TotalsBySize] += qty;
      bySize.total += qty;
      bySource[r.stock_source as "TEMPLE" | "PERSONAL"] += qty;
      byPayment[r.payment_type as "FREE" | "PAID"] += qty;
    }

    return {
      period: `${options.startDate.toISOString().split("T")[0]} to ${options.endDate.toISOString().split("T")[0]}`,
      bySize, bySource, byPayment,
    };
  }

  static async getSummaryReport(volunteerId?: string) {
    const now = new Date();
    const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);
    const startOfYesterday = new Date(startOfToday); startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    const start7 = new Date(startOfToday); start7.setDate(start7.getDate() - 7);
    const start30 = new Date(startOfToday); start30.setDate(start30.getDate() - 30);

    const [yesterday, last7Days, last30Days] = await Promise.all([
      this.getDistributionTotals({ startDate: startOfYesterday, endDate: startOfToday, volunteerId }),
      this.getDistributionTotals({ startDate: start7, endDate: now, volunteerId }),
      this.getDistributionTotals({ startDate: start30, endDate: now, volunteerId }),
    ]);
    return { yesterday, last7Days, last30Days };
  }

  static async getInventoryReport() {
    const { rows } = await query(
      `SELECT b.id AS book_id, b.title AS book_title, b.size AS book_size,
              COALESCE(SUM(sm.quantity), 0)::int AS current_stock
       FROM books b
       LEFT JOIN stock_movements sm ON sm.book_id = b.id
       WHERE b.is_active = TRUE
       GROUP BY b.id, b.title, b.size, b.sort_order
       ORDER BY b.sort_order ASC`
    );
    return rows.map((r) => ({
      bookId: r.book_id, bookTitle: r.book_title, bookSize: r.book_size, currentStock: r.current_stock,
    }));
  }
}
