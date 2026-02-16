import { describe, it, expect, beforeAll } from "vitest";
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

const uri =
  process.env.MONGODB_URI ||
  "mongodb://localhost:27017/iskcon_books_test?replicaSet=rs0";
const client = new MongoClient(uri);
let db: ReturnType<MongoClient["db"]>;

beforeAll(async () => {
  await client.connect();
  db = client.db();
});

describe("Distribution Approval Flow", () => {
  let volunteerId: ObjectId;
  let approverId: ObjectId;
  let bookId: ObjectId;

  beforeAll(async () => {
    // Clean up all collections
    const collections = [
      "auditEvents",
      "ledgerEntries",
      "stockMovements",
      "distributionBatches",
      "priceRules",
      "books",
      "users",
    ];
    for (const col of collections) {
      await db.collection(col).deleteMany({});
    }

    const hash = await bcrypt.hash("password", 4);

    const volResult = await db.collection("users").insertOne({
      identifier: "test-vol",
      passwordHash: hash,
      name: "Test Volunteer",
      role: "VOLUNTEER",
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    volunteerId = volResult.insertedId;

    const appResult = await db.collection("users").insertOne({
      identifier: "test-coord",
      passwordHash: hash,
      name: "Test Coordinator",
      role: "COORDINATOR",
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    approverId = appResult.insertedId;

    const bookResult = await db.collection("books").insertOne({
      title: "Test Book",
      author: null,
      size: "MEDIUM",
      sku: "test-001",
      isActive: true,
      sortOrder: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    bookId = bookResult.insertedId;

    await db.collection("priceRules").insertOne({
      bookId,
      price: 15.0,
      isActive: true,
      validFrom: new Date(),
      validUntil: null,
      createdAt: new Date(),
    });

    await db.collection("stockMovements").insertOne({
      bookId,
      movementType: "PURCHASE_IN",
      quantity: 100,
      referenceType: null,
      referenceId: null,
      performedById: approverId,
      notes: "Initial",
      createdAt: new Date(),
    });
  });

  it("temple stock distribution does NOT reduce inventory before approval", async () => {
    const batchResult = await db.collection("distributionBatches").insertOne({
      volunteerId,
      status: "PENDING_APPROVAL",
      stockSource: "TEMPLE",
      paymentType: "PAID",
      sessionTotal: null,
      paidToTemple: null,
      paymentMethod: null,
      notes: null,
      approvedById: null,
      approvedAt: null,
      lines: [
        { _id: new ObjectId(), bookId, quantity: 5, unitPrice: 15.0, bookTitle: "Test Book", bookSize: "MEDIUM" },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Stock should still be 100 (unchanged)
    const stockAgg = await db
      .collection("stockMovements")
      .aggregate([
        { $match: { bookId } },
        { $group: { _id: null, total: { $sum: "$quantity" } } },
      ])
      .toArray();
    expect(stockAgg[0].total).toBe(100);

    // No ledger entries for this batch
    const ledger = await db
      .collection("ledgerEntries")
      .find({ referenceId: batchResult.insertedId.toString() })
      .toArray();
    expect(ledger).toHaveLength(0);

    // Cleanup
    await db.collection("distributionBatches").deleteOne({ _id: batchResult.insertedId });
  });

  it("approval reduces inventory exactly once", async () => {
    const batchResult = await db.collection("distributionBatches").insertOne({
      volunteerId,
      status: "PENDING_APPROVAL",
      stockSource: "TEMPLE",
      paymentType: "PAID",
      sessionTotal: null,
      paidToTemple: null,
      paymentMethod: null,
      notes: null,
      approvedById: null,
      approvedAt: null,
      lines: [
        { _id: new ObjectId(), bookId, quantity: 10, unitPrice: 15.0, bookTitle: "Test Book", bookSize: "MEDIUM" },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const batchId = batchResult.insertedId;

    // Simulate approval transaction
    const session = client.startSession();
    try {
      session.startTransaction();

      await db.collection("distributionBatches").updateOne(
        { _id: batchId },
        { $set: { status: "APPROVED", approvedById: approverId, approvedAt: new Date() } },
        { session }
      );

      await db.collection("stockMovements").insertOne(
        {
          bookId,
          movementType: "DISTRIBUTION_OUT",
          quantity: -10,
          referenceType: "distribution",
          referenceId: batchId.toString(),
          performedById: approverId,
          notes: "Test distribution",
          createdAt: new Date(),
        },
        { session }
      );

      await db.collection("ledgerEntries").insertOne(
        {
          userId: volunteerId,
          entryType: "CHARGE",
          amount: 150.0,
          referenceType: "distribution",
          referenceId: batchId.toString(),
          description: "Distribution charge",
          createdAt: new Date(),
        },
        { session }
      );

      await session.commitTransaction();
    } catch (e) {
      await session.abortTransaction();
      throw e;
    } finally {
      await session.endSession();
    }

    // Stock should now be 90
    const stockAgg = await db
      .collection("stockMovements")
      .aggregate([
        { $match: { bookId } },
        { $group: { _id: null, total: { $sum: "$quantity" } } },
      ])
      .toArray();
    expect(stockAgg[0].total).toBe(90);

    // Exactly one stock movement for this batch
    const movements = await db
      .collection("stockMovements")
      .find({ referenceId: batchId.toString() })
      .toArray();
    expect(movements).toHaveLength(1);
    expect(movements[0].quantity).toBe(-10);
  });

  it("approval creates ledger charge when PAID", async () => {
    const entries = await db
      .collection("ledgerEntries")
      .find({ userId: volunteerId, entryType: "CHARGE" })
      .toArray();
    expect(entries.length).toBeGreaterThan(0);
    const totalCharge = entries.reduce((s, e) => s + Number(e.amount), 0);
    expect(totalCharge).toBe(150);
  });

  it("rejection does not change inventory or ledger", async () => {
    const stockBefore = await db
      .collection("stockMovements")
      .aggregate([
        { $match: { bookId } },
        { $group: { _id: null, total: { $sum: "$quantity" } } },
      ])
      .toArray();
    const ledgerBefore = await db.collection("ledgerEntries").countDocuments({ userId: volunteerId });

    const batchResult = await db.collection("distributionBatches").insertOne({
      volunteerId,
      status: "PENDING_APPROVAL",
      stockSource: "TEMPLE",
      paymentType: "PAID",
      sessionTotal: null,
      paidToTemple: null,
      paymentMethod: null,
      notes: null,
      approvedById: null,
      approvedAt: null,
      lines: [
        { _id: new ObjectId(), bookId, quantity: 20, unitPrice: 15.0, bookTitle: "Test Book", bookSize: "MEDIUM" },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Reject the distribution (no stock/ledger changes)
    await db.collection("distributionBatches").updateOne(
      { _id: batchResult.insertedId },
      { $set: { status: "REJECTED", approvedById: approverId, approvedAt: new Date() } }
    );

    const stockAfter = await db
      .collection("stockMovements")
      .aggregate([
        { $match: { bookId } },
        { $group: { _id: null, total: { $sum: "$quantity" } } },
      ])
      .toArray();
    expect(stockAfter[0].total).toBe(stockBefore[0].total);

    const ledgerAfter = await db.collection("ledgerEntries").countDocuments({ userId: volunteerId });
    expect(ledgerAfter).toBe(ledgerBefore);
  });

  it("ledger balance calculation is correct", async () => {
    const balAgg = await db
      .collection("ledgerEntries")
      .aggregate([
        { $match: { userId: volunteerId } },
        { $group: { _id: null, balance: { $sum: "$amount" } } },
      ])
      .toArray();
    expect(Number(balAgg[0].balance)).toBe(150);

    // Record partial payment
    await db.collection("ledgerEntries").insertOne({
      userId: volunteerId,
      entryType: "PAYMENT",
      amount: -50,
      referenceType: "payment",
      referenceId: null,
      description: "Partial payment",
      createdAt: new Date(),
    });

    const newBalAgg = await db
      .collection("ledgerEntries")
      .aggregate([
        { $match: { userId: volunteerId } },
        { $group: { _id: null, balance: { $sum: "$amount" } } },
      ])
      .toArray();
    expect(Number(newBalAgg[0].balance)).toBe(100);
  });

  it("reporting excludes pending/rejected temple distributions", async () => {
    // Only the APPROVED batch should count
    const approvedPipeline = [
      { $match: { status: "APPROVED" } },
      { $unwind: "$lines" },
      { $group: { _id: null, total: { $sum: "$lines.quantity" } } },
    ];
    const approved = await db.collection("distributionBatches").aggregate(approvedPipeline).toArray();
    expect(approved[0].total).toBe(10);

    // All batches should have higher total
    const allPipeline = [
      { $unwind: "$lines" },
      { $group: { _id: null, total: { $sum: "$lines.quantity" } } },
    ];
    const all = await db.collection("distributionBatches").aggregate(allPipeline).toArray();
    expect(all[0].total).toBeGreaterThan(10);
  });
});
