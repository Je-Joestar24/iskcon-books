import { Router } from "express";
import { createDistributionSchema } from "@iskcon/shared";
import { authenticate, authorize, validate } from "../../middleware";
import { DistributionsController } from "./distributions.controller";

const router = Router();

// All distributions (volunteers automatically scoped to their own)
router.get("/", authenticate, DistributionsController.list);

// Current user's distributions
router.get("/my", authenticate, DistributionsController.listMine);
router.get("/my/summary", authenticate, DistributionsController.mySummary);

router.get("/:id", authenticate, DistributionsController.getById);

router.post(
  "/",
  authenticate,
  validate(createDistributionSchema),
  DistributionsController.create
);

router.post(
  "/:id/submit",
  authenticate,
  DistributionsController.submit
);

router.post(
  "/:id/approve",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  DistributionsController.approve
);

router.post(
  "/:id/reject",
  authenticate,
  authorize("COORDINATOR", "ADMIN", "SUPER_ADMIN"),
  DistributionsController.reject
);

export default router;
