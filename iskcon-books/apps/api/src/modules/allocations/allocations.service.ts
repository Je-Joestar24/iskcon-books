import { getDb, toObjectId, withTransaction } from "../../config";
import { NotFoundError, ConflictError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";

export class AllocationsService {
  static async create(volunteerId: string, bookId: string, quantity: number, actorId: string) {
    const db = getDb();
    const now = new Date();

    const result = await db.collection("allocations").insertOne({
      volunteerId: toObjectId(volunteerId),
      bookId: toObjectId(bookId),
      quantity,
      status: "PENDING",
      approvedById: null,
      approvedAt: null,
      createdAt: now,
    });

    const allocId = result.insertedId.toString();

    const book = await db.collection("books").findOne({ _id: toObjectId(bookId) });
    const user = await db.collection("users").findOne({ _id: toObjectId(volunteerId) });

    await AuditService.log({
      actorId,
      action: "ALLOCATION_CREATED",
      entityType: "Allocation",
      entityId: allocId,
      summary: `Allocation of ${quantity} books created for volunteer`,
      meta: { volunteerId, bookId, quantity },
    });

    return {
      id: allocId,
      volunteerId,
      bookId,
      quantity,
      status: "PENDING",
      createdAt: now,
      volunteer: user ? { name: user.name } : null,
      book: book ? { title: book.title, size: book.size } : null,
    };
  }

  static async approve(allocationId: string, approverId: string) {
    return withTransaction(async (session) => {
      const db = getDb();
      const alloc = await db.collection("allocations").findOne(
        { _id: toObjectId(allocationId) },
        { session }
      );
      if (!alloc) throw new NotFoundError("Allocation");
      if (alloc.status !== "PENDING") throw new ConflictError(`Cannot approve allocation with status '${alloc.status}'`);

      // Update allocation status
      await db.collection("allocations").updateOne(
        { _id: toObjectId(allocationId) },
        { $set: { status: "APPROVED", approvedById: toObjectId(approverId), approvedAt: new Date() } },
        { session }
      );

      // Create stock movement (reduce inventory)
      await db.collection("stockMovements").insertOne(
        {
          bookId: alloc.bookId,
          movementType: "ALLOCATION_OUT",
          quantity: -alloc.quantity,
          referenceType: "allocation",
          referenceId: allocationId,
          performedById: toObjectId(approverId),
          notes: `Allocated to volunteer ${alloc.volunteerId.toString()}`,
          createdAt: new Date(),
        },
        { session }
      );

      // Create ledger charge if price exists
      const priceRule = await db.collection("priceRules").findOne(
        { bookId: alloc.bookId, isActive: true },
        { sort: { createdAt: -1 }, session }
      );

      if (priceRule) {
        const charge = Number(priceRule.price) * alloc.quantity;
        await db.collection("ledgerEntries").insertOne(
          {
            userId: alloc.volunteerId,
            entryType: "CHARGE",
            amount: charge,
            referenceType: "allocation",
            referenceId: allocationId,
            description: `Allocation charge: ${alloc.quantity} books`,
            createdAt: new Date(),
          },
          { session }
        );
      }

      // Audit
      const book = await db.collection("books").findOne({ _id: alloc.bookId }, { session });
      await AuditService.log(
        {
          actorId: approverId,
          action: "ALLOCATION_APPROVED",
          entityType: "Allocation",
          entityId: allocationId,
          summary: `Allocation approved: ${alloc.quantity}x ${book?.title || "unknown"}`,
          meta: { volunteerId: alloc.volunteerId.toString(), bookId: alloc.bookId.toString(), quantity: alloc.quantity },
        },
        session
      );

      return { id: allocationId, status: "APPROVED" };
    });
  }

  static async reject(allocationId: string, approverId: string) {
    return withTransaction(async (session) => {
      const db = getDb();
      const alloc = await db.collection("allocations").findOne(
        { _id: toObjectId(allocationId) },
        { session }
      );
      if (!alloc) throw new NotFoundError("Allocation");
      if (alloc.status !== "PENDING") throw new ConflictError(`Cannot reject allocation with status '${alloc.status}'`);

      await db.collection("allocations").updateOne(
        { _id: toObjectId(allocationId) },
        { $set: { status: "REJECTED", approvedById: toObjectId(approverId), approvedAt: new Date() } },
        { session }
      );

      await AuditService.log(
        {
          actorId: approverId,
          action: "ALLOCATION_REJECTED",
          entityType: "Allocation",
          entityId: allocationId,
          summary: "Allocation rejected",
        },
        session
      );

      return { id: allocationId, status: "REJECTED" };
    });
  }

  static async findMany(options: { volunteerId?: string; status?: string; page?: number; limit?: number }) {
    const db = getDb();
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (options.volunteerId) filter.volunteerId = toObjectId(options.volunteerId);
    if (options.status) filter.status = options.status;

    const total = await db.collection("allocations").countDocuments(filter);

    const pipeline = [
      { $match: filter },
      { $sort: { createdAt: -1 as const } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: "users",
          localField: "volunteerId",
          foreignField: "_id",
          as: "volunteerDoc",
        },
      },
      { $unwind: "$volunteerDoc" },
      {
        $lookup: {
          from: "books",
          localField: "bookId",
          foreignField: "_id",
          as: "bookDoc",
        },
      },
      { $unwind: "$bookDoc" },
    ];

    const rows = await db.collection("allocations").aggregate(pipeline).toArray();

    return {
      data: rows.map((r) => ({
        id: r._id.toString(),
        volunteerId: r.volunteerId.toString(),
        bookId: r.bookId.toString(),
        quantity: r.quantity,
        status: r.status,
        approvedById: r.approvedById?.toString() || null,
        approvedAt: r.approvedAt,
        createdAt: r.createdAt,
        volunteer: { id: r.volunteerId.toString(), name: r.volunteerDoc.name },
        book: { id: r.bookId.toString(), title: r.bookDoc.title, size: r.bookDoc.size },
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
