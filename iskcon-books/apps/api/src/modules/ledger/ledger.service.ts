import { getDb, toObjectId } from "../../config";
import { AuditService } from "../audit/audit.service";

export class LedgerService {
  /** Balance = SUM(amount). Positive = user owes temple. */
  static async getBalance(userId: string) {
    const db = getDb();
    const agg = await db
      .collection("ledgerEntries")
      .aggregate([
        { $match: { userId: toObjectId(userId) } },
        { $group: { _id: null, balance: { $sum: "$amount" } } },
      ])
      .toArray();

    return { userId, balance: agg.length > 0 ? Number(agg[0].balance) : 0 };
  }

  static async getAllBalances() {
    const db = getDb();
    const pipeline = [
      {
        $group: {
          _id: "$userId",
          balance: { $sum: "$amount" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          userId: "$_id",
          userName: "$user.name",
          userIdentifier: "$user.identifier",
          balance: 1,
        },
      },
    ];

    const rows = await db.collection("ledgerEntries").aggregate(pipeline).toArray();
    return rows.map((r) => ({
      userId: r.userId.toString(),
      userName: r.userName,
      userIdentifier: r.userIdentifier,
      balance: Number(r.balance),
    }));
  }

  static async getEntries(options: { userId?: string; page?: number; limit?: number }) {
    const db = getDb();
    const page = options.page || 1;
    const limit = options.limit || 50;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (options.userId) filter.userId = toObjectId(options.userId);

    const total = await db.collection("ledgerEntries").countDocuments(filter);

    const pipeline = [
      { $match: filter },
      { $sort: { createdAt: -1 as const } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
    ];

    const rows = await db.collection("ledgerEntries").aggregate(pipeline).toArray();

    return {
      data: rows.map((e) => ({
        id: e._id.toString(),
        user_id: e.userId.toString(),
        user_name: e.user.name,
        user_identifier: e.user.identifier,
        entry_type: e.entryType,
        amount: Number(e.amount),
        reference_type: e.referenceType,
        reference_id: e.referenceId,
        description: e.description,
        created_at: e.createdAt,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async recordPayment(userId: string, amount: number, description: string, actorId: string) {
    const db = getDb();
    const now = new Date();

    const result = await db.collection("ledgerEntries").insertOne({
      userId: toObjectId(userId),
      entryType: "PAYMENT",
      amount: -Math.abs(amount),
      referenceType: "payment",
      referenceId: null,
      description,
      createdAt: now,
    });

    const entryId = result.insertedId.toString();

    await AuditService.log({
      actorId,
      action: "LEDGER_PAYMENT_RECORDED",
      entityType: "LedgerEntry",
      entityId: entryId,
      summary: `Payment of $${amount} recorded for user ${userId}`,
      meta: { userId, amount, description },
    });

    return {
      id: entryId,
      userId,
      entryType: "PAYMENT",
      amount: -Math.abs(amount),
      description,
      createdAt: now,
    };
  }
}
