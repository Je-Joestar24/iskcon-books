import { getDb, toObjectId } from "../../config";
import { NotFoundError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { CreateBookInput, UpdateBookInput } from "@iskcon/shared";

export class BooksService {
  static async findMany(options: { page?: number; limit?: number; size?: string; search?: string; activeOnly?: boolean }) {
    const db = getDb();
    const page = options.page || 1;
    const limit = options.limit || 100;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (options.size) filter.size = options.size;
    if (options.activeOnly !== false) filter.isActive = true;
    if (options.search) {
      filter.$or = [
        { title: { $regex: options.search, $options: "i" } },
        { author: { $regex: options.search, $options: "i" } },
      ];
    }

    const total = await db.collection("books").countDocuments(filter);

    const pipeline = [
      { $match: filter },
      { $sort: { sortOrder: 1 as const } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: "priceRules",
          let: { bookId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$bookId", "$$bookId"] }, isActive: true } },
            { $sort: { createdAt: -1 as const } },
            { $limit: 1 },
          ],
          as: "activePrice",
        },
      },
      { $unwind: { path: "$activePrice", preserveNullAndEmptyArrays: true } },
    ];

    const rows = await db.collection("books").aggregate(pipeline).toArray();

    return {
      data: rows.map((b) => ({
        id: b._id.toString(),
        title: b.title,
        author: b.author || null,
        size: b.size,
        sku: b.sku || null,
        isActive: b.isActive,
        sortOrder: b.sortOrder,
        currentPrice: b.activePrice ? Number(b.activePrice.price) : null,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async findById(id: string) {
    const db = getDb();
    const book = await db.collection("books").findOne({ _id: toObjectId(id) });
    if (!book) throw new NotFoundError("Book");

    const prices = await db
      .collection("priceRules")
      .find({ bookId: toObjectId(id) })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray();

    const activePrice = prices.find((p) => p.isActive);

    return {
      id: book._id.toString(),
      title: book.title,
      author: book.author || null,
      size: book.size,
      sku: book.sku || null,
      isActive: book.isActive,
      sortOrder: book.sortOrder,
      currentPrice: activePrice ? Number(activePrice.price) : null,
      priceRules: prices.map((p) => ({
        id: p._id.toString(),
        bookId: p.bookId.toString(),
        price: Number(p.price),
        isActive: p.isActive,
        validFrom: p.validFrom,
        validUntil: p.validUntil,
        createdAt: p.createdAt,
      })),
    };
  }

  static async create(input: CreateBookInput, actorId: string) {
    const db = getDb();
    const now = new Date();

    const result = await db.collection("books").insertOne({
      title: input.title,
      author: input.author || null,
      size: input.size,
      sku: input.sku || null,
      isActive: true,
      sortOrder: input.sortOrder || 0,
      createdAt: now,
      updatedAt: now,
    });

    const bookId = result.insertedId.toString();

    await AuditService.log({
      actorId,
      action: "BOOK_CREATED",
      entityType: "Book",
      entityId: bookId,
      summary: `Book created: ${input.title} (${input.size})`,
      meta: { title: input.title, size: input.size, sku: input.sku },
    });

    return {
      id: bookId,
      title: input.title,
      author: input.author || null,
      size: input.size,
      sku: input.sku || null,
      isActive: true,
      sortOrder: input.sortOrder || 0,
      createdAt: now,
      updatedAt: now,
    };
  }

  static async update(id: string, input: UpdateBookInput, actorId: string) {
    const db = getDb();
    const existing = await db.collection("books").findOne({ _id: toObjectId(id) });
    if (!existing) throw new NotFoundError("Book");

    const updates: Record<string, any> = { updatedAt: new Date() };
    if (input.title !== undefined) updates.title = input.title;
    if (input.author !== undefined) updates.author = input.author;
    if (input.size !== undefined) updates.size = input.size;
    if (input.sku !== undefined) updates.sku = input.sku;
    if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder;
    if (input.isActive !== undefined) updates.isActive = input.isActive;

    await db.collection("books").updateOne(
      { _id: toObjectId(id) },
      { $set: updates }
    );

    const updated = await db.collection("books").findOne({ _id: toObjectId(id) });

    await AuditService.log({
      actorId,
      action: "BOOK_UPDATED",
      entityType: "Book",
      entityId: id,
      summary: `Book updated: ${updated!.title}`,
      meta: { changes: input },
    });

    return {
      id: updated!._id.toString(),
      title: updated!.title,
      author: updated!.author || null,
      size: updated!.size,
      sku: updated!.sku || null,
      isActive: updated!.isActive,
      sortOrder: updated!.sortOrder,
      createdAt: updated!.createdAt,
      updatedAt: updated!.updatedAt,
    };
  }

  static async setPrice(bookId: string, price: number, actorId: string) {
    const db = getDb();
    const existing = await db.collection("books").findOne({ _id: toObjectId(bookId) });
    if (!existing) throw new NotFoundError("Book");

    await db.collection("priceRules").updateMany(
      { bookId: toObjectId(bookId), isActive: true },
      { $set: { isActive: false } }
    );

    const result = await db.collection("priceRules").insertOne({
      bookId: toObjectId(bookId),
      price,
      isActive: true,
      validFrom: new Date(),
      validUntil: null,
      createdAt: new Date(),
    });

    const ruleId = result.insertedId.toString();

    await AuditService.log({
      actorId,
      action: "PRICE_CHANGED",
      entityType: "PriceRule",
      entityId: ruleId,
      summary: `Price set to $${price} for ${existing.title}`,
      meta: { bookId, price },
    });

    return {
      id: ruleId,
      bookId,
      price,
      isActive: true,
      validFrom: new Date(),
      createdAt: new Date(),
    };
  }
}
