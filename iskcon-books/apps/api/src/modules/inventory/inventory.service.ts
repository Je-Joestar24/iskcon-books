import { getDb, toObjectId } from "../../config";
import { AuditService } from "../audit/audit.service";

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

  /** Get current stock for multiple books. Returns Map<bookId, currentStock>. */
  static async getStockForBooks(bookIds: string[]): Promise<Map<string, number>> {
    if (bookIds.length === 0) return new Map();
    const db = getDb();
    const ids = bookIds.map((id) => toObjectId(id));
    const agg = await db
      .collection("stockMovements")
      .aggregate([{ $match: { bookId: { $in: ids } } }, { $group: { _id: "$bookId", total: { $sum: "$quantity" } } }])
      .toArray();
    const map = new Map<string, number>();
    for (const idStr of bookIds) {
      const id = toObjectId(idStr);
      const row = agg.find((r: { _id: import("mongodb").ObjectId }) => r._id.equals(id));
      map.set(idStr, row ? row.total : 0);
    }
    return map;
  }

  static async getBookStock(bookId: string) {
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
    const db = getDb();
    const now = new Date();

    const result = await db.collection("stockMovements").insertOne({
      bookId: toObjectId(bookId),
      movementType: "ADJUSTMENT",
      quantity,
      referenceType: "manual_adjustment",
      referenceId: null,
      performedById: toObjectId(actorId),
      notes,
      createdAt: now,
    });

    const movementId = result.insertedId.toString();

    await AuditService.log({
      actorId,
      action: "INVENTORY_ADJUSTED",
      entityType: "StockMovement",
      entityId: movementId,
      summary: `Inventory adjusted by ${quantity} for book ${bookId}: ${notes}`,
      meta: { bookId, quantity, notes },
    });

    return {
      id: movementId,
      bookId,
      movementType: "ADJUSTMENT",
      quantity,
      notes,
      createdAt: now,
    };
  }
}
