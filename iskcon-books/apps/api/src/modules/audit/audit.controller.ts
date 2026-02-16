import { Request, Response, NextFunction } from "express";
import { AuditService } from "./audit.service";

export class AuditController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        page,
        limit,
        actorId,
        action,
        entityType,
        entityId,
        startDate,
        endDate,
      } = req.query;

      const result = await AuditService.findMany({
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
        actorId: actorId as string,
        action: action as string,
        entityType: entityType as string,
        entityId: entityId as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
      });

      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }
}
