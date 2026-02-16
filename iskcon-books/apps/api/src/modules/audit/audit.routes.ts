import { Router } from "express";
import { authenticate, authorize } from "../../middleware";
import { AuditController } from "./audit.controller";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize("SUPER_ADMIN", "ADMIN"),
  AuditController.list
);

export default router;
