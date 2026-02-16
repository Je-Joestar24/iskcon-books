import { query } from "../../config";
import { AuditService } from "../audit/audit.service";

export class LedgerService {
  /** Balance = SUM(amount). Positive = user owes temple. */
  static async getBalance(userId: string) {
    const { rows } = await query(
      "SELECT COALESCE(SUM(amount), 0)::numeric AS balance FROM ledger_entries WHERE user_id = $1",
      [userId]
    );
    return { userId, balance: Number(rows[0].balance) };
  }

  static async getAllBalances() {
    const { rows } = await query(
      `SELECT le.user_id, u.name AS user_name, u.identifier AS user_identifier,
              COALESCE(SUM(le.amount), 0)::numeric AS balance
       FROM ledger_entries le
       JOIN users u ON u.id = le.user_id
       GROUP BY le.user_id, u.name, u.identifier`
    );
    return rows.map((r) => ({
      userId: r.user_id, userName: r.user_name, userIdentifier: r.user_identifier, balance: Number(r.balance),
    }));
  }

  static async getEntries(options: { userId?: string; page?: number; limit?: number }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (options.userId) { conditions.push(`le.user_id = $${idx++}`); values.push(options.userId); }
    const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    const countRes = await query(`SELECT COUNT(*) FROM ledger_entries le ${where}`, values);
    const total = parseInt(countRes.rows[0].count, 10);

    const dataRes = await query(
      `SELECT le.*, u.name AS user_name, u.identifier AS user_identifier
       FROM ledger_entries le
       JOIN users u ON u.id = le.user_id
       ${where}
       ORDER BY le.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    return {
      data: dataRes.rows.map((e) => ({ ...e, amount: Number(e.amount) })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async recordPayment(userId: string, amount: number, description: string, actorId: string) {
    const { rows } = await query(
      `INSERT INTO ledger_entries (user_id, entry_type, amount, reference_type, description)
       VALUES ($1, 'PAYMENT', $2, 'payment', $3) RETURNING *`,
      [userId, -Math.abs(amount), description]
    );
    await AuditService.log({
      actorId,
      action: "LEDGER_PAYMENT_RECORDED",
      entityType: "LedgerEntry",
      entityId: rows[0].id,
      summary: `Payment of $${amount} recorded for user ${userId}`,
      meta: { userId, amount, description },
    });
    return { ...rows[0], amount: Number(rows[0].amount) };
  }
}
