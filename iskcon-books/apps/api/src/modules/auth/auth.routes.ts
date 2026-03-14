import { Router } from "express";
import { loginSchema, registerSchema, refreshTokenSchema, updateProfileSchema, changePasswordSchema } from "@iskcon/shared";
import { authenticate, validate } from "../../middleware";
import { AuthController } from "./auth.controller";

const router = Router();

router.post("/register", validate(registerSchema), AuthController.register);
router.post("/login", validate(loginSchema), AuthController.login);
router.post("/refresh", validate(refreshTokenSchema), AuthController.refresh);
router.get("/profile", authenticate, AuthController.profile);
router.patch("/profile", authenticate, validate(updateProfileSchema), AuthController.updateProfile);
router.post("/change-password", authenticate, validate(changePasswordSchema), AuthController.changePassword);

export default router;
