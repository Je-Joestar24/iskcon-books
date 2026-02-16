import { describe, it, expect, beforeAll } from "vitest";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://iskcon:iskcon_dev@localhost:5432/iskcon_books_test?schema=public",
});

const q = (text: string, params?: any[]) => pool.query(text, params);

describe("Distribution Approval Flow", () => {
  let volunteerId: string;
  let approverId: string;
  let bookId: string;

  beforeAll(async () => {
    // Clean up
    await q("DELETE FROM audit_events");
    await q("DELETE FROM ledger_entries");
    await q("DELETE FROM stock_movements");
    await q("DELETE FROM distribution_lines");
    await q("DELETE FROM distribution_batches");
    await q("DELETE FROM price_rules");
    await q("DELETE FROM books");
    await q("DELETE FROM users");

    const hash = await bcrypt.hash("password", 4);

    const { rows: [vol] } = await q(
      "INSERT INTO users (identifier, password_hash, name, role, status) VALUES ('test-vol', $1, 'Test Volunteer', 'VOLUNTEER', 'ACTIVE') RETURNING id",
      [hash]
    );
    volunteerId = vol.id;

    const { rows: [app] } = await q(
      "INSERT INTO users (identifier, password_hash, name, role, status) VALUES ('test-coord', $1, 'Test Coordinator', 'COORDINATOR', 'ACTIVE') RETURNING id",
      [hash]
    );
    approverId = app.id;

    const { rows: [book] } = await q(
      "INSERT INTO books (title, size, sku) VALUES ('Test Book', 'MEDIUM', 'test-001') RETURNING id"
    );
    bookId = book.id;

    await q("INSERT INTO price_rules (book_id, price, is_active) VALUES ($1, 15.00, TRUE)", [bookId]);
    await q(
      "INSERT INTO stock_movements (book_id, movement_type, quantity, performed_by_id, notes) VALUES ($1, 'PURCHASE_IN', 100, $2, 'Initial')",
      [bookId, approverId]
    );
  });

  it("temple stock distribution does NOT reduce inventory before approval", async () => {
    const { rows: [batch] } = await q(
      `INSERT INTO distribution_batches (volunteer_id, stock_source, payment_type, status)
       VALUES ($1, 'TEMPLE', 'PAID', 'PENDING_APPROVAL') RETURNING id`,
      [volunteerId]
    );
    await q(
      "INSERT INTO distribution_lines (batch_id, book_id, quantity, unit_price) VALUES ($1, $2, 5, 15.00)",
      [batch.id, bookId]
    );

    const { rows: [stock] } = await q(
      "SELECT COALESCE(SUM(quantity), 0)::int AS total FROM stock_movements WHERE book_id = $1", [bookId]
    );
    expect(stock.total).toBe(100);

    const { rows: ledger } = await q(
      "SELECT * FROM ledger_entries WHERE reference_id = $1", [batch.id]
    );
    expect(ledger).toHaveLength(0);

    await q("DELETE FROM distribution_lines WHERE batch_id = $1", [batch.id]);
    await q("DELETE FROM distribution_batches WHERE id = $1", [batch.id]);
  });

  it("approval reduces inventory exactly once", async () => {
    const { rows: [batch] } = await q(
      `INSERT INTO distribution_batches (volunteer_id, stock_source, payment_type, status)
       VALUES ($1, 'TEMPLE', 'PAID', 'PENDING_APPROVAL') RETURNING id`,
      [volunteerId]
    );
    await q(
      "INSERT INTO distribution_lines (batch_id, book_id, quantity, unit_price) VALUES ($1, $2, 10, 15.00)",
      [batch.id, bookId]
    );

    // Simulate approval transaction
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "UPDATE distribution_batches SET status = 'APPROVED', approved_by_id = $1, approved_at = NOW() WHERE id = $2",
        [approverId, batch.id]
      );
      await client.query(
        `INSERT INTO stock_movements (book_id, movement_type, quantity, reference_type, reference_id, performed_by_id)
         VALUES ($1, 'DISTRIBUTION_OUT', -10, 'distribution', $2, $3)`,
        [bookId, batch.id, approverId]
      );
      await client.query(
        `INSERT INTO ledger_entries (user_id, entry_type, amount, reference_type, reference_id, description)
         VALUES ($1, 'CHARGE', 150.00, 'distribution', $2, 'Distribution charge')`,
        [volunteerId, batch.id]
      );
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }

    const { rows: [stock] } = await q(
      "SELECT COALESCE(SUM(quantity), 0)::int AS total FROM stock_movements WHERE book_id = $1", [bookId]
    );
    expect(stock.total).toBe(90);

    const { rows: movements } = await q(
      "SELECT * FROM stock_movements WHERE reference_id = $1", [batch.id]
    );
    expect(movements).toHaveLength(1);
    expect(movements[0].quantity).toBe(-10);
  });

  it("approval creates ledger charge when PAID", async () => {
    const { rows } = await q(
      "SELECT * FROM ledger_entries WHERE user_id = $1 AND entry_type = 'CHARGE'",
      [volunteerId]
    );
    expect(rows.length).toBeGreaterThan(0);
    const totalCharge = rows.reduce((s, e) => s + Number(e.amount), 0);
    expect(totalCharge).toBe(150);
  });

  it("rejection does not change inventory or ledger", async () => {
    const { rows: [stockBefore] } = await q(
      "SELECT COALESCE(SUM(quantity), 0)::int AS total FROM stock_movements WHERE book_id = $1", [bookId]
    );
    const { rows: [ledgerBefore] } = await q(
      "SELECT COUNT(*)::int AS cnt FROM ledger_entries WHERE user_id = $1", [volunteerId]
    );

    const { rows: [batch] } = await q(
      `INSERT INTO distribution_batches (volunteer_id, stock_source, payment_type, status)
       VALUES ($1, 'TEMPLE', 'PAID', 'PENDING_APPROVAL') RETURNING id`,
      [volunteerId]
    );
    await q(
      "INSERT INTO distribution_lines (batch_id, book_id, quantity, unit_price) VALUES ($1, $2, 20, 15.00)",
      [batch.id, bookId]
    );

    await q(
      "UPDATE distribution_batches SET status = 'REJECTED', approved_by_id = $1, approved_at = NOW() WHERE id = $2",
      [approverId, batch.id]
    );

    const { rows: [stockAfter] } = await q(
      "SELECT COALESCE(SUM(quantity), 0)::int AS total FROM stock_movements WHERE book_id = $1", [bookId]
    );
    expect(stockAfter.total).toBe(stockBefore.total);

    const { rows: [ledgerAfter] } = await q(
      "SELECT COUNT(*)::int AS cnt FROM ledger_entries WHERE user_id = $1", [volunteerId]
    );
    expect(ledgerAfter.cnt).toBe(ledgerBefore.cnt);
  });

  it("ledger balance calculation is correct", async () => {
    const { rows: [bal] } = await q(
      "SELECT COALESCE(SUM(amount), 0)::numeric AS balance FROM ledger_entries WHERE user_id = $1",
      [volunteerId]
    );
    expect(Number(bal.balance)).toBe(150);

    await q(
      `INSERT INTO ledger_entries (user_id, entry_type, amount, reference_type, description)
       VALUES ($1, 'PAYMENT', -50, 'payment', 'Partial payment')`,
      [volunteerId]
    );

    const { rows: [newBal] } = await q(
      "SELECT COALESCE(SUM(amount), 0)::numeric AS balance FROM ledger_entries WHERE user_id = $1",
      [volunteerId]
    );
    expect(Number(newBal.balance)).toBe(100);
  });

  it("reporting excludes pending/rejected temple distributions", async () => {
    const { rows } = await q(
      `SELECT COALESCE(SUM(dl.quantity), 0)::int AS total
       FROM distribution_batches db
       JOIN distribution_lines dl ON dl.batch_id = db.id
       WHERE db.status = 'APPROVED'`
    );
    expect(rows[0].total).toBe(10);

    const { rows: allRows } = await q(
      `SELECT COALESCE(SUM(dl.quantity), 0)::int AS total
       FROM distribution_batches db
       JOIN distribution_lines dl ON dl.batch_id = db.id`
    );
    expect(allRows[0].total).toBeGreaterThan(10);
  });
});
