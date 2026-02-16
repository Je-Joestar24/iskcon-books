import { Router } from "express";
import { authenticate, authorize } from "../../middleware";
import { PurchasesController } from "./purchases.controller";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  PurchasesController.list
);

router.post(
  "/",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  PurchasesController.create
);

router.post(
  "/:id/receive",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  PurchasesController.receive
);

export default router;
