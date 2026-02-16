import { Router } from "express";
import { authenticate, authorize } from "../../middleware";
import { InventoryController } from "./inventory.controller";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  InventoryController.list
);

router.get(
  "/:bookId",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  InventoryController.getBookStock
);

router.post(
  "/adjust",
  authenticate,
  authorize("ADMIN", "SUPER_ADMIN"),
  InventoryController.adjust
);

export default router;
