import { getDb, toObjectId } from "../../config";
import { AuditService } from "../audit/audit.service";
import { ValidationError } from "../../utils/errors";

export class InventoryService {
  /** Current stock levels derived from SUM of stockMovements. */
  static async getCurrentStock() {
    const db = getDb();

    const pipeline = [
      {
        $lookup: {
          from: "stockMovements",
          localField: "_id",
          foreignField: "bookId",
          as: "movements",
        },
      },
      { $match: { isActive: true } },
      {
        $project: {
          bookId: "$_id",
          bookTitle: "$title",
          bookSize: "$size",
          sortOrder: 1,
          currentStock: {
            $reduce: {
              input: "$movements",
              initialValue: 0,
              in: { $add: ["$$value", "$$this.quantity"] },
            },
          },
        },
      },
      { $sort: { sortOrder: 1 as const } },
    ];

    const rows = await db.collection("books").aggregate(pipeline).toArray();
    return rows.map((r) => ({
      bookId: r.bookId.toString(),
      bookTitle: r.bookTitle,
      bookSize: r.bookSize,
      currentStock: r.currentStock,
    }));
  }

  /** Global inventory counts (all active books). */
  static async getSummary(): Promise<{
    totalStock: number;
    outOfStock: number;
    lowStock: number;
  }> {
    const db = getDb();
    const pipeline = [
      {
        $lookup: {
          from: "stockMovements",
          localField: "_id",
          foreignField: "bookId",
          as: "movements",
        },
      },
      { $match: { isActive: true } },
      {
        $project: {
          currentStock: {
            $reduce: {
              input: "$movements",
              initialValue: 0,
              in: { $add: ["$$value", "$$this.quantity"] },
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          totalStock: { $sum: "$currentStock" },
          outOfStock: { $sum: { $cond: [{ $lte: ["$currentStock", 0] }, 1, 0] } },
          lowStock: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ["$currentStock", 0] }, { $lte: ["$currentStock", 10] }] },
                1,
                0,
              ] },
            },
        },
      },
    ];
    const result = await db.collection("books").aggregate(pipeline).toArray();
    const row = result[0];
    return {
      totalStock: row?.totalStock ?? 0,
      outOfStock: row?.outOfStock ?? 0,
      lowStock: row?.lowStock ?? 0,
    };
  }

  /** Paginated list with optional search. Limit default 10. */
  static async getCurrentStockPaginated(
    page: number = 1,
    limit: number = 10,
    search?: string
  ): Promise<{
    items: Array<{ bookId: string; bookTitle: string; bookSize: string; currentStock: number }>;
    total: number;
    totalPages: number;
  }> {
    const db = getDb();

    const basePipeline: object[] = [
      {
        $lookup: {
          from: "stockMovements",
          localField: "_id",
          foreignField: "bookId",
          as: "movements",
        },
      },
      { $match: { isActive: true } },
      {
        $project: {
          bookId: "$_id",
          bookTitle: "$title",
          bookSize: "$size",
          sortOrder: 1,
          currentStock: {
            $reduce: {
              input: "$movements",
              initialValue: 0,
              in: { $add: ["$$value", "$$this.quantity"] },
            },
          },
        },
      },
    ];

    const searchFilter =
      search && search.trim()
        ? { bookTitle: { $regex: search.trim(), $options: "i" } }
        : null;

    const facetPipeline: object[] = [
      ...basePipeline,
      ...(searchFilter ? [{ $match: searchFilter }] : []),
      {
        $facet: {
          count: [{ $count: "total" }],
          data: [
            { $sort: { sortOrder: 1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
          ],
        },
      },
    ];

    const result = await db.collection("books").aggregate(facetPipeline).toArray();
    const facet = result[0] || {};
    const total = facet.count?.[0]?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = (facet.data || []).map((r: { bookId: { toString: () => string }; bookTitle: string; bookSize: string; currentStock: number }) => ({
      bookId: r.bookId.toString(),
      bookTitle: r.bookTitle,
      bookSize: r.bookSize,
      currentStock: r.currentStock,
    }));

    return { items, total, totalPages };
  }

  /** Get current stock for multiple books. Returns Map<bookId, currentStock>. */
  static async getStockForBooks(bookIds: string[]): Promise<Map<string, number>> {
    if (bookIds.length === 0) return new Map();
    for (const id of bookIds) {
      if (!isValidObjectId(id)) throw new ValidationError("Invalid book ID");
    }
    const db = getDb();
    const ids = bookIds.map((id) => toObjectId(id));
    const agg = await db
      .collection("stockMovements")
      .aggregate([{ $match: { bookId: { $in: ids } } }, { $group: { _id: "$bookId", total: { $sum: "$quantity" } } }])
      .toArray();
    const map = new Map<string, number>();
    for (const idStr of bookIds) {
      const id = toObjectId(idStr);
      const row = agg.find((r) => (r as { _id: import("mongodb").ObjectId })._id.equals(id));
      map.set(idStr, row ? row.total : 0);
    }
    return map;
  }

  static async getBookStock(bookId: string) {
    if (!isValidObjectId(bookId)) throw new ValidationError("Invalid book ID");
    const db = getDb();

    // Aggregate total stock
    const stockAgg = await db
      .collection("stockMovements")
      .aggregate([
        { $match: { bookId: toObjectId(bookId) } },
        { $group: { _id: null, total: { $sum: "$quantity" } } },
      ])
      .toArray();
    const currentStock = stockAgg.length > 0 ? stockAgg[0].total : 0;

    // Recent movements with performer name
    const movementsPipeline = [
      { $match: { bookId: toObjectId(bookId) } },
      { $sort: { createdAt: -1 as const } },
      { $limit: 50 },
      {
        $lookup: {
          from: "users",
          localField: "performedById",
          foreignField: "_id",
          as: "performer",
        },
      },
      { $unwind: { path: "$performer", preserveNullAndEmptyArrays: true } },
    ];

    const movements = await db.collection("stockMovements").aggregate(movementsPipeline).toArray();

    return {
      bookId,
      currentStock,
      recentMovements: movements.map((m) => ({
        id: m._id.toString(),
        bookId: m.bookId.toString(),
        movementType: m.movementType,
        quantity: m.quantity,
        referenceType: m.referenceType,
        referenceId: m.referenceId,
        performedById: m.performedById.toString(),
        performedByName: m.performer?.name || null,
        notes: m.notes,
        createdAt: m.createdAt,
      })),
    };
  }

  static async adjust(bookId: string, quantity: number, notes: string, actorId: string) {
    if (!isValidObjectId(bookId)) throw new ValidationError("Invalid book ID");
    if (!isValidObjectId(actorId)) throw new ValidationError("Invalid actor ID");
    if (!Number.isFinite(quantity)) throw new ValidationError("Quantity must be a number");
    if (!Number.isInteger(quantity)) throw new ValidationError("Quantity must be an integer");
    if (quantity === 0) throw new ValidationError("Quantity must not be zero");
    const safeNotes = typeof notes === "string" ? notes.trim() : "";
    if (!safeNotes) throw new ValidationError("Notes are required");
    if (safeNotes.length > 500) throw new ValidationError("Notes must be 500 characters or less");
    const db = getDb();
    const now = new Date();

    const result = await db.collection("stockMovements").insertOne({
      bookId: toObjectId(bookId),
      movementType: "ADJUSTMENT",
      quantity,
      referenceType: "manual_adjustment",
      referenceId: null,
      performedById: toObjectId(actorId),
      notes: safeNotes,
      createdAt: now,
    });

    const movementId = result.insertedId.toString();

    await AuditService.log({
      actorId,
      action: "INVENTORY_ADJUSTED",
      entityType: "StockMovement",
      entityId: movementId,
      summary: `Inventory adjusted by ${quantity} for book ${bookId}: ${safeNotes}`,
      meta: { bookId, quantity, notes: safeNotes },
    });

    return {
      id: movementId,
      bookId,
      movementType: "ADJUSTMENT",
      quantity,
      notes: safeNotes,
      createdAt: now,
    };
  }
}

function isValidObjectId(id: string): boolean {
  return /^[0-9a-fA-F]{24}$/.test(id);
}
