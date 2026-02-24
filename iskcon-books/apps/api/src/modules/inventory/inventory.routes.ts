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
  "/summary",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  InventoryController.getSummary
);

// Must use a pattern so "summary" and other non-ObjectIds are not matched (avoids ObjectId error)
router.get(
  "/:bookId([0-9a-fA-F]{24})",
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
