import { ObjectId } from "mongodb";
import { getDb, toObjectId, withOptionalTransaction } from "../../config";
import { NotFoundError, ForbiddenError, ConflictError, ValidationError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import { InventoryService } from "../inventory/inventory.service";
import type { CreateDistributionInput } from "@iskcon/shared";

const STOCK_ERROR = "Invalid distribution: quantities exceed current inventory stock";

function buildStockErrorMessage(overages: { title: string; requested: number; available: number }[]) {
  const details = overages.map((o) => `${o.title}: requested ${o.requested}, available ${o.available}`).join("; ");
  return `${STOCK_ERROR}. ${details}`;
}

export class DistributionsService {
  /**
   * Create a distribution batch with embedded lines.
   * Personal stock → APPROVED immediately. Temple stock → DRAFT.
   */
  static async create(input: CreateDistributionInput, volunteerId: string) {
    const db = getDb();
    const bookIds = input.lines.map((l) => toObjectId(l.bookId));

    const books = await db
      .collection("books")
      .find({ _id: { $in: bookIds }, isActive: true })
      .toArray();

    if (books.length !== bookIds.length) {
      throw new ValidationError("One or more books are invalid or inactive");
    }
    const bookMap = new Map(books.map((b) => [b._id.toString(), b]));

    // Get active prices for each book
    const pricePromises = books.map(async (b) => {
      const rule = await db
        .collection("priceRules")
        .findOne({ bookId: b._id, isActive: true }, { sort: { createdAt: -1 } });
      return { bookId: b._id.toString(), price: rule ? Number(rule.price) : null };
    });
    const priceResults = await Promise.all(pricePromises);
    const priceMap = new Map(priceResults.map((p) => [p.bookId, p.price]));

    const isPersonal = input.stockSource === "PERSONAL";
    const status = isPersonal ? "APPROVED" : "DRAFT";
    const now = new Date();

    const lines = input.lines.map((line) => {
      const book = bookMap.get(line.bookId)!;
      return {
        _id: new ObjectId(),
        bookId: toObjectId(line.bookId),
        quantity: line.quantity,
        unitPrice: priceMap.get(line.bookId) || null,
        bookTitle: book.title,
        bookSize: book.size,
      };
    });

    if (input.stockSource === "TEMPLE") {
      const stockMap = await InventoryService.getStockForBooks(input.lines.map((l) => l.bookId));
      const overages: { title: string; requested: number; available: number }[] = [];
      for (const line of lines) {
        const bookIdStr = line.bookId.toString();
        const available = stockMap.get(bookIdStr) ?? 0;
        if (line.quantity > available) {
          overages.push({ title: line.bookTitle, requested: line.quantity, available });
        }
      }
      if (overages.length > 0) throw new ValidationError(buildStockErrorMessage(overages));
    }

    const batchDoc = {
      volunteerId: toObjectId(volunteerId),
      status,
      stockSource: input.stockSource,
      paymentType: input.paymentType,
      sessionTotal: input.sessionTotal || null,
      paidToTemple: input.paidToTemple ?? null,
      paymentMethod: input.paymentMethod || null,
      notes: input.notes || null,
      approvedById: null as ObjectId | null,
      approvedAt: null as Date | null,
      lines,
      createdAt: now,
      updatedAt: now,
    };

    const result = await db.collection("distributionBatches").insertOne(batchDoc);

    await AuditService.log({
      actorId: volunteerId,
      action: "DISTRIBUTION_CREATED",
      entityType: "DistributionBatch",
      entityId: result.insertedId.toString(),
      summary: `Distribution created (${input.stockSource}, ${input.paymentType}, ${input.lines.length} books)`,
      meta: { stockSource: input.stockSource, paymentType: input.paymentType, lineCount: input.lines.length, status },
    });

    return {
      id: result.insertedId.toString(),
      ...batchDoc,
      _id: undefined,
      volunteerId: volunteerId,
      lines: lines.map((l) => ({
        id: l._id.toString(),
        bookId: l.bookId.toString(),
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        bookTitle: l.bookTitle,
        bookSize: l.bookSize,
      })),
    };
  }

  /** Submit a DRAFT temple-stock distribution: DRAFT → PENDING_APPROVAL */
  static async submit(batchId: string, volunteerId: string) {
    const db = getDb();
    const batch = await db.collection("distributionBatches").findOne({ _id: toObjectId(batchId) });
    if (!batch) throw new NotFoundError("Distribution");

    if (batch.volunteerId.toString() !== volunteerId) {
      throw new ForbiddenError("You can only submit your own distributions");
    }
    if (batch.status !== "DRAFT") throw new ConflictError(`Cannot submit distribution with status '${batch.status}'`);
    if (batch.stockSource !== "TEMPLE") throw new ConflictError("Only temple stock distributions need approval");

    const bookIds = batch.lines.map((l: { bookId: ObjectId }) => l.bookId.toString());
    const stockMap = await InventoryService.getStockForBooks(bookIds);
    const overages: { title: string; requested: number; available: number }[] = [];
    for (const line of batch.lines) {
      const bookIdStr = line.bookId.toString();
      const available = stockMap.get(bookIdStr) ?? 0;
      if (line.quantity > available) {
        overages.push({ title: line.bookTitle, requested: line.quantity, available });
      }
    }
    if (overages.length > 0) throw new ValidationError(buildStockErrorMessage(overages));

    await db.collection("distributionBatches").updateOne(
      { _id: toObjectId(batchId) },
      { $set: { status: "PENDING_APPROVAL", updatedAt: new Date() } }
    );

    await AuditService.log({
      actorId: volunteerId,
      action: "DISTRIBUTION_SUBMITTED",
      entityType: "DistributionBatch",
      entityId: batchId,
      summary: "Distribution submitted for approval",
    });

    return { id: batchId, status: "PENDING_APPROVAL" };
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
    return withOptionalTransaction(async (session) => {
      const db = getDb();
      const opts = session ? { session } : {};
      const batch = await db.collection("distributionBatches").findOne(
        { _id: toObjectId(batchId) },
        opts
      );
      if (!batch) throw new NotFoundError("Distribution");

      if (batch.status === "APPROVED") throw new ConflictError("Distribution is already approved");
      if (batch.status === "REJECTED") throw new ConflictError("Distribution is already rejected");
      if (batch.status !== "PENDING_APPROVAL") {
        throw new ConflictError(`Cannot approve distribution with status '${batch.status}'`);
      }

      const bookIds = batch.lines.map((l: { bookId: ObjectId }) => l.bookId.toString());
      const stockMap = await InventoryService.getStockForBooks(bookIds);
      const overages: { title: string; requested: number; available: number }[] = [];
      for (const line of batch.lines) {
        const bookIdStr = line.bookId.toString();
        const available = stockMap.get(bookIdStr) ?? 0;
        if (line.quantity > available) {
          overages.push({ title: line.bookTitle, requested: line.quantity, available });
        }
      }
      if (overages.length > 0) throw new ValidationError(buildStockErrorMessage(overages));

      // 1. Update status
      await db.collection("distributionBatches").updateOne(
        { _id: toObjectId(batchId) },
        {
          $set: {
            status: "APPROVED",
            approvedById: toObjectId(approverId),
            approvedAt: new Date(),
            updatedAt: new Date(),
          },
        },
        opts
      );

      // 2. Create stock movements for each line
      const stockDocs = batch.lines.map((line: any) => ({
        bookId: line.bookId,
        movementType: "DISTRIBUTION_OUT",
        quantity: -line.quantity,
        referenceType: "distribution",
        referenceId: batchId,
        performedById: toObjectId(approverId),
        notes: `Distribution approved for batch ${batchId}`,
        createdAt: new Date(),
      }));

      if (stockDocs.length > 0) {
        await db.collection("stockMovements").insertMany(stockDocs, opts);
      }

      // 3. If PAID, create ledger charge
      if (batch.paymentType === "PAID") {
        const totalCharge = batch.lines.reduce((sum: number, l: any) => {
          const price = l.unitPrice ? Number(l.unitPrice) : 0;
          return sum + price * l.quantity;
        }, 0);

        if (totalCharge > 0) {
          await db.collection("ledgerEntries").insertOne(
            {
              userId: batch.volunteerId,
              entryType: "CHARGE",
              amount: totalCharge,
              referenceType: "distribution",
              referenceId: batchId,
              description: `Charge for distribution batch ${batchId}`,
              createdAt: new Date(),
            },
            opts
          );
        }
      }

      // 4. Audit
      await AuditService.log(
        {
          actorId: approverId,
          action: "DISTRIBUTION_APPROVED",
          entityType: "DistributionBatch",
          entityId: batchId,
          summary: `Distribution approved (${batch.lines.length} lines)`,
          meta: {
            volunteerId: batch.volunteerId.toString(),
            paymentType: batch.paymentType,
            lineCount: batch.lines.length,
          },
        },
        session ?? undefined
      );

      return { id: batchId, status: "APPROVED" };
    });
  }

  /** Reject: no stock movement, no ledger entry. */
  static async reject(batchId: string, approverId: string, reason?: string) {
    return withOptionalTransaction(async (session) => {
      const db = getDb();
      const opts = session ? { session } : {};
      const batch = await db.collection("distributionBatches").findOne(
        { _id: toObjectId(batchId) },
        opts
      );
      if (!batch) throw new NotFoundError("Distribution");

      if (batch.status === "REJECTED") throw new ConflictError("Distribution is already rejected");
      if (batch.status === "APPROVED") throw new ConflictError("Cannot reject an already approved distribution");
      if (batch.status !== "PENDING_APPROVAL") {
        throw new ConflictError(`Cannot reject distribution with status '${batch.status}'`);
      }

      const newNotes = reason
        ? `${batch.notes || ""}\nRejection reason: ${reason}`.trim()
        : batch.notes;

      await db.collection("distributionBatches").updateOne(
        { _id: toObjectId(batchId) },
        {
          $set: {
            status: "REJECTED",
            approvedById: toObjectId(approverId),
            approvedAt: new Date(),
            notes: newNotes,
            updatedAt: new Date(),
          },
        },
        opts
      );

      await AuditService.log(
        {
          actorId: approverId,
          action: "DISTRIBUTION_REJECTED",
          entityType: "DistributionBatch",
          entityId: batchId,
          summary: `Distribution rejected${reason ? `: ${reason}` : ""}`,
          meta: { volunteerId: batch.volunteerId.toString(), reason },
        },
        session ?? undefined
      );

      return { id: batchId, status: "REJECTED" };
    });
  }

  static async findMany(options: {
    page?: number;
    limit?: number;
    volunteerId?: string;
    status?: string;
    stockSource?: string;
    paymentType?: string;
  }) {
    const db = getDb();
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (options.volunteerId) filter.volunteerId = toObjectId(options.volunteerId);
    if (options.status) filter.status = options.status;
    if (options.stockSource) filter.stockSource = options.stockSource;
    if (options.paymentType) filter.paymentType = options.paymentType;

    const total = await db.collection("distributionBatches").countDocuments(filter);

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
          as: "volunteer",
        },
      },
      { $unwind: "$volunteer" },
      {
        $lookup: {
          from: "users",
          localField: "approvedById",
          foreignField: "_id",
          as: "approver",
        },
      },
      { $unwind: { path: "$approver", preserveNullAndEmptyArrays: true } },
    ];

    const rows = await db.collection("distributionBatches").aggregate(pipeline).toArray();

    return {
      data: rows.map((r) => ({
        id: r._id.toString(),
        volunteerId: r.volunteerId.toString(),
        volunteer: { name: r.volunteer.name, identifier: r.volunteer.identifier },
        status: r.status,
        stockSource: r.stockSource,
        paymentType: r.paymentType,
        sessionTotal: r.sessionTotal ? Number(r.sessionTotal) : null,
        paidToTemple: r.paidToTemple,
        paymentMethod: r.paymentMethod,
        notes: r.notes,
        approvedBy: r.approver ? { name: r.approver.name } : null,
        approvedAt: r.approvedAt,
        createdAt: r.createdAt,
        lines: (r.lines || []).map((l: any) => ({
          id: l._id.toString(),
          bookId: l.bookId.toString(),
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          bookTitle: l.bookTitle,
          bookSize: l.bookSize,
        })),
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async findById(id: string) {
    const db = getDb();

    const pipeline = [
      { $match: { _id: toObjectId(id) } },
      {
        $lookup: {
          from: "users",
          localField: "volunteerId",
          foreignField: "_id",
          as: "volunteer",
        },
      },
      { $unwind: "$volunteer" },
      {
        $lookup: {
          from: "users",
          localField: "approvedById",
          foreignField: "_id",
          as: "approver",
        },
      },
      { $unwind: { path: "$approver", preserveNullAndEmptyArrays: true } },
    ];

    const rows = await db.collection("distributionBatches").aggregate(pipeline).toArray();
    if (rows.length === 0) throw new NotFoundError("Distribution");
    const r = rows[0];

    return {
      id: r._id.toString(),
      volunteerId: r.volunteerId.toString(),
      volunteer: { name: r.volunteer.name, identifier: r.volunteer.identifier },
      status: r.status,
      stockSource: r.stockSource,
      paymentType: r.paymentType,
      sessionTotal: r.sessionTotal ? Number(r.sessionTotal) : null,
      paidToTemple: r.paidToTemple,
      paymentMethod: r.paymentMethod,
      notes: r.notes,
      approvedBy: r.approver ? { name: r.approver.name } : null,
      approvedAt: r.approvedAt,
      createdAt: r.createdAt,
      lines: (r.lines || []).map((l: any) => ({
        id: l._id.toString(),
        bookId: l.bookId.toString(),
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        bookTitle: l.bookTitle,
        bookSize: l.bookSize,
      })),
    };
  }

  static async getVolunteerSummary(options: {
    volunteerId: string;
    from?: Date;
    to?: Date;
  }) {
    const db = getDb();
    const match: Record<string, any> = {
      volunteerId: toObjectId(options.volunteerId),
    };
    if (options.from || options.to) {
      match.createdAt = {};
      if (options.from) match.createdAt.$gte = options.from;
      if (options.to) match.createdAt.$lte = options.to;
    }

    const pipeline = [
      { $match: match },
      { $unwind: "$lines" },
      {
        $group: {
          _id: "$_id",
          status: { $first: "$status" },
          stockSource: { $first: "$stockSource" },
          paymentType: { $first: "$paymentType" },
          sessionTotal: { $first: "$sessionTotal" },
          booksInBatch: { $sum: "$lines.quantity" },
        },
      },
      {
        $group: {
          _id: null,
          totalBatches: { $sum: 1 },
          totalBooks: { $sum: "$booksInBatch" },
          approvedBatches: {
            $sum: { $cond: [{ $eq: ["$status", "APPROVED"] }, 1, 0] },
          },
          pendingBatches: {
            $sum: {
              $cond: [{ $eq: ["$status", "PENDING_APPROVAL"] }, 1, 0],
            },
          },
          rejectedBatches: {
            $sum: { $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0] },
          },
          templeBooks: {
            $sum: {
              $cond: [{ $eq: ["$stockSource", "TEMPLE"] }, "$booksInBatch", 0],
            },
          },
          personalBooks: {
            $sum: {
              $cond: [{ $eq: ["$stockSource", "PERSONAL"] }, "$booksInBatch", 0],
            },
          },
          paidBooks: {
            $sum: {
              $cond: [{ $eq: ["$paymentType", "PAID"] }, "$booksInBatch", 0],
            },
          },
          freeBooks: {
            $sum: {
              $cond: [{ $eq: ["$paymentType", "FREE"] }, "$booksInBatch", 0],
            },
          },
          totalPaidAmount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$paymentType", "PAID"] },
                    { $ifNull: ["$sessionTotal", false] },
                  ],
                },
                "$sessionTotal",
                0,
              ],
            },
          },
        },
      },
    ];

    const [row] = await db
      .collection("distributionBatches")
      .aggregate(pipeline)
      .toArray();

    return {
      totalBatches: row?.totalBatches ?? 0,
      totalBooks: row?.totalBooks ?? 0,
      approvedBatches: row?.approvedBatches ?? 0,
      pendingBatches: row?.pendingBatches ?? 0,
      rejectedBatches: row?.rejectedBatches ?? 0,
      templeBooks: row?.templeBooks ?? 0,
      personalBooks: row?.personalBooks ?? 0,
      paidBooks: row?.paidBooks ?? 0,
      freeBooks: row?.freeBooks ?? 0,
      totalPaidAmount: row?.totalPaidAmount
        ? Number(row.totalPaidAmount)
        : 0,
    };
  }
}
