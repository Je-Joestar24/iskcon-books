import { query, withTransaction } from "../../config";
import { NotFoundError, ConflictError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";

export class AllocationsService {
  static async create(volunteerId: string, bookId: string, quantity: number, actorId: string) {
    const { rows } = await query(
      `INSERT INTO allocations (volunteer_id, book_id, quantity, status)
       VALUES ($1, $2, $3, 'PENDING') RETURNING *`,
      [volunteerId, bookId, quantity]
    );
    const alloc = rows[0];

    const { rows: bookRows } = await query("SELECT title, size FROM books WHERE id = $1", [bookId]);
    const { rows: userRows } = await query("SELECT name FROM users WHERE id = $1", [volunteerId]);

    await AuditService.log({
      actorId,
      action: "ALLOCATION_CREATED",
      entityType: "Allocation",
      entityId: alloc.id,
      summary: `Allocation of ${quantity} books created for volunteer`,
      meta: { volunteerId, bookId, quantity },
    });

    return { ...alloc, volunteer: userRows[0], book: bookRows[0] };
  }

  static async approve(allocationId: string, approverId: string) {
    return withTransaction(async (client) => {
      const { rows } = await client.query("SELECT * FROM allocations WHERE id = $1", [allocationId]);
      if (rows.length === 0) throw new NotFoundError("Allocation");
      const alloc = rows[0];

      if (alloc.status !== "PENDING") throw new ConflictError(`Cannot approve allocation with status '${alloc.status}'`);

      await client.query(
        "UPDATE allocations SET status = 'APPROVED', approved_by_id = $1, approved_at = NOW() WHERE id = $2",
        [approverId, allocationId]
      );

      await client.query(
        `INSERT INTO stock_movements (book_id, movement_type, quantity, reference_type, reference_id, performed_by_id, notes)
         VALUES ($1, 'ALLOCATION_OUT', $2, 'allocation', $3, $4, $5)`,
        [alloc.book_id, -alloc.quantity, allocationId, approverId, `Allocated to volunteer ${alloc.volunteer_id}`]
      );

      const { rows: priceRows } = await client.query(
        "SELECT price FROM price_rules WHERE book_id = $1 AND is_active = TRUE ORDER BY created_at DESC LIMIT 1",
        [alloc.book_id]
      );
      if (priceRows.length > 0) {
        const charge = Number(priceRows[0].price) * alloc.quantity;
        await client.query(
          `INSERT INTO ledger_entries (user_id, entry_type, amount, reference_type, reference_id, description)
           VALUES ($1, 'CHARGE', $2, 'allocation', $3, $4)`,
          [alloc.volunteer_id, charge, allocationId, `Allocation charge: ${alloc.quantity} books`]
        );
      }

      const { rows: bookRows } = await client.query("SELECT title FROM books WHERE id = $1", [alloc.book_id]);
      await AuditService.log({
        actorId: approverId,
        action: "ALLOCATION_APPROVED",
        entityType: "Allocation",
        entityId: allocationId,
        summary: `Allocation approved: ${alloc.quantity}x ${bookRows[0]?.title}`,
        meta: { volunteerId: alloc.volunteer_id, bookId: alloc.book_id, quantity: alloc.quantity },
      }, client);

      return { id: allocationId, status: "APPROVED" };
    });
  }

  static async reject(allocationId: string, approverId: string) {
    return withTransaction(async (client) => {
      const { rows } = await client.query("SELECT * FROM allocations WHERE id = $1", [allocationId]);
      if (rows.length === 0) throw new NotFoundError("Allocation");
      if (rows[0].status !== "PENDING") throw new ConflictError(`Cannot reject allocation with status '${rows[0].status}'`);

      await client.query(
        "UPDATE allocations SET status = 'REJECTED', approved_by_id = $1, approved_at = NOW() WHERE id = $2",
        [approverId, allocationId]
      );

      await AuditService.log({
        actorId: approverId,
        action: "ALLOCATION_REJECTED",
        entityType: "Allocation",
        entityId: allocationId,
        summary: "Allocation rejected",
      }, client);

      return { id: allocationId, status: "REJECTED" };
    });
  }

  static async findMany(options: { volunteerId?: string; status?: string; page?: number; limit?: number }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;
    if (options.volunteerId) { conditions.push(`a.volunteer_id = $${idx++}`); values.push(options.volunteerId); }
    if (options.status) { conditions.push(`a.status = $${idx++}`); values.push(options.status); }
    const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    const countRes = await query(`SELECT COUNT(*) FROM allocations a ${where}`, values);
    const total = parseInt(countRes.rows[0].count, 10);

    const dataRes = await query(
      `SELECT a.*, u.name AS volunteer_name, b.title AS book_title, b.size AS book_size
       FROM allocations a
       JOIN users u ON u.id = a.volunteer_id
       JOIN books b ON b.id = a.book_id
       ${where}
       ORDER BY a.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    return {
      data: dataRes.rows.map((r) => ({
        ...r, volunteer: { id: r.volunteer_id, name: r.volunteer_name },
        book: { id: r.book_id, title: r.book_title, size: r.book_size },
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
