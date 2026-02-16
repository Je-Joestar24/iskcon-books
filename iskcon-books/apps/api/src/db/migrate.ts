import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { pool } from "../config/database";

const migration = `
-- ─── Extensions ─────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Enums (as text check constraints) ──────────────────
-- We use VARCHAR + CHECK constraints instead of Postgres ENUM
-- for easier evolution.

-- ─── Users ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier    VARCHAR(50) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name          VARCHAR(100) NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'VOLUNTEER'
                CHECK (role IN ('SUPER_ADMIN','ADMIN','COORDINATOR','VOLUNTEER')),
  status        VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                CHECK (status IN ('PENDING','ACTIVE','SUSPENDED')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

-- ─── Books ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS books (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       VARCHAR(200) NOT NULL,
  author      VARCHAR(200),
  size        VARCHAR(10) NOT NULL CHECK (size IN ('SMALL','MEDIUM','LARGE')),
  sku         VARCHAR(50) UNIQUE,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_books_active_sort ON books(is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_books_size ON books(size);

-- ─── Distribution Batches ───────────────────────────────
CREATE TABLE IF NOT EXISTS distribution_batches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id    UUID NOT NULL REFERENCES users(id),
  status          VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                  CHECK (status IN ('DRAFT','PENDING_APPROVAL','APPROVED','REJECTED')),
  stock_source    VARCHAR(10) NOT NULL CHECK (stock_source IN ('TEMPLE','PERSONAL')),
  payment_type    VARCHAR(10) NOT NULL CHECK (payment_type IN ('FREE','PAID')),
  session_total   NUMERIC(10,2),
  paid_to_temple  BOOLEAN,
  payment_method  VARCHAR(50),
  notes           TEXT,
  approved_by_id  UUID REFERENCES users(id),
  approved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_dist_batches_volunteer ON distribution_batches(volunteer_id);
CREATE INDEX IF NOT EXISTS idx_dist_batches_status ON distribution_batches(status);
CREATE INDEX IF NOT EXISTS idx_dist_batches_created ON distribution_batches(created_at);

-- ─── Distribution Lines ─────────────────────────────────
CREATE TABLE IF NOT EXISTS distribution_lines (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id    UUID NOT NULL REFERENCES distribution_batches(id) ON DELETE CASCADE,
  book_id     UUID NOT NULL REFERENCES books(id),
  quantity    INT NOT NULL,
  unit_price  NUMERIC(10,2),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_dist_lines_batch ON distribution_lines(batch_id);
CREATE INDEX IF NOT EXISTS idx_dist_lines_book ON distribution_lines(book_id);

-- ─── Stock Movements (APPEND-ONLY) ─────────────────────
CREATE TABLE IF NOT EXISTS stock_movements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id         UUID NOT NULL REFERENCES books(id),
  movement_type   VARCHAR(20) NOT NULL
                  CHECK (movement_type IN ('PURCHASE_IN','ALLOCATION_OUT','DISTRIBUTION_OUT','ADJUSTMENT','RETURN_IN')),
  quantity        INT NOT NULL,
  reference_type  VARCHAR(50),
  reference_id    VARCHAR(100),
  performed_by_id UUID NOT NULL REFERENCES users(id),
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_stock_mov_book ON stock_movements(book_id);
CREATE INDEX IF NOT EXISTS idx_stock_mov_type ON stock_movements(movement_type);
CREATE INDEX IF NOT EXISTS idx_stock_mov_created ON stock_movements(created_at);

-- ─── Ledger Entries (APPEND-ONLY) ───────────────────────
CREATE TABLE IF NOT EXISTS ledger_entries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  entry_type      VARCHAR(20) NOT NULL
                  CHECK (entry_type IN ('CHARGE','PAYMENT','ADJUSTMENT','CREDIT')),
  amount          NUMERIC(10,2) NOT NULL,
  reference_type  VARCHAR(50),
  reference_id    VARCHAR(100),
  description     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ledger_user ON ledger_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_type ON ledger_entries(entry_type);
CREATE INDEX IF NOT EXISTS idx_ledger_created ON ledger_entries(created_at);

-- ─── Price Rules ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS price_rules (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id     UUID NOT NULL REFERENCES books(id),
  price       NUMERIC(10,2) NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  valid_from  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_price_rules_book ON price_rules(book_id, is_active);

-- ─── Promotions ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS promotions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         VARCHAR(200) NOT NULL,
  description  TEXT,
  discount_pct NUMERIC(5,2),
  discount_amt NUMERIC(10,2),
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  valid_from   TIMESTAMPTZ NOT NULL,
  valid_until  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Allocations ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS allocations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id    UUID NOT NULL REFERENCES users(id),
  book_id         UUID NOT NULL REFERENCES books(id),
  quantity        INT NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                  CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  approved_by_id  UUID,
  approved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_alloc_volunteer ON allocations(volunteer_id);
CREATE INDEX IF NOT EXISTS idx_alloc_book ON allocations(book_id);
CREATE INDEX IF NOT EXISTS idx_alloc_status ON allocations(status);

-- ─── Purchase Orders ────────────────────────────────────
CREATE TABLE IF NOT EXISTS purchase_orders (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier     VARCHAR(200),
  status       VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
               CHECK (status IN ('DRAFT','ORDERED','RECEIVED','CANCELLED')),
  total_amount NUMERIC(10,2),
  ordered_at   TIMESTAMPTZ,
  received_at  TIMESTAMPTZ,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_order_lines (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  book_id           UUID NOT NULL,
  quantity          INT NOT NULL,
  unit_cost         NUMERIC(10,2),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_po_lines_order ON purchase_order_lines(purchase_order_id);

-- ─── Audit Events (APPEND-ONLY) ────────────────────────
CREATE TABLE IF NOT EXISTS audit_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id    UUID REFERENCES users(id),
  action      VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id   VARCHAR(100) NOT NULL,
  summary     TEXT NOT NULL,
  meta        JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_events(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_events(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_events(action);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_events(created_at);
`;

async function migrate() {
  console.log("Running database migration...");
  try {
    await pool.query(migration);
    console.log("Migration complete!");
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
