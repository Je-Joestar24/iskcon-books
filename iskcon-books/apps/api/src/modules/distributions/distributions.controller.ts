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
      const { page, limit, status, stockSource } = req.query;
      const isVolunteer = req.user!.role === "VOLUNTEER";

      const result = await DistributionsService.findMany({
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
        volunteerId: isVolunteer ? req.user!.id : undefined,
        status: status as string,
        stockSource: stockSource as string,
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
}
