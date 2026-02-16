import { ClientSession, ObjectId } from "mongodb";
import { getDb, toObjectId } from "../../config";

interface CreateAuditEventParams {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  meta?: Record<string, unknown>;
}

export class AuditService {
  /**
   * Create an audit event.
   * Pass a ClientSession to run inside an existing MongoDB transaction.
   */
  static async log(params: CreateAuditEventParams, session?: ClientSession) {
    const db = getDb();
    const doc = {
      actorId: params.actorId ? toObjectId(params.actorId) : null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      summary: params.summary,
      meta: params.meta || null,
      createdAt: new Date(),
    };
    const opts = session ? { session } : {};
    const result = await db.collection("auditEvents").insertOne(doc, opts);
    return { _id: result.insertedId, ...doc };
  }

  static async findMany(options: {
    page?: number;
    limit?: number;
    actorId?: string;
    action?: string;
    entityType?: string;
    entityId?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const db = getDb();
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (options.actorId) filter.actorId = toObjectId(options.actorId);
    if (options.action) filter.action = options.action;
    if (options.entityType) filter.entityType = options.entityType;
    if (options.entityId) filter.entityId = options.entityId;
    if (options.startDate || options.endDate) {
      filter.createdAt = {};
      if (options.startDate) filter.createdAt.$gte = options.startDate;
      if (options.endDate) filter.createdAt.$lte = options.endDate;
    }

    const total = await db.collection("auditEvents").countDocuments(filter);

    const pipeline = [
      { $match: filter },
      { $sort: { createdAt: -1 as const } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: "users",
          localField: "actorId",
          foreignField: "_id",
          as: "actor",
        },
      },
      { $unwind: { path: "$actor", preserveNullAndEmptyArrays: true } },
    ];

    const rows = await db.collection("auditEvents").aggregate(pipeline).toArray();

    return {
      data: rows.map((r) => ({
        id: r._id.toString(),
        actorId: r.actorId?.toString() || null,
        actor: r.actor ? { name: r.actor.name, identifier: r.actor.identifier } : null,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        summary: r.summary,
        meta: r.meta,
        createdAt: r.createdAt,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
