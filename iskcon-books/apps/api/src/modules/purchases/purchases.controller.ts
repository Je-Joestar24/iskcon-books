import { Request, Response, NextFunction } from "express";
import { PurchasesService } from "./purchases.service";

export class PurchasesController {
  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const po = await PurchasesService.create(req.body, req.user!.id);
      res.status(201).json({ success: true, data: po });
    } catch (error) {
      next(error);
    }
  }

  static async receive(req: Request, res: Response, next: NextFunction) {
    try {
      const po = await PurchasesService.receive(
        req.params.id,
        req.user!.id
      );
      res.json({ success: true, data: po });
    } catch (error) {
      next(error);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, page, limit } = req.query;
      const result = await PurchasesService.findMany({
        status: status as string,
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }
}
