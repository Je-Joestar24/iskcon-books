import { Request, Response, NextFunction } from "express";
import { DistributionsService } from "./distributions.service";

export class DistributionsController {
  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await DistributionsService.create(
        req.body,
        req.user!.id
      );
      res.status(201).json({ success: true, data: batch });
    } catch (error) {
      next(error);
    }
  }

  static async submit(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await DistributionsService.submit(
        req.params.id,
        req.user!.id
      );
      res.json({ success: true, data: batch });
    } catch (error) {
      next(error);
    }
  }

  static async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await DistributionsService.approve(
        req.params.id,
        req.user!.id
      );
      res.json({ success: true, data: batch });
    } catch (error) {
      next(error);
    }
  }

  static async reject(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await DistributionsService.reject(
        req.params.id,
        req.user!.id,
        req.body.reason
      );
      res.json({ success: true, data: batch });
    } catch (error) {
      next(error);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, status, stockSource, paymentType } = req.query;
      const isVolunteer = req.user!.role === "VOLUNTEER";
      const pageNum = page ? parseInt(String(page), 10) : undefined;
      const limitNum = limit ? parseInt(String(limit), 10) : undefined;

      const result = await DistributionsService.findMany({
        page: pageNum !== undefined && !Number.isNaN(pageNum) ? pageNum : undefined,
        limit: limitNum !== undefined && !Number.isNaN(limitNum) ? limitNum : undefined,
        volunteerId: isVolunteer ? req.user!.id : undefined,
        status: (status as string) || undefined,
        stockSource: (stockSource as string) || undefined,
        paymentType: (paymentType as string) || undefined,
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await DistributionsService.findById(req.params.id);

      if (
        req.user!.role === "VOLUNTEER" &&
        batch.volunteerId !== req.user!.id
      ) {
        res.status(403).json({
          success: false,
          error: "You can only view your own distributions",
        });
        return;
      }

      res.json({ success: true, data: batch });
    } catch (error) {
      next(error);
    }
  }

  static async listMine(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, status, stockSource, paymentType } = req.query;
      const pageNum = page ? parseInt(String(page), 10) : undefined;
      const limitNum = limit ? parseInt(String(limit), 10) : undefined;

      const result = await DistributionsService.findMany({
        page:
          pageNum !== undefined && !Number.isNaN(pageNum) ? pageNum : undefined,
        limit:
          limitNum !== undefined && !Number.isNaN(limitNum)
            ? limitNum
            : undefined,
        volunteerId: req.user!.id,
        status: (status as string) || undefined,
        stockSource: (stockSource as string) || undefined,
        paymentType: (paymentType as string) || undefined,
      });

      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }

  static async mySummary(req: Request, res: Response, next: NextFunction) {
    try {
      const { from, to } = req.query;
      const fromDate =
        typeof from === "string" && from
          ? new Date(from)
          : undefined;
      const toDate =
        typeof to === "string" && to
          ? new Date(to)
          : undefined;

      const summary = await DistributionsService.getVolunteerSummary({
        volunteerId: req.user!.id,
        from: fromDate,
        to: toDate,
      });

      res.json({ success: true, data: summary });
    } catch (error) {
      next(error);
    }
  }
}
