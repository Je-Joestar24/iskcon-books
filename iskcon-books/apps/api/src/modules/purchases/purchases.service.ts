import { ObjectId } from "mongodb";
import { getDb, toObjectId, withTransaction } from "../../config";
import { NotFoundError, ConflictError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";

export class PurchasesService {
  static async create(
    data: { supplier?: string; notes?: string; lines: { bookId: string; quantity: number; unitCost?: number }[] },
    actorId: string
  ) {
    const totalAmount = data.lines.reduce((s, l) => s + (l.unitCost || 0) * l.quantity, 0);
    const now = new Date();

    const lines = data.lines.map((l) => ({
      _id: new ObjectId(),
      bookId: toObjectId(l.bookId),
      quantity: l.quantity,
      unitCost: l.unitCost || null,
    }));

    const db = getDb();
    const result = await db.collection("purchaseOrders").insertOne({
      supplier: data.supplier || null,
      status: "DRAFT",
      totalAmount,
      orderedAt: null,
      receivedAt: null,
      notes: data.notes || null,
      lines,
      createdAt: now,
      updatedAt: now,
    });

    const poId = result.insertedId.toString();

    await AuditService.log({
      actorId,
      action: "PURCHASE_ORDER_CREATED",
      entityType: "PurchaseOrder",
      entityId: poId,
      summary: `Purchase order created: ${data.lines.length} line items`,
      meta: { supplier: data.supplier, totalAmount },
    });

    return {
      id: poId,
      supplier: data.supplier || null,
      status: "DRAFT",
      totalAmount,
      notes: data.notes || null,
      lines: lines.map((l) => ({
        id: l._id.toString(),
        bookId: l.bookId.toString(),
        quantity: l.quantity,
        unitCost: l.unitCost,
      })),
      createdAt: now,
    };
  }

  static async receive(poId: string, actorId: string) {
    return withTransaction(async (session) => {
      const db = getDb();
      const po = await db.collection("purchaseOrders").findOne(
        { _id: toObjectId(poId) },
        { session }
      );
      if (!po) throw new NotFoundError("Purchase order");
      if (po.status === "RECEIVED") throw new ConflictError("Purchase order already received");
      if (po.status === "CANCELLED") throw new ConflictError("Purchase order is cancelled");

      // Update status
      await db.collection("purchaseOrders").updateOne(
        { _id: toObjectId(poId) },
        { $set: { status: "RECEIVED", receivedAt: new Date(), updatedAt: new Date() } },
        { session }
      );

      // Create stock movements for each line
      const stockDocs = po.lines.map((line: any) => ({
        bookId: line.bookId,
        movementType: "PURCHASE_IN",
        quantity: line.quantity,
        referenceType: "purchase_order",
        referenceId: poId,
        performedById: toObjectId(actorId),
        notes: `Received from PO ${poId}`,
        createdAt: new Date(),
      }));

      if (stockDocs.length > 0) {
        await db.collection("stockMovements").insertMany(stockDocs, { session });
      }

      await AuditService.log(
        {
          actorId,
          action: "PURCHASE_ORDER_RECEIVED",
          entityType: "PurchaseOrder",
          entityId: poId,
          summary: `Purchase order received: ${po.lines.length} line items`,
        },
        session
      );

      return {
        id: poId,
        ...po,
        _id: undefined,
        status: "RECEIVED",
        lines: po.lines.map((l: any) => ({
          id: l._id.toString(),
          bookId: l.bookId.toString(),
          quantity: l.quantity,
          unitCost: l.unitCost,
        })),
      };
    });
  }

  static async findMany(options: { status?: string; page?: number; limit?: number }) {
    const db = getDb();
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (options.status) filter.status = options.status;

    const total = await db.collection("purchaseOrders").countDocuments(filter);

    const rows = await db
      .collection("purchaseOrders")
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return {
      data: rows.map((po) => ({
        id: po._id.toString(),
        supplier: po.supplier,
        status: po.status,
        totalAmount: po.totalAmount ? Number(po.totalAmount) : null,
        total_amount: po.totalAmount ? Number(po.totalAmount) : null,
        orderedAt: po.orderedAt,
        receivedAt: po.receivedAt,
        notes: po.notes,
        createdAt: po.createdAt,
        updatedAt: po.updatedAt,
        lines: (po.lines || []).map((l: any) => ({
          id: l._id.toString(),
          book_id: l.bookId.toString(),
          quantity: l.quantity,
          unit_cost: l.unitCost,
        })),
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
