import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { MongoClient, ObjectId } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { getDb, setDbForTesting, disconnectDatabase, toObjectId } from "../src/config";
import { DistributionsService } from "../src/modules/distributions/distributions.service";
type AppErrorLike = Error & { statusCode?: number };

describe("DistributionsService", () => {
  let client: MongoClient;
  let mongod: MongoMemoryServer;
  let volunteerId: string;
  let bookId: string;
  let coordinatorId: string;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    client = new MongoClient(uri);
    await client.connect();
    const db = client.db();
    setDbForTesting(db, client);

    await db.collection("distributionBatches").deleteMany({});
    await db.collection("books").deleteMany({});
    await db.collection("users").deleteMany({});
    await db.collection("priceRules").deleteMany({});
    await db.collection("stockMovements").deleteMany({});
    await db.collection("ledgerEntries").deleteMany({});
    await db.collection("auditEvents").deleteMany({});

    const volRes = await db.collection("users").insertOne({
      identifier: "vol1",
      name: "Volunteer One",
      role: "VOLUNTEER",
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    volunteerId = volRes.insertedId.toString();

    const coordRes = await db.collection("users").insertOne({
      identifier: "coord1",
      name: "Coordinator",
      role: "COORDINATOR",
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    coordinatorId = coordRes.insertedId.toString();

    const bookRes = await db.collection("books").insertOne({
      title: "Test Book",
      size: "M",
      isActive: true,
      sortOrder: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    bookId = bookRes.insertedId.toString();

    await db.collection("priceRules").insertOne({
      bookId: bookRes.insertedId,
      price: 10,
      isActive: true,
      createdAt: new Date(),
    });

    // Seed stock for TEMPLE distribution (sum of movements = 50)
    await db.collection("stockMovements").insertOne({
      bookId: bookRes.insertedId,
      movementType: "PURCHASE",
      quantity: 50,
      referenceType: "purchase",
      referenceId: "po1",
      performedById: coordRes.insertedId,
      notes: "Initial stock",
      createdAt: new Date(),
    });
  }, 120000);

  afterAll(async () => {
    await disconnectDatabase();
    setDbForTesting(null);
    if (mongod) await mongod.stop();
  });

  describe("create", () => {
    it("creates PERSONAL distribution with status APPROVED", async () => {
      const input = {
        stockSource: "PERSONAL" as const,
        paymentType: "FREE" as const,
        lines: [{ bookId, quantity: 2 }],
      };
      const result = await DistributionsService.create(input, volunteerId);

      expect(result.id).toBeDefined();
      expect(result.status).toBe("APPROVED");
      expect(result.stockSource).toBe("PERSONAL");
      expect(result.volunteerId).toBe(volunteerId);
      expect(result.lines).toHaveLength(1);
      expect(result.lines[0]).toMatchObject({ bookId, quantity: 2, bookTitle: "Test Book" });
    });

    it("creates TEMPLE distribution with status DRAFT when stock is sufficient", async () => {
      const input = {
        stockSource: "TEMPLE" as const,
        paymentType: "PAID" as const,
        lines: [{ bookId, quantity: 5 }],
      };
      const result = await DistributionsService.create(input, volunteerId);

      expect(result.status).toBe("DRAFT");
      expect(result.stockSource).toBe("TEMPLE");
      expect(result.lines[0].unitPrice).toBe(10);
    });

    it("throws ValidationError when TEMPLE distribution exceeds stock", async () => {
      const input = {
        stockSource: "TEMPLE" as const,
        paymentType: "FREE" as const,
        lines: [{ bookId, quantity: 999 }],
      };
      const err = await DistributionsService.create(input, volunteerId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toContain("quantities exceed");
      expect((err as AppErrorLike).statusCode).toBe(400);
    });

    it("throws ValidationError when book is invalid or inactive", async () => {
      const input = {
        stockSource: "PERSONAL" as const,
        paymentType: "FREE" as const,
        lines: [{ bookId: new ObjectId().toString(), quantity: 1 }],
      };
      const err = await DistributionsService.create(input, volunteerId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toContain("invalid or inactive");
      expect((err as AppErrorLike).statusCode).toBe(400);
    });
  });

  describe("submit", () => {
    it("changes DRAFT TEMPLE batch to PENDING_APPROVAL", async () => {
      const db = getDb();
      const batchRes = await db.collection("distributionBatches").insertOne({
        volunteerId: toObjectId(volunteerId),
        status: "DRAFT",
        stockSource: "TEMPLE",
        paymentType: "FREE",
        lines: [
          {
            _id: new ObjectId(),
            bookId: toObjectId(bookId),
            quantity: 3,
            unitPrice: 10,
            bookTitle: "Test Book",
            bookSize: "M",
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const batchId = batchRes.insertedId.toString();

      const result = await DistributionsService.submit(batchId, volunteerId);

      expect(result.status).toBe("PENDING_APPROVAL");
      expect(result.id).toBe(batchId);
      const updated = await db.collection("distributionBatches").findOne({ _id: toObjectId(batchId) });
      expect(updated?.status).toBe("PENDING_APPROVAL");
    });

    it("throws ForbiddenError when volunteer submits another user's batch", async () => {
      const db = getDb();
      const otherVol = await db.collection("users").insertOne({
        identifier: "vol2",
        name: "Other",
        role: "VOLUNTEER",
        status: "ACTIVE",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const batchRes = await db.collection("distributionBatches").insertOne({
        volunteerId: otherVol.insertedId,
        status: "DRAFT",
        stockSource: "TEMPLE",
        paymentType: "FREE",
        lines: [{ _id: new ObjectId(), bookId: toObjectId(bookId), quantity: 1, bookTitle: "Test", bookSize: "M" }],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const batchId = batchRes.insertedId.toString();

      const err = await DistributionsService.submit(batchId, volunteerId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toContain("only submit your own");
      expect((err as AppErrorLike).statusCode).toBe(403);
    });

    it("throws NotFoundError for non-existent batch", async () => {
      const err = await DistributionsService.submit(new ObjectId().toString(), volunteerId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toContain("not found");
      expect((err as AppErrorLike).statusCode).toBe(404);
    });

    it("throws ConflictError when batch is not DRAFT", async () => {
      const db = getDb();
      const batchRes = await db.collection("distributionBatches").insertOne({
        volunteerId: toObjectId(volunteerId),
        status: "APPROVED",
        stockSource: "TEMPLE",
        paymentType: "FREE",
        lines: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const err = await DistributionsService.submit(batchRes.insertedId.toString(), volunteerId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toMatch(/Cannot submit|status/);
      expect((err as AppErrorLike).statusCode).toBe(409);
    });
  });

  describe("approve", () => {
    it("approves PENDING_APPROVAL batch and creates stock movements", async () => {
      const db = getDb();
      const batchRes = await db.collection("distributionBatches").insertOne({
        volunteerId: toObjectId(volunteerId),
        status: "PENDING_APPROVAL",
        stockSource: "TEMPLE",
        paymentType: "FREE",
        lines: [
          {
            _id: new ObjectId(),
            bookId: toObjectId(bookId),
            quantity: 2,
            unitPrice: 10,
            bookTitle: "Test Book",
            bookSize: "M",
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const batchId = batchRes.insertedId.toString();

      const result = await DistributionsService.approve(batchId, coordinatorId);

      expect(result.status).toBe("APPROVED");
      const batch = await db.collection("distributionBatches").findOne({ _id: toObjectId(batchId) });
      expect(batch?.status).toBe("APPROVED");
      const movements = await db.collection("stockMovements").find({ referenceId: batchId }).toArray();
      expect(movements.length).toBe(1);
      expect(movements[0].quantity).toBe(-2);
      expect(movements[0].movementType).toBe("DISTRIBUTION_OUT");
    });

    it("throws ConflictError when batch is already approved", async () => {
      const db = getDb();
      const batchRes = await db.collection("distributionBatches").insertOne({
        volunteerId: toObjectId(volunteerId),
        status: "APPROVED",
        stockSource: "TEMPLE",
        paymentType: "FREE",
        approvedById: toObjectId(coordinatorId),
        approvedAt: new Date(),
        lines: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const err = await DistributionsService.approve(batchRes.insertedId.toString(), coordinatorId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toContain("already approved");
      expect((err as AppErrorLike).statusCode).toBe(409);
    });

    it("throws NotFoundError for non-existent batch", async () => {
      const err = await DistributionsService.approve(new ObjectId().toString(), coordinatorId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toContain("not found");
      expect((err as AppErrorLike).statusCode).toBe(404);
    });
  });

  describe("reject", () => {
    it("rejects PENDING_APPROVAL batch with reason", async () => {
      const db = getDb();
      const batchRes = await db.collection("distributionBatches").insertOne({
        volunteerId: toObjectId(volunteerId),
        status: "PENDING_APPROVAL",
        stockSource: "TEMPLE",
        paymentType: "FREE",
        lines: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const batchId = batchRes.insertedId.toString();

      const result = await DistributionsService.reject(batchId, coordinatorId, "Insufficient stock");

      expect(result.status).toBe("REJECTED");
      const batch = await db.collection("distributionBatches").findOne({ _id: toObjectId(batchId) });
      expect(batch?.status).toBe("REJECTED");
      expect(batch?.notes).toContain("Insufficient stock");
    });

    it("throws ConflictError when batch is already rejected", async () => {
      const db = getDb();
      const batchRes = await db.collection("distributionBatches").insertOne({
        volunteerId: toObjectId(volunteerId),
        status: "REJECTED",
        stockSource: "TEMPLE",
        paymentType: "FREE",
        lines: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const err = await DistributionsService.reject(batchRes.insertedId.toString(), coordinatorId).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toContain("already rejected");
      expect((err as AppErrorLike).statusCode).toBe(409);
    });
  });

  describe("findMany", () => {
    it("returns paginated list with volunteer filter when volunteerId provided", async () => {
      const result = await DistributionsService.findMany({
        page: 1,
        limit: 10,
        volunteerId,
      });
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.pagination).toMatchObject({
        page: 1,
        limit: 10,
        totalPages: expect.any(Number),
      });
      expect(result.pagination.total).toBeGreaterThanOrEqual(0);
    });

    it("filters by status and stockSource", async () => {
      const result = await DistributionsService.findMany({
        page: 1,
        limit: 5,
        status: "DRAFT",
        stockSource: "TEMPLE",
      });
      expect(result.data).toBeDefined();
      result.data.forEach((row: { status: string; stockSource: string }) => {
        expect(row.status).toBe("DRAFT");
        expect(row.stockSource).toBe("TEMPLE");
      });
    });
  });

  describe("findById", () => {
    it("returns batch by id with volunteer and approver details", async () => {
      const db = getDb();
      const batchRes = await db.collection("distributionBatches").insertOne({
        volunteerId: toObjectId(volunteerId),
        status: "DRAFT",
        stockSource: "PERSONAL",
        paymentType: "FREE",
        lines: [
          {
            _id: new ObjectId(),
            bookId: toObjectId(bookId),
            quantity: 1,
            bookTitle: "Test Book",
            bookSize: "M",
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const batchId = batchRes.insertedId.toString();

      const result = await DistributionsService.findById(batchId);

      expect(result.id).toBe(batchId);
      expect(result.volunteer).toMatchObject({ name: "Volunteer One", identifier: "vol1" });
      expect(result.lines).toHaveLength(1);
      expect(result.lines[0].bookTitle).toBe("Test Book");
    });

    it("throws NotFoundError for non-existent id", async () => {
      const err = await DistributionsService.findById(new ObjectId().toString()).then(
        () => null,
        (e: unknown) => e as AppErrorLike
      );
      expect(err).not.toBeNull();
      expect((err as AppErrorLike).message).toContain("not found");
      expect((err as AppErrorLike).statusCode).toBe(404);
    });
  });
});
