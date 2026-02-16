import { Router } from "express";
import { authenticate, authorize } from "../../middleware";
import { ReportsController } from "./reports.controller";

const router = Router();

router.get("/summary", authenticate, ReportsController.summary);

router.get(
  "/distribution-totals",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  ReportsController.distributionTotals
);

router.get(
  "/inventory",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  ReportsController.inventory
);

export default router;
