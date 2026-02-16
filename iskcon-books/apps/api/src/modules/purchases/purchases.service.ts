import { query, withTransaction } from "../../config";
import { NotFoundError, ConflictError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";

export class PurchasesService {
  static async create(
    data: { supplier?: string; notes?: string; lines: { bookId: string; quantity: number; unitCost?: number }[] },
    actorId: string
  ) {
    const totalAmount = data.lines.reduce((s, l) => s + (l.unitCost || 0) * l.quantity, 0);

    return withTransaction(async (client) => {
      const { rows: poRows } = await client.query(
        `INSERT INTO purchase_orders (supplier, notes, total_amount, status)
         VALUES ($1, $2, $3, 'DRAFT') RETURNING *`,
        [data.supplier || null, data.notes || null, totalAmount]
      );
      const po = poRows[0];

      const lines = [];
      for (const l of data.lines) {
        const { rows } = await client.query(
          `INSERT INTO purchase_order_lines (purchase_order_id, book_id, quantity, unit_cost)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [po.id, l.bookId, l.quantity, l.unitCost || null]
        );
        lines.push(rows[0]);
      }

      await AuditService.log({
        actorId,
        action: "PURCHASE_ORDER_CREATED",
        entityType: "PurchaseOrder",
        entityId: po.id,
        summary: `Purchase order created: ${data.lines.length} line items`,
        meta: { supplier: data.supplier, totalAmount },
      }, client);

      return { ...po, lines };
    });
  }

  static async receive(poId: string, actorId: string) {
    return withTransaction(async (client) => {
      const { rows } = await client.query("SELECT * FROM purchase_orders WHERE id = $1", [poId]);
      if (rows.length === 0) throw new NotFoundError("Purchase order");
      const po = rows[0];

      if (po.status === "RECEIVED") throw new ConflictError("Purchase order already received");
      if (po.status === "CANCELLED") throw new ConflictError("Purchase order is cancelled");

      await client.query(
        "UPDATE purchase_orders SET status = 'RECEIVED', received_at = NOW(), updated_at = NOW() WHERE id = $1",
        [poId]
      );

      const { rows: lines } = await client.query(
        "SELECT * FROM purchase_order_lines WHERE purchase_order_id = $1", [poId]
      );

      for (const line of lines) {
        await client.query(
          `INSERT INTO stock_movements (book_id, movement_type, quantity, reference_type, reference_id, performed_by_id, notes)
           VALUES ($1, 'PURCHASE_IN', $2, 'purchase_order', $3, $4, $5)`,
          [line.book_id, line.quantity, poId, actorId, `Received from PO ${poId}`]
        );
      }

      await AuditService.log({
        actorId,
        action: "PURCHASE_ORDER_RECEIVED",
        entityType: "PurchaseOrder",
        entityId: poId,
        summary: `Purchase order received: ${lines.length} line items`,
      }, client);

      return { ...po, lines };
    });
  }

  static async findMany(options: { status?: string; page?: number; limit?: number }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;
    if (options.status) { conditions.push(`po.status = $${idx++}`); values.push(options.status); }
    const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    const countRes = await query(`SELECT COUNT(*) FROM purchase_orders po ${where}`, values);
    const total = parseInt(countRes.rows[0].count, 10);

    const dataRes = await query(
      `SELECT po.*,
              (SELECT json_agg(json_build_object('id', pol.id, 'book_id', pol.book_id, 'quantity', pol.quantity, 'unit_cost', pol.unit_cost))
               FROM purchase_order_lines pol WHERE pol.purchase_order_id = po.id) AS lines
       FROM purchase_orders po ${where}
       ORDER BY po.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    return {
      data: dataRes.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
