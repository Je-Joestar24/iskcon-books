import { prisma } from "../../config";
import { AuditService } from "../audit/audit.service";

export class InventoryService {
  /**
   * Get current stock levels for all books.
   * Derived from SUM of StockMovement.quantity per book.
   */
  static async getCurrentStock() {
    const movements = await prisma.stockMovement.groupBy({
      by: ["bookId"],
      _sum: { quantity: true },
    });

    const books = await prisma.book.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    return books.map((book) => {
      const movement = movements.find((m) => m.bookId === book.id);
      return {
        bookId: book.id,
        bookTitle: book.title,
        bookSize: book.size,
        currentStock: movement?._sum.quantity ?? 0,
      };
    });
  }

  /**
   * Get stock level for a specific book.
   */
  static async getBookStock(bookId: string) {
    const result = await prisma.stockMovement.aggregate({
      where: { bookId },
      _sum: { quantity: true },
    });

    const movements = await prisma.stockMovement.findMany({
      where: { bookId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        performedBy: { select: { id: true, name: true } },
      },
    });

    return {
      bookId,
      currentStock: result._sum.quantity ?? 0,
      recentMovements: movements,
    };
  }

  /**
   * Manual stock adjustment (admin only).
   */
  static async adjust(
    bookId: string,
    quantity: number,
    notes: string,
    actorId: string
  ) {
    const movement = await prisma.stockMovement.create({
      data: {
        bookId,
        movementType: "ADJUSTMENT",
        quantity,
        referenceType: "manual_adjustment",
        performedById: actorId,
        notes,
      },
    });

    await AuditService.log({
      actorId,
      action: "INVENTORY_ADJUSTED",
      entityType: "StockMovement",
      entityId: movement.id,
      summary: `Inventory adjusted by ${quantity} for book ${bookId}: ${notes}`,
      meta: { bookId, quantity, notes },
    });

    return movement;
  }
}
