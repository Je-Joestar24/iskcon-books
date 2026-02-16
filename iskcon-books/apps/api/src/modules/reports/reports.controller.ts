import { Request, Response, NextFunction } from "express";
import { ReportsService } from "./reports.service";

export class ReportsController {
  static async distributionTotals(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { startDate, endDate, volunteerId } = req.query;

      if (!startDate || !endDate) {
        res.status(400).json({
          success: false,
          error: "startDate and endDate are required",
        });
        return;
      }

      const report = await ReportsService.getDistributionTotals({
        startDate: new Date(startDate as string),
        endDate: new Date(endDate as string),
        volunteerId: volunteerId as string,
      });

      res.json({ success: true, data: report });
    } catch (error) {
      next(error);
    }
  }

  static async summary(req: Request, res: Response, next: NextFunction) {
    try {
      const isVolunteer = req.user!.role === "VOLUNTEER";
      const report = await ReportsService.getSummaryReport(
        isVolunteer ? req.user!.id : undefined
      );
      res.json({ success: true, data: report });
    } catch (error) {
      next(error);
    }
  }

  static async inventory(req: Request, res: Response, next: NextFunction) {
    try {
      const report = await ReportsService.getInventoryReport();
      res.json({ success: true, data: report });
    } catch (error) {
      next(error);
    }
  }
}
