import { Router } from "express";
import { authenticate, authorize } from "../../middleware";
import { AllocationsController } from "./allocations.controller";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  AllocationsController.list
);

router.post(
  "/",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  AllocationsController.create
);

router.post(
  "/:id/approve",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  AllocationsController.approve
);

router.post(
  "/:id/reject",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  AllocationsController.reject
);

export default router;
