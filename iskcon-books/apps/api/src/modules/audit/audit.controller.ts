import { Request, Response, NextFunction } from "express";
import { AuditService } from "./audit.service";
import { parseAuditListQuery } from "./audit.schema";

export class AuditController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = parseAuditListQuery(req.query);

      const startDate = query.startDate ? new Date(query.startDate) : undefined;
      const endDate = query.endDate ? new Date(query.endDate) : undefined;
      const validStart = startDate && !Number.isNaN(startDate.getTime()) ? startDate : undefined;
      const validEnd = endDate && !Number.isNaN(endDate.getTime()) ? endDate : undefined;

      const result = await AuditService.findMany({
        page: query.page,
        limit: query.limit,
        search: query.search,
        actorId: query.actorId,
        action: query.action,
        entityType: query.entityType,
        entityId: query.entityId,
        startDate: validStart,
        endDate: validEnd,
      });

      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }
}
