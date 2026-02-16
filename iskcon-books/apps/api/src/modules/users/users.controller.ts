import { Request, Response, NextFunction } from "express";
import { UsersService } from "./users.service";

export class UsersController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, role, status, search } = req.query;
      const result = await UsersService.findMany({
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
        role: role as string,
        status: status as string,
        search: search as string,
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await UsersService.findById(req.params.id);
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  }

  static async updateRole(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await UsersService.updateRole(
        req.params.id,
        req.body.role,
        req.user!.id,
        req.user!.role
      );
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }

  static async updateStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const updated = await UsersService.updateStatus(
        req.params.id,
        req.body.status,
        req.user!.id
      );
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }
}
