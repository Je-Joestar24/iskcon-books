import { query, withTransaction } from "../../config";
import { NotFoundError, ForbiddenError, ConflictError, ValidationError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { CreateDistributionInput } from "@iskcon/shared";

export class DistributionsService {
  /**
   * Create a distribution batch with lines.
   * Personal stock → APPROVED immediately. Temple stock → DRAFT.
   */
  static async create(input: CreateDistributionInput, volunteerId: string) {
    const bookIds = input.lines.map((l) => l.bookId);
    const { rows: books } = await query(
      `SELECT b.*, (SELECT pr.price FROM price_rules pr WHERE pr.book_id = b.id AND pr.is_active = TRUE ORDER BY pr.created_at DESC LIMIT 1) AS current_price
       FROM books b WHERE b.id = ANY($1) AND b.is_active = TRUE`,
      [bookIds]
    );

    if (books.length !== bookIds.length) {
      throw new ValidationError("One or more books are invalid or inactive");
    }
    const bookMap = new Map(books.map((b) => [b.id, b]));

    const isPersonal = input.stockSource === "PERSONAL";
    const status = isPersonal ? "APPROVED" : "DRAFT";

    return withTransaction(async (client) => {
      const { rows: batchRows } = await client.query(
        `INSERT INTO distribution_batches (volunteer_id, stock_source, payment_type, session_total, paid_to_temple, payment_method, notes, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [volunteerId, input.stockSource, input.paymentType, input.sessionTotal || null,
         input.paidToTemple ?? null, input.paymentMethod || null, input.notes || null, status]
      );
      const batch = batchRows[0];

      const lines = [];
      for (const line of input.lines) {
        const book = bookMap.get(line.bookId)!;
        const price = book.current_price ? Number(book.current_price) : null;
        const { rows: lineRows } = await client.query(
          `INSERT INTO distribution_lines (batch_id, book_id, quantity, unit_price)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [batch.id, line.bookId, line.quantity, price]
        );
        lines.push({ ...lineRows[0], book: { title: book.title, size: book.size } });
      }

      await AuditService.log({
        actorId: volunteerId,
        action: "DISTRIBUTION_CREATED",
        entityType: "DistributionBatch",
        entityId: batch.id,
        summary: `Distribution created (${input.stockSource}, ${input.paymentType}, ${input.lines.length} books)`,
        meta: { stockSource: input.stockSource, paymentType: input.paymentType, lineCount: input.lines.length, status },
      }, client);

      return { ...batch, lines };
    });
  }

  /** Submit a DRAFT temple-stock distribution: DRAFT → PENDING_APPROVAL */
  static async submit(batchId: string, volunteerId: string) {
    const { rows } = await query("SELECT * FROM distribution_batches WHERE id = $1", [batchId]);
    if (rows.length === 0) throw new NotFoundError("Distribution");
    const batch = rows[0];

    if (batch.volunteer_id !== volunteerId) throw new ForbiddenError("You can only submit your own distributions");
    if (batch.status !== "DRAFT") throw new ConflictError(`Cannot submit distribution with status '${batch.status}'`);
    if (batch.stock_source !== "TEMPLE") throw new ConflictError("Only temple stock distributions need approval");

    const { rows: updated } = await query(
      "UPDATE distribution_batches SET status = 'PENDING_APPROVAL', updated_at = NOW() WHERE id = $1 RETURNING *",
      [batchId]
    );

    await AuditService.log({
      actorId: volunteerId,
      action: "DISTRIBUTION_SUBMITTED",
      entityType: "DistributionBatch",
      entityId: batchId,
      summary: "Distribution submitted for approval",
    });

    return updated[0];
  }

  /**
   * Approve a PENDING_APPROVAL distribution inside a transaction:
   * 1. Update status → APPROVED
   * 2. Create StockMovement entries (reduce inventory)
   * 3. If PAID → create LedgerEntry CHARGE
   * 4. Create AuditEvent
   * Idempotent: rejects if already approved/rejected.
   */
  static async approve(batchId: string, approverId: string) {
    return withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT db.*, json_agg(json_build_object(
            'id', dl.id, 'book_id', dl.book_id, 'quantity', dl.quantity, 'unit_price', dl.unit_price
         )) AS lines
         FROM distribution_batches db
         JOIN distribution_lines dl ON dl.batch_id = db.id
         WHERE db.id = $1
         GROUP BY db.id`,
        [batchId]
      );
      if (rows.length === 0) throw new NotFoundError("Distribution");
      const batch = rows[0];

      if (batch.status === "APPROVED") throw new ConflictError("Distribution is already approved");
      if (batch.status === "REJECTED") throw new ConflictError("Distribution is already rejected");
      if (batch.status !== "PENDING_APPROVAL") throw new ConflictError(`Cannot approve distribution with status '${batch.status}'`);

      // 1. Update status
      await client.query(
        "UPDATE distribution_batches SET status = 'APPROVED', approved_by_id = $1, approved_at = NOW(), updated_at = NOW() WHERE id = $2",
        [approverId, batchId]
      );

      // 2. Create stock movements
      for (const line of batch.lines) {
        await client.query(
          `INSERT INTO stock_movements (book_id, movement_type, quantity, reference_type, reference_id, performed_by_id, notes)
           VALUES ($1, 'DISTRIBUTION_OUT', $2, 'distribution', $3, $4, $5)`,
          [line.book_id, -line.quantity, batchId, approverId, `Distribution approved for batch ${batchId}`]
        );
      }

      // 3. If PAID, create ledger charge
      if (batch.payment_type === "PAID") {
        const totalCharge = batch.lines.reduce((sum: number, l: any) => {
          const price = l.unit_price ? Number(l.unit_price) : 0;
          return sum + price * l.quantity;
        }, 0);

        if (totalCharge > 0) {
          await client.query(
            `INSERT INTO ledger_entries (user_id, entry_type, amount, reference_type, reference_id, description)
             VALUES ($1, 'CHARGE', $2, 'distribution', $3, $4)`,
            [batch.volunteer_id, totalCharge, batchId, `Charge for distribution batch ${batchId}`]
          );
        }
      }

      // 4. Audit
      await AuditService.log({
        actorId: approverId,
        action: "DISTRIBUTION_APPROVED",
        entityType: "DistributionBatch",
        entityId: batchId,
        summary: `Distribution approved (${batch.lines.length} lines)`,
        meta: { volunteerId: batch.volunteer_id, paymentType: batch.payment_type, lineCount: batch.lines.length },
      }, client);

      return { id: batchId, status: "APPROVED" };
    });
  }

  /** Reject: no stock movement, no ledger entry. */
  static async reject(batchId: string, approverId: string, reason?: string) {
    return withTransaction(async (client) => {
      const { rows } = await client.query("SELECT * FROM distribution_batches WHERE id = $1", [batchId]);
      if (rows.length === 0) throw new NotFoundError("Distribution");
      const batch = rows[0];

      if (batch.status === "REJECTED") throw new ConflictError("Distribution is already rejected");
      if (batch.status === "APPROVED") throw new ConflictError("Cannot reject an already approved distribution");
      if (batch.status !== "PENDING_APPROVAL") throw new ConflictError(`Cannot reject distribution with status '${batch.status}'`);

      const newNotes = reason ? `${batch.notes || ""}\nRejection reason: ${reason}`.trim() : batch.notes;
      await client.query(
        "UPDATE distribution_batches SET status = 'REJECTED', approved_by_id = $1, approved_at = NOW(), notes = $2, updated_at = NOW() WHERE id = $3",
        [approverId, newNotes, batchId]
      );

      await AuditService.log({
        actorId: approverId,
        action: "DISTRIBUTION_REJECTED",
        entityType: "DistributionBatch",
        entityId: batchId,
        summary: `Distribution rejected${reason ? `: ${reason}` : ""}`,
        meta: { volunteerId: batch.volunteer_id, reason },
      }, client);

      return { id: batchId, status: "REJECTED" };
    });
  }

  static async findMany(options: { page?: number; limit?: number; volunteerId?: string; status?: string; stockSource?: string }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (options.volunteerId) { conditions.push(`db.volunteer_id = $${idx++}`); values.push(options.volunteerId); }
    if (options.status) { conditions.push(`db.status = $${idx++}`); values.push(options.status); }
    if (options.stockSource) { conditions.push(`db.stock_source = $${idx++}`); values.push(options.stockSource); }

    const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    const countRes = await query(`SELECT COUNT(*) FROM distribution_batches db ${where}`, values);
    const total = parseInt(countRes.rows[0].count, 10);

    const dataRes = await query(
      `SELECT db.*,
              v.name AS volunteer_name, v.identifier AS volunteer_identifier,
              a.name AS approver_name,
              (SELECT json_agg(json_build_object(
                  'id', dl.id, 'bookId', dl.book_id, 'quantity', dl.quantity, 'unitPrice', dl.unit_price,
                  'bookTitle', bk.title, 'bookSize', bk.size
               ))
               FROM distribution_lines dl
               JOIN books bk ON bk.id = dl.book_id
               WHERE dl.batch_id = db.id
              ) AS lines
       FROM distribution_batches db
       JOIN users v ON v.id = db.volunteer_id
       LEFT JOIN users a ON a.id = db.approved_by_id
       ${where}
       ORDER BY db.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    return {
      data: dataRes.rows.map((r) => ({
        id: r.id,
        volunteerId: r.volunteer_id,
        volunteer: { name: r.volunteer_name, identifier: r.volunteer_identifier },
        status: r.status,
        stockSource: r.stock_source,
        paymentType: r.payment_type,
        sessionTotal: r.session_total ? Number(r.session_total) : null,
        paidToTemple: r.paid_to_temple,
        paymentMethod: r.payment_method,
        notes: r.notes,
        approvedBy: r.approver_name ? { name: r.approver_name } : null,
        approvedAt: r.approved_at,
        createdAt: r.created_at,
        lines: r.lines || [],
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async findById(id: string) {
    const { rows } = await query(
      `SELECT db.*,
              v.name AS volunteer_name, v.identifier AS volunteer_identifier,
              a.name AS approver_name,
              (SELECT json_agg(json_build_object(
                  'id', dl.id, 'bookId', dl.book_id, 'quantity', dl.quantity, 'unitPrice', dl.unit_price,
                  'bookTitle', bk.title, 'bookSize', bk.size
               ))
               FROM distribution_lines dl
               JOIN books bk ON bk.id = dl.book_id
               WHERE dl.batch_id = db.id
              ) AS lines
       FROM distribution_batches db
       JOIN users v ON v.id = db.volunteer_id
       LEFT JOIN users a ON a.id = db.approved_by_id
       WHERE db.id = $1`,
      [id]
    );
    if (rows.length === 0) throw new NotFoundError("Distribution");
    const r = rows[0];

    return {
      id: r.id, volunteerId: r.volunteer_id,
      volunteer: { name: r.volunteer_name, identifier: r.volunteer_identifier },
      status: r.status, stockSource: r.stock_source, paymentType: r.payment_type,
      sessionTotal: r.session_total ? Number(r.session_total) : null,
      paidToTemple: r.paid_to_temple, paymentMethod: r.payment_method, notes: r.notes,
      approvedBy: r.approver_name ? { name: r.approver_name } : null,
      approvedAt: r.approved_at, createdAt: r.created_at,
      lines: r.lines || [],
    };
  }
}
