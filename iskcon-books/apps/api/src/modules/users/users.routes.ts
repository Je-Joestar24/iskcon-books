import { Router } from "express";
import { authenticate, authorize, validate } from "../../middleware";
import { UsersController } from "./users.controller";
import { createUserSchema, updateUserSchema } from "./users.schema";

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

router.post(
  "/",
  authenticate,
  authorize("SUPER_ADMIN"),
  validate(createUserSchema),
  UsersController.create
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

router.patch(
  "/:id",
  authenticate,
  authorize("SUPER_ADMIN"),
  validate(updateUserSchema),
  UsersController.update
);

export default router;
