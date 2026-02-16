import { Router } from "express";
import { createBookSchema, updateBookSchema } from "@iskcon/shared";
import { authenticate, authorize, validate } from "../../middleware";
import { BooksController } from "./books.controller";

const router = Router();

router.get("/", authenticate, BooksController.list);

router.get("/:id", authenticate, BooksController.getById);

router.post(
  "/",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  validate(createBookSchema),
  BooksController.create
);

router.patch(
  "/:id",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  validate(updateBookSchema),
  BooksController.update
);

router.post(
  "/:id/price",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  BooksController.setPrice
);

export default router;
