import { Request, Response, NextFunction } from "express";

import { ResetPasswordService } from "./resetpassword.service";

export class ResetPasswordController {
  static async requestCode(req: Request, res: Response, next: NextFunction) {
    try {
      await ResetPasswordService.requestCode(req.body);
      res.json({
        success: true,
        message: ResetPasswordService.getRequestCodePublicMessage(),
      });
    } catch (error) {
      next(error);
    }
  }

  static async verifyCode(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await ResetPasswordService.verifyCode(req.body);
      res.json({
        success: true,
        data,
        message: data.alreadyVerified
          ? "Code was already verified. You can set a new password."
          : "Code verified. You can now set a new password.",
      });
    } catch (error) {
      next(error);
    }
  }

  static async complete(req: Request, res: Response, next: NextFunction) {
    try {
      await ResetPasswordService.completeReset(req.body);
      res.json({
        success: true,
        message: "Password has been reset. You can sign in with your new password.",
      });
    } catch (error) {
      next(error);
    }
  }
}
