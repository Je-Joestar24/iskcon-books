import { Request, Response, NextFunction } from "express";
import { AllocationsService } from "./allocations.service";

export class AllocationsController {
  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const allocation = await AllocationsService.create(
        req.body.volunteerId,
        req.body.bookId,
        req.body.quantity,
        req.user!.id
      );
      res.status(201).json({ success: true, data: allocation });
    } catch (error) {
      next(error);
    }
  }

  static async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const allocation = await AllocationsService.approve(
        req.params.id,
        req.user!.id
      );
      res.json({ success: true, data: allocation });
    } catch (error) {
      next(error);
    }
  }

  static async reject(req: Request, res: Response, next: NextFunction) {
    try {
      const allocation = await AllocationsService.reject(
        req.params.id,
        req.user!.id
      );
      res.json({ success: true, data: allocation });
    } catch (error) {
      next(error);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { volunteerId, status, page, limit } = req.query;
      const result = await AllocationsService.findMany({
        volunteerId: volunteerId as string,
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
