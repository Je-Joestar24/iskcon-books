import { Router } from "express";
import { loginSchema, registerSchema, refreshTokenSchema } from "@iskcon/shared";
import { authenticate, validate } from "../../middleware";
import { AuthController } from "./auth.controller";

const router = Router();

router.post("/register", validate(registerSchema), AuthController.register);
router.post("/login", validate(loginSchema), AuthController.login);
router.post("/refresh", validate(refreshTokenSchema), AuthController.refresh);
router.get("/profile", authenticate, AuthController.profile);

export default router;
