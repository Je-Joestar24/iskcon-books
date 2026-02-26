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
    search?: string;
    actorId?: string;
    action?: string;
    entityType?: string;
    entityId?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const db = getDb();
    const page = options.page ?? 1;
    const limit = options.limit ?? 10;
    const skip = (page - 1) * limit;

    const baseMatch: Record<string, unknown> = {};
    if (options.actorId) baseMatch.actorId = toObjectId(options.actorId);
    if (options.action) baseMatch.action = options.action;
    if (options.entityType) baseMatch.entityType = options.entityType;
    if (options.entityId) baseMatch.entityId = options.entityId;
    if (options.startDate || options.endDate) {
      baseMatch.createdAt = {};
      if (options.startDate) (baseMatch.createdAt as Record<string, Date>).$gte = options.startDate;
      if (options.endDate) (baseMatch.createdAt as Record<string, Date>).$lte = options.endDate;
    }

    const searchTerm = options.search?.trim();
    const searchRegex = searchTerm ? new RegExp(escapeRegex(searchTerm), "i") : null;

    const pipeline: unknown[] = [{ $match: baseMatch }];

    pipeline.push({
      $lookup: {
        from: "users",
        localField: "actorId",
        foreignField: "_id",
        as: "actor",
      },
    });
    pipeline.push({ $unwind: { path: "$actor", preserveNullAndEmptyArrays: true } });

    if (searchRegex) {
      pipeline.push({
        $match: {
          $or: [
            { summary: { $regex: searchRegex } },
            { "actor.name": { $regex: searchRegex } },
            { "actor.identifier": { $regex: searchRegex } },
          ],
        },
      });
    }

    pipeline.push({
      $facet: {
        total: [{ $count: "n" }],
        data: [
          { $sort: { createdAt: -1 as const } },
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              _id: 1,
              actorId: 1,
              actor: 1,
              action: 1,
              entityType: 1,
              entityId: 1,
              summary: 1,
              meta: 1,
              createdAt: 1,
            },
          },
        ],
      },
    });

    const result = await db.collection("auditEvents").aggregate(pipeline).toArray();
    const facet = result[0] as { total: [{ n: number }]; data: unknown[] };
    const total = facet?.total?.[0]?.n ?? 0;
    const rows = facet?.data ?? [];

    return {
      data: rows.map((r: Record<string, unknown>) => ({
        id: (r._id as ObjectId).toString(),
        actorId: r.actorId ? (r.actorId as ObjectId).toString() : null,
        actor: r.actor
          ? { name: (r.actor as Record<string, string>).name, identifier: (r.actor as Record<string, string>).identifier }
          : null,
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

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
