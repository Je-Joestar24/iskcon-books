import { Request, Response, NextFunction } from "express";
import { LedgerService } from "./ledger.service";

export class LedgerController {
  static async getBalance(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.params.userId;

      if (req.user!.role === "VOLUNTEER" && req.user!.id !== userId) {
        res.status(403).json({
          success: false,
          error: "You can only view your own balance",
        });
        return;
      }

      const balance = await LedgerService.getBalance(userId);
      res.json({ success: true, data: balance });
    } catch (error) {
      next(error);
    }
  }

  static async getAllBalances(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const balances = await LedgerService.getAllBalances();
      res.json({ success: true, data: balances });
    } catch (error) {
      next(error);
    }
  }

  static async getEntries(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, page, limit } = req.query;

      const targetUserId = userId as string;
      if (
        req.user!.role === "VOLUNTEER" &&
        targetUserId &&
        targetUserId !== req.user!.id
      ) {
        res.status(403).json({
          success: false,
          error: "You can only view your own ledger entries",
        });
        return;
      }

      const result = await LedgerService.getEntries({
        userId: req.user!.role === "VOLUNTEER" ? req.user!.id : targetUserId,
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }

  static async recordPayment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const entry = await LedgerService.recordPayment(
        req.body.userId,
        req.body.amount,
        req.body.description || "Payment received",
        req.user!.id
      );
      res.json({ success: true, data: entry });
    } catch (error) {
      next(error);
    }
  }
}
