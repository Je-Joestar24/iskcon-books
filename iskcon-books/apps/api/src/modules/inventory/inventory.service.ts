import { query } from "../../config";
import { AuditService } from "../audit/audit.service";

export class InventoryService {
  /** Current stock levels derived from SUM of stock_movements. */
  static async getCurrentStock() {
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

  static async getBookStock(bookId: string) {
    const stockRes = await query(
      "SELECT COALESCE(SUM(quantity), 0)::int AS current_stock FROM stock_movements WHERE book_id = $1",
      [bookId]
    );
    const { rows: movements } = await query(
      `SELECT sm.*, u.name AS performed_by_name
       FROM stock_movements sm
       JOIN users u ON u.id = sm.performed_by_id
       WHERE sm.book_id = $1
       ORDER BY sm.created_at DESC LIMIT 50`,
      [bookId]
    );
    return { bookId, currentStock: stockRes.rows[0].current_stock, recentMovements: movements };
  }

  static async adjust(bookId: string, quantity: number, notes: string, actorId: string) {
    const { rows } = await query(
      `INSERT INTO stock_movements (book_id, movement_type, quantity, reference_type, performed_by_id, notes)
       VALUES ($1, 'ADJUSTMENT', $2, 'manual_adjustment', $3, $4) RETURNING *`,
      [bookId, quantity, actorId, notes]
    );
    await AuditService.log({
      actorId,
      action: "INVENTORY_ADJUSTED",
      entityType: "StockMovement",
      entityId: rows[0].id,
      summary: `Inventory adjusted by ${quantity} for book ${bookId}: ${notes}`,
      meta: { bookId, quantity, notes },
    });
    return rows[0];
  }
}
