import { Router } from "express";
import { authenticate, authorize } from "../../middleware";
import { UsersController } from "./users.controller";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize("SUPER_ADMIN", "ADMIN"),
  UsersController.list
);

router.get(
  "/:id",
  authenticate,
  authorize("SUPER_ADMIN", "ADMIN"),
  UsersController.getById
);

router.patch(
  "/:id/role",
  authenticate,
  authorize("SUPER_ADMIN"),
  UsersController.updateRole
);

router.patch(
  "/:id/status",
  authenticate,
  authorize("SUPER_ADMIN", "ADMIN"),
  UsersController.updateStatus
);

export default router;
