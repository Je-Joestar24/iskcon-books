import { query } from "../../config";
import { NotFoundError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { CreateBookInput, UpdateBookInput } from "@iskcon/shared";

export class BooksService {
  static async findMany(options: { page?: number; limit?: number; size?: string; search?: string; activeOnly?: boolean }) {
    const page = options.page || 1;
    const limit = options.limit || 100;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (options.size) { conditions.push(`b.size = $${idx++}`); values.push(options.size); }
    if (options.activeOnly !== false) { conditions.push(`b.is_active = TRUE`); }
    if (options.search) {
      conditions.push(`(b.title ILIKE $${idx} OR b.author ILIKE $${idx})`);
      values.push(`%${options.search}%`);
      idx++;
    }

    const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    const countRes = await query(`SELECT COUNT(*) FROM books b ${where}`, values);
    const total = parseInt(countRes.rows[0].count, 10);

    const dataRes = await query(
      `SELECT b.*,
              (SELECT pr.price FROM price_rules pr
               WHERE pr.book_id = b.id AND pr.is_active = TRUE
               ORDER BY pr.created_at DESC LIMIT 1) AS current_price
       FROM books b
       ${where}
       ORDER BY b.sort_order ASC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    return {
      data: dataRes.rows.map((b) => ({
        id: b.id, title: b.title, author: b.author, size: b.size, sku: b.sku,
        isActive: b.is_active, sortOrder: b.sort_order,
        currentPrice: b.current_price ? Number(b.current_price) : null,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async findById(id: string) {
    const { rows } = await query("SELECT * FROM books WHERE id = $1", [id]);
    if (rows.length === 0) throw new NotFoundError("Book");
    const b = rows[0];

    const { rows: prices } = await query(
      "SELECT * FROM price_rules WHERE book_id = $1 ORDER BY created_at DESC LIMIT 5", [id]
    );
    const activePrice = prices.find((p) => p.is_active);

    return {
      id: b.id, title: b.title, author: b.author, size: b.size, sku: b.sku,
      isActive: b.is_active, sortOrder: b.sort_order,
      currentPrice: activePrice ? Number(activePrice.price) : null,
      priceRules: prices,
    };
  }

  static async create(input: CreateBookInput, actorId: string) {
    const { rows } = await query(
      `INSERT INTO books (title, author, size, sku, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [input.title, input.author || null, input.size, input.sku || null, input.sortOrder || 0]
    );
    const book = rows[0];

    await AuditService.log({
      actorId,
      action: "BOOK_CREATED",
      entityType: "Book",
      entityId: book.id,
      summary: `Book created: ${book.title} (${book.size})`,
      meta: { title: book.title, size: book.size, sku: book.sku },
    });

    return book;
  }

  static async update(id: string, input: UpdateBookInput, actorId: string) {
    const { rows: existing } = await query("SELECT * FROM books WHERE id = $1", [id]);
    if (existing.length === 0) throw new NotFoundError("Book");

    const sets: string[] = [];
    const vals: any[] = [];
    let idx = 1;

    if (input.title !== undefined) { sets.push(`title = $${idx++}`); vals.push(input.title); }
    if (input.author !== undefined) { sets.push(`author = $${idx++}`); vals.push(input.author); }
    if (input.size !== undefined) { sets.push(`size = $${idx++}`); vals.push(input.size); }
    if (input.sku !== undefined) { sets.push(`sku = $${idx++}`); vals.push(input.sku); }
    if (input.sortOrder !== undefined) { sets.push(`sort_order = $${idx++}`); vals.push(input.sortOrder); }
    if (input.isActive !== undefined) { sets.push(`is_active = $${idx++}`); vals.push(input.isActive); }
    sets.push(`updated_at = NOW()`);

    const { rows } = await query(
      `UPDATE books SET ${sets.join(", ")} WHERE id = $${idx} RETURNING *`,
      [...vals, id]
    );

    await AuditService.log({
      actorId,
      action: "BOOK_UPDATED",
      entityType: "Book",
      entityId: id,
      summary: `Book updated: ${rows[0].title}`,
      meta: { changes: input },
    });

    return rows[0];
  }

  static async setPrice(bookId: string, price: number, actorId: string) {
    const { rows: existing } = await query("SELECT * FROM books WHERE id = $1", [bookId]);
    if (existing.length === 0) throw new NotFoundError("Book");

    await query("UPDATE price_rules SET is_active = FALSE WHERE book_id = $1 AND is_active = TRUE", [bookId]);

    const { rows } = await query(
      `INSERT INTO price_rules (book_id, price, is_active)
       VALUES ($1, $2, TRUE)
       RETURNING *`,
      [bookId, price]
    );

    await AuditService.log({
      actorId,
      action: "PRICE_CHANGED",
      entityType: "PriceRule",
      entityId: rows[0].id,
      summary: `Price set to $${price} for ${existing[0].title}`,
      meta: { bookId, price },
    });

    return rows[0];
  }
}
