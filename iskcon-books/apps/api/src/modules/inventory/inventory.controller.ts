import { Request, Response, NextFunction } from "express";
import { InventoryService } from "./inventory.service";

export class InventoryController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const inventory = await InventoryService.getCurrentStock();
      res.json({ success: true, data: inventory });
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
      const stock = await InventoryService.getBookStock(req.params.bookId);
      res.json({ success: true, data: stock });
    } catch (error) {
      next(error);
    }
  }

  static async adjust(req: Request, res: Response, next: NextFunction) {
    try {
      const movement = await InventoryService.adjust(
        req.body.bookId,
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
