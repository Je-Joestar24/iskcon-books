import { Request, Response, NextFunction } from "express";
import { InventoryService } from "./inventory.service";

export class InventoryController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit), 10) || 10));
      const search = typeof req.query.search === "string" ? req.query.search : undefined;
      const result = await InventoryService.getCurrentStockPaginated(page, limit, search);
      res.json({
        success: true,
        data: result.items,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const summary = await InventoryService.getSummary();
      res.json({ success: true, data: summary });
    } catch (error) {
      next(error);
    }
  }

  static async getBookStock(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const bookId = Array.isArray(req.params.bookId) ? req.params.bookId[0] : req.params.bookId;
      if (!bookId || !/^[0-9a-fA-F]{24}$/.test(bookId)) {
        res.status(400).json({ success: false, error: "Invalid book ID" });
        return;
      }
      const stock = await InventoryService.getBookStock(bookId);
      res.json({ success: true, data: stock });
    } catch (error) {
      next(error);
    }
  }

  static async adjust(req: Request, res: Response, next: NextFunction) {
    try {
      const bookId = req.body?.bookId;
      if (!bookId || typeof bookId !== "string" || !/^[0-9a-fA-F]{24}$/.test(bookId)) {
        res.status(400).json({ success: false, error: "Invalid book ID" });
        return;
      }
      const movement = await InventoryService.adjust(
        bookId,
        req.body.quantity,
        req.body.notes || "Manual adjustment",
        req.user!.id
      );
      res.json({ success: true, data: movement });
    } catch (error) {
      next(error);
    }
  }
}
