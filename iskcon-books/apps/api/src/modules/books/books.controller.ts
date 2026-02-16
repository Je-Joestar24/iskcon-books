import { Request, Response, NextFunction } from "express";
import { BooksService } from "./books.service";

export class BooksController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, size, search, activeOnly } = req.query;
      const result = await BooksService.findMany({
        page: page ? parseInt(page as string, 10) : undefined,
        limit: limit ? parseInt(limit as string, 10) : undefined,
        size: size as string,
        search: search as string,
        activeOnly: activeOnly !== "false",
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const book = await BooksService.findById(req.params.id);
      res.json({ success: true, data: book });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const book = await BooksService.create(req.body, req.user!.id);
      res.status(201).json({ success: true, data: book });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const book = await BooksService.update(
        req.params.id,
        req.body,
        req.user!.id
      );
      res.json({ success: true, data: book });
    } catch (error) {
      next(error);
    }
  }

  static async setPrice(req: Request, res: Response, next: NextFunction) {
    try {
      const priceRule = await BooksService.setPrice(
        req.params.id,
        req.body.price,
        req.user!.id
      );
      res.json({ success: true, data: priceRule });
    } catch (error) {
      next(error);
    }
  }
}
