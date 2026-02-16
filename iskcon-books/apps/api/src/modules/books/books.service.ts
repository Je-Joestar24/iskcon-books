import { Prisma } from "@prisma/client";
import { prisma } from "../../config";
import { NotFoundError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";
import type { CreateBookInput, UpdateBookInput } from "@iskcon/shared";

export class BooksService {
  static async findMany(options: {
    page?: number;
    limit?: number;
    size?: string;
    search?: string;
    activeOnly?: boolean;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 100;
    const skip = (page - 1) * limit;

    const where: Prisma.BookWhereInput = {};
    if (options.size) where.size = options.size as any;
    if (options.activeOnly !== false) where.isActive = true;
    if (options.search) {
      where.OR = [
        { title: { contains: options.search, mode: "insensitive" } },
        { author: { contains: options.search, mode: "insensitive" } },
      ];
    }

    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        include: {
          priceRules: {
            where: { isActive: true },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
        orderBy: { sortOrder: "asc" },
        skip,
        take: limit,
      }),
      prisma.book.count({ where }),
    ]);

    const data = books.map((book) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      size: book.size,
      sku: book.sku,
      isActive: book.isActive,
      sortOrder: book.sortOrder,
      currentPrice: book.priceRules[0]
        ? Number(book.priceRules[0].price)
        : null,
    }));

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async findById(id: string) {
    const book = await prisma.book.findUnique({
      where: { id },
      include: {
        priceRules: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    });

    if (!book) throw new NotFoundError("Book");
    return {
      ...book,
      currentPrice: book.priceRules.find((p) => p.isActive)
        ? Number(book.priceRules.find((p) => p.isActive)!.price)
        : null,
    };
  }

  static async create(input: CreateBookInput, actorId: string) {
    const book = await prisma.book.create({
      data: {
        title: input.title,
        author: input.author,
        size: input.size as any,
        sku: input.sku,
        sortOrder: input.sortOrder,
      },
    });

    await AuditService.log({
      actorId,
      action: "BOOK_CREATED",
      entityType: "Book",
      entityId: book.id,
      summary: `Book created: ${book.title} (${book.size})`,
      meta: { title: book.title, size: book.size, sku: book.sku },
    });

    return book;
  }

  static async update(id: string, input: UpdateBookInput, actorId: string) {
    const existing = await prisma.book.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Book");

    const book = await prisma.book.update({
      where: { id },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.author !== undefined && { author: input.author }),
        ...(input.size !== undefined && { size: input.size as any }),
        ...(input.sku !== undefined && { sku: input.sku }),
        ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
    });

    await AuditService.log({
      actorId,
      action: "BOOK_UPDATED",
      entityType: "Book",
      entityId: book.id,
      summary: `Book updated: ${book.title}`,
      meta: { changes: input },
    });

    return book;
  }

  static async setPrice(
    bookId: string,
    price: number,
    actorId: string
  ) {
    const book = await prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundError("Book");

    await prisma.priceRule.updateMany({
      where: { bookId, isActive: true },
      data: { isActive: false },
    });

    const priceRule = await prisma.priceRule.create({
      data: {
        bookId,
        price,
        isActive: true,
      },
    });

    await AuditService.log({
      actorId,
      action: "PRICE_CHANGED",
      entityType: "PriceRule",
      entityId: priceRule.id,
      summary: `Price set to $${price} for ${book.title}`,
      meta: { bookId, price },
    });

    return priceRule;
  }
}
