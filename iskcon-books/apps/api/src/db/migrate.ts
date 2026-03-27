import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { MongoClient } from "mongodb";

async function migrate() {
  const uri = process.env.MONGODB_URI!;
  if (!uri) {
    console.error("MONGODB_URI is not set");
    process.exit(1);
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    console.log("Running MongoDB migration (indexes & collections)...");

    // ─── Users ───────────────────────────────────────────
    const users = db.collection("users");
    await users.createIndex({ identifier: 1 }, { unique: true });
    await users.createIndex({ email: 1 }, { unique: true });
    await users.createIndex({ role: 1 });
    await users.createIndex({ status: 1 });
    console.log("  ✓ users indexes");

    // ─── Books ───────────────────────────────────────────
    const books = db.collection("books");
    await books.createIndex({ sku: 1 }, { unique: true, sparse: true });
    await books.createIndex({ isActive: 1, sortOrder: 1 });
    await books.createIndex({ size: 1 });
    console.log("  ✓ books indexes");

    // ─── Distribution Batches (lines embedded) ───────────
    const distBatches = db.collection("distributionBatches");
    await distBatches.createIndex({ volunteerId: 1 });
    await distBatches.createIndex({ status: 1 });
    await distBatches.createIndex({ createdAt: -1 });
    await distBatches.createIndex({ stockSource: 1 });
    console.log("  ✓ distributionBatches indexes");

    // ─── Stock Movements (APPEND-ONLY) ──────────────────
    const stockMov = db.collection("stockMovements");
    await stockMov.createIndex({ bookId: 1 });
    await stockMov.createIndex({ movementType: 1 });
    await stockMov.createIndex({ createdAt: -1 });
    await stockMov.createIndex({ referenceId: 1 });
    console.log("  ✓ stockMovements indexes");

    // ─── Ledger Entries (APPEND-ONLY) ────────────────────
    const ledger = db.collection("ledgerEntries");
    await ledger.createIndex({ userId: 1 });
    await ledger.createIndex({ entryType: 1 });
    await ledger.createIndex({ createdAt: -1 });
    await ledger.createIndex({ referenceId: 1 });
    console.log("  ✓ ledgerEntries indexes");

    // ─── Price Rules ─────────────────────────────────────
    const priceRules = db.collection("priceRules");
    await priceRules.createIndex({ bookId: 1, isActive: 1 });
    await priceRules.createIndex({ createdAt: -1 });
    console.log("  ✓ priceRules indexes");

    // ─── Promotions ──────────────────────────────────────
    const promotions = db.collection("promotions");
    await promotions.createIndex({ isActive: 1 });
    console.log("  ✓ promotions indexes");

    // ─── Allocations ─────────────────────────────────────
    const allocations = db.collection("allocations");
    await allocations.createIndex({ volunteerId: 1 });
    await allocations.createIndex({ bookId: 1 });
    await allocations.createIndex({ status: 1 });
    await allocations.createIndex({ createdAt: -1 });
    console.log("  ✓ allocations indexes");

    // ─── Purchase Orders (lines embedded) ────────────────
    const purchaseOrders = db.collection("purchaseOrders");
    await purchaseOrders.createIndex({ status: 1 });
    await purchaseOrders.createIndex({ createdAt: -1 });
    console.log("  ✓ purchaseOrders indexes");

    // ─── Audit Events (APPEND-ONLY) ─────────────────────
    const auditEvents = db.collection("auditEvents");
    await auditEvents.createIndex({ entityType: 1, entityId: 1 });
    await auditEvents.createIndex({ actorId: 1 });
    await auditEvents.createIndex({ action: 1 });
    await auditEvents.createIndex({ createdAt: -1 });
    console.log("  ✓ auditEvents indexes");

    console.log("Migration complete!");
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  } finally {
    await client.close();
  }
}

migrate();
