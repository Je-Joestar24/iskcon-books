import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { MongoClient, ObjectId } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { getDb, setDbForTesting, disconnectDatabase, toObjectId } from "../src/config";
import { InventoryService } from "../src/modules/inventory/inventory.service";

type AppErrorLike = Error & { statusCode?: number };

describe("InventoryService", () => {
  let client: MongoClient;
  let mongod: MongoMemoryServer;
  let adminId: string;
  let bookAId: string;
  let bookBId: string;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    client = new MongoClient(uri);
    await client.connect();
    const db = client.db();
    setDbForTesting(db, client);

    await db.collection("books").deleteMany({});
    await db.collection("users").deleteMany({});
    await db.collection("stockMovements").deleteMany({});
    await db.collection("auditEvents").deleteMany({});

    const adminRes = await db.collection("users").insertOne({
      identifier: "admin1",
      name: "Admin",
      role: "ADMIN",
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    adminId = adminRes.insertedId.toString();

    const bookARes = await db.collection("books").insertOne({
      title: "Bhagavad Gita",
      size: "M",
      isActive: true,
      sortOrder: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    bookAId = bookARes.insertedId.toString();

    const bookBRes = await db.collection("books").insertOne({
      title: "Srimad Bhagavatam",
      size: "L",
      isActive: true,
      sortOrder: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    bookBId = bookBRes.insertedId.toString();

    // Book A stock: 50 - 5 = 45
    await db.collection("stockMovements").insertMany([
      {
        bookId: bookARes.insertedId,
        movementType: "PURCHASE",
        quantity: 50,
        referenceType: "purchase",
        referenceId: "po-a1",
        performedById: adminRes.insertedId,
        notes: "Initial stock",
        createdAt: new Date(Date.now() - 1000 * 60 * 60),
      },
      {
        bookId: bookARes.insertedId,
        movementType: "DISTRIBUTION_OUT",
        quantity: -5,
        referenceType: "distribution",
        referenceId: "dist-a1",
        performedById: adminRes.insertedId,
        notes: "Issued",
        createdAt: new Date(Date.now() - 1000 * 30),
      },
    ]);

    // Book B stock: 0
    await db.collection("stockMovements").insertOne({
      bookId: bookBRes.insertedId,
      movementType: "PURCHASE",
      quantity: 0,
      referenceType: "purchase",
      referenceId: "po-b1",
      performedById: adminRes.insertedId,
      notes: "No stock",
      createdAt: new Date(Date.now() - 1000 * 60 * 10),
    });

    // An inactive book should not appear in lists/summary.
    await db.collection("books").insertOne({
      title: "Inactive Book",
      size: "S",
      isActive: false,
      sortOrder: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }, 120000);

  afterAll(async () => {
    await disconnectDatabase();
    setDbForTesting(null);
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    const db = getDb();
    await db.collection("auditEvents").deleteMany({});
  });

  describe("getCurrentStockPaginated", () => {
    it("returns active books with pagination metadata", async () => {
      const result = await InventoryService.getCurrentStockPaginated(1, 10);
      expect(result.total).toBe(2);
      expect(result.totalPages).toBe(1);
      expect(result.items).toHaveLength(2);

      // Sorted by sortOrder
      expect(result.items[0]).toMatchObject({
        bookId: bookAId,
        bookTitle: "Bhagavad Gita",
        bookSize: "M",
        currentStock: 45,
      });
      expect(result.items[1]).toMatchObject({
        bookId: bookBId,
        bookTitle: "Srimad Bhagavatam",
        bookSize: "L",
        currentStock: 0,
      });
    });

    it("supports case-insensitive search by title", async () => {
      const result = await InventoryService.getCurrentStockPaginated(1, 10, "gItA");
      expect(result.total).toBe(1);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].bookId).toBe(bookAId);
    });

    it("paginates data correctly", async () => {
      const page1 = await InventoryService.getCurrentStockPaginated(1, 1);
      const page2 = await InventoryService.getCurrentStockPaginated(2, 1);
      expect(page1.total).toBe(2);
      expect(page1.totalPages).toBe(2);
      expect(page1.items).toHaveLength(1);
      expect(page2.items).toHaveLength(1);
      expect(page1.items[0].bookId).not.toBe(page2.items[0].bookId);
    });
  });

  describe("getSummary", () => {
    it("returns totalStock, outOfStock, and lowStock for active books only", async () => {
      const summary = await InventoryService.getSummary();
      // Active books: A=45, B=0 => total=45; outOfStock counts <=0 => 1; lowStock 1..10 => 0
      expect(summary).toEqual({ totalStock: 45, outOfStock: 1, lowStock: 0 });
    });
  });

  describe("getBookStock", () => {
    it("returns currentStock and recentMovements with performer name", async () => {
      const data = await InventoryService.getBookStock(bookAId);
      expect(data.bookId).toBe(bookAId);
      expect(data.currentStock).toBe(45);
      expect(data.recentMovements.length).toBeGreaterThanOrEqual(2);
      expect(data.recentMovements[0]).toMatchObject({
        bookId: bookAId,
        performedById: adminId,
        performedByName: "Admin",
      });
    });

    it("throws ValidationError for invalid bookId", async () => {
      const err = await InventoryService.getBookStock("not-an-objectid").then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect(err!.message).toContain("Invalid book ID");
      expect(err!.statusCode).toBe(400);
    });
  });

  describe("adjust", () => {
    it("creates a stock movement and an audit event", async () => {
      const movement = await InventoryService.adjust(bookAId, 3, "Count correction", adminId);
      expect(movement).toMatchObject({
        bookId: bookAId,
        movementType: "ADJUSTMENT",
        quantity: 3,
        notes: "Count correction",
      });
      expect(movement.id).toBeDefined();
      expect(movement.createdAt).toBeInstanceOf(Date);

      const db = getDb();
      const inserted = await db.collection("stockMovements").findOne({ _id: toObjectId(movement.id) });
      expect(inserted).toBeTruthy();
      expect(inserted!.bookId.toString()).toBe(bookAId);
      expect(inserted!.performedById.toString()).toBe(adminId);
      expect(inserted!.quantity).toBe(3);

      const audit = await db.collection("auditEvents").findOne({
        action: "INVENTORY_ADJUSTED",
        entityId: movement.id,
      });
      expect(audit).toBeTruthy();
      expect(audit!.actorId.toString()).toBe(adminId);
      expect(audit!.summary).toContain("Inventory adjusted by 3");
      expect(audit!.meta).toMatchObject({ bookId: bookAId, quantity: 3 });
    });

    it("rejects invalid inputs with ValidationError", async () => {
      const err = await InventoryService.adjust(bookAId, 0, "x", adminId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect(err!.message).toContain("must not be zero");
      expect(err!.statusCode).toBe(400);

      const err2 = await InventoryService.adjust(bookAId, 1.5, "x", adminId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err2).not.toBeNull();
      expect(err2!.message).toContain("integer");
      expect(err2!.statusCode).toBe(400);

      const err3 = await InventoryService.adjust(bookAId, 1, "", adminId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err3).not.toBeNull();
      expect(err3!.message).toContain("Notes");
      expect(err3!.statusCode).toBe(400);

      const err4 = await InventoryService.adjust(new ObjectId().toString(), 1, "ok", "not-an-objectid").then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err4).not.toBeNull();
      expect(err4!.message).toContain("actor");
      expect(err4!.statusCode).toBe(400);
    });
  });
});
