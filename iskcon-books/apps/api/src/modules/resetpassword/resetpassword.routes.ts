import { Router } from "express";
import {
  passwordResetRequestSchema,
  passwordResetVerifyCodeSchema,
  passwordResetCompleteSchema,
} from "@iskcon/shared";
import { validate } from "../../middleware";
import { ResetPasswordController } from "./resetpassword.controller";

const router = Router();

router.post(
  "/request-code",
  validate(passwordResetRequestSchema),
  ResetPasswordController.requestCode
);
router.post(
  "/verify-code",
  validate(passwordResetVerifyCodeSchema),
  ResetPasswordController.verifyCode
);
router.post(
  "/complete",
  validate(passwordResetCompleteSchema),
  ResetPasswordController.complete
);

export default router;
