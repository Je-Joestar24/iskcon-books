import crypto from "crypto";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";

import { env, getDb } from "../../config";
import { AppError } from "../../utils/errors";
import { EmailService } from "../../services/email.service";
import { buildPasswordResetCodeEmail } from "../../services/email-templates/password-reset-code.email";
import { getBrandedFaviconAttachments } from "../../services/email-assets";
import { AuditService } from "../audit/audit.service";
import type {
  PasswordResetRequestInput,
  PasswordResetVerifyCodeInput,
  PasswordResetCompleteInput,
} from "@iskcon/shared";
import {
  ResetPasswordErrorCode,
  PASSWORD_RESET_CODE_TTL_MS,
  PASSWORD_RESET_MAX_VERIFY_ATTEMPTS,
  PASSWORD_RESET_CODE_BCRYPT_ROUNDS,
  PASSWORD_RESET_USER_BCRYPT_ROUNDS,
} from "./resetpassword.constants";

const COLLECTION = "passwordResetChallenges";

type ChallengeDoc = {
  _id: ObjectId;
  email: string;
  codeHash: string;
  expiresAt: Date;
  verifiedAt: Date | null;
  consumedAt: Date | null;
  failedAttempts: number;
  createdAt: Date;
};

function now(): Date {
  return new Date();
}

function generateSixDigitCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

function isExpired(doc: ChallengeDoc): boolean {
  return doc.expiresAt.getTime() <= Date.now();
}

export class ResetPasswordService {
  static async requestCode(input: PasswordResetRequestInput): Promise<void> {
    const email = input.email.toLowerCase().trim();
    const db = getDb();
    const usersCol = db.collection("users");
    const challengesCol = db.collection(COLLECTION);

    const user = await usersCol.findOne({ email });
    if (!user) {
      return;
    }

    if (!EmailService.isConfigured()) {
      throw new AppError(
        "Password reset email is not available. Contact support.",
        503,
        true,
        ResetPasswordErrorCode.EMAIL_NOT_CONFIGURED
      );
    }

    await challengesCol.deleteMany({ email, consumedAt: null });

    const plainCode = generateSixDigitCode();
    const codeHash = await bcrypt.hash(plainCode, PASSWORD_RESET_CODE_BCRYPT_ROUNDS);
    const createdAt = now();
    const expiresAt = new Date(createdAt.getTime() + PASSWORD_RESET_CODE_TTL_MS);

    await challengesCol.insertOne({
      email,
      codeHash,
      expiresAt,
      verifiedAt: null,
      consumedAt: null,
      failedAttempts: 0,
      createdAt,
    });

    const { subject, text, html } = buildPasswordResetCodeEmail({
      appName: env.APP_NAME,
      code: plainCode,
      expiryMinutes: PASSWORD_RESET_CODE_TTL_MS / 60000,
    });

    await EmailService.sendMail({
      to: email,
      subject,
      text,
      html,
      attachments: getBrandedFaviconAttachments(),
    });

  }

  /**
   * Same user-facing message whether or not the user exists (callers should always return this).
   */
  static getRequestCodePublicMessage(): string {
    return "If an account exists for this email, a verification code has been sent.";
  }

  static async verifyCode(
    input: PasswordResetVerifyCodeInput
  ): Promise<{ verified: true; alreadyVerified?: boolean }> {
    const email = input.email.toLowerCase().trim();
    const challenge = await this.getPendingChallengeOrThrow(email);

    if (isExpired(challenge)) {
      throw new AppError(
        "This reset code has expired. Request a new code.",
        400,
        true,
        ResetPasswordErrorCode.CODE_EXPIRED
      );
    }

    if (challenge.verifiedAt) {
      return { verified: true, alreadyVerified: true };
    }

    if (challenge.failedAttempts >= PASSWORD_RESET_MAX_VERIFY_ATTEMPTS) {
      throw new AppError(
        "Too many incorrect attempts. Request a new reset code.",
        429,
        true,
        ResetPasswordErrorCode.TOO_MANY_ATTEMPTS
      );
    }

    const match = await bcrypt.compare(input.code, challenge.codeHash);
    if (!match) {
      await getDb()
        .collection<ChallengeDoc>(COLLECTION)
        .updateOne(
          { _id: challenge._id },
          { $inc: { failedAttempts: 1 } }
        );

      const updated = await getDb()
        .collection<ChallengeDoc>(COLLECTION)
        .findOne({ _id: challenge._id });

      if (updated && updated.failedAttempts >= PASSWORD_RESET_MAX_VERIFY_ATTEMPTS) {
        throw new AppError(
          "Too many incorrect attempts. Request a new reset code.",
          429,
          true,
          ResetPasswordErrorCode.TOO_MANY_ATTEMPTS
        );
      }

      throw new AppError(
        "Invalid verification code.",
        400,
        true,
        ResetPasswordErrorCode.CODE_INVALID
      );
    }

    await getDb()
      .collection<ChallengeDoc>(COLLECTION)
      .updateOne(
        { _id: challenge._id },
        { $set: { verifiedAt: now() } }
      );

    return { verified: true };
  }

  static async completeReset(input: PasswordResetCompleteInput): Promise<void> {
    const email = input.email.toLowerCase().trim();
    const challenge = await this.getLatestChallengeOrThrow(email);

    if (challenge.consumedAt) {
      throw new AppError(
        "This reset code has already been used. Request a new code if you still need to reset your password.",
        400,
        true,
        ResetPasswordErrorCode.CHALLENGE_ALREADY_USED
      );
    }

    if (isExpired(challenge)) {
      throw new AppError(
        "This reset code has expired. Request a new code.",
        400,
        true,
        ResetPasswordErrorCode.CODE_EXPIRED
      );
    }

    if (!challenge.verifiedAt) {
      throw new AppError(
        "Verify your code before setting a new password.",
        400,
        true,
        ResetPasswordErrorCode.CODE_NOT_VERIFIED
      );
    }

    const match = await bcrypt.compare(input.code, challenge.codeHash);
    if (!match) {
      throw new AppError(
        "Invalid verification code.",
        400,
        true,
        ResetPasswordErrorCode.CODE_INVALID
      );
    }

    const db = getDb();
    const usersCol = db.collection("users");
    const user = await usersCol.findOne({ email });
    if (!user) {
      throw new AppError(
        "No account found for this email.",
        404,
        true,
        ResetPasswordErrorCode.NO_ACTIVE_CHALLENGE
      );
    }

    const passwordHash = await bcrypt.hash(input.newPassword, PASSWORD_RESET_USER_BCRYPT_ROUNDS);
    await usersCol.updateOne(
      { _id: user._id },
      { $set: { passwordHash, updatedAt: now() } }
    );

    await db.collection<ChallengeDoc>(COLLECTION).updateOne(
      { _id: challenge._id },
      { $set: { consumedAt: now() } }
    );

    await AuditService.log({
      actorId: user._id.toString(),
      action: "PASSWORD_RESET_COMPLETED",
      entityType: "User",
      entityId: user._id.toString(),
      summary: "Password reset completed via email code",
    });
  }

  private static async getPendingChallengeOrThrow(email: string): Promise<ChallengeDoc> {
    const doc = await getDb()
      .collection<ChallengeDoc>(COLLECTION)
      .findOne(
        { email, consumedAt: null },
        { sort: { createdAt: -1 } }
      );

    if (!doc) {
      throw new AppError(
        "No active password reset request for this email. Start by requesting a code.",
        404,
        true,
        ResetPasswordErrorCode.NO_ACTIVE_CHALLENGE
      );
    }

    return doc;
  }

  /** Latest challenge for this email (including consumed), for complete step state checks. */
  private static async getLatestChallengeOrThrow(email: string): Promise<ChallengeDoc> {
    const doc = await getDb()
      .collection<ChallengeDoc>(COLLECTION)
      .findOne({ email }, { sort: { createdAt: -1 } });

    if (!doc) {
      throw new AppError(
        "No active password reset request for this email. Start by requesting a code.",
        404,
        true,
        ResetPasswordErrorCode.NO_ACTIVE_CHALLENGE
      );
    }

    return doc;
  }
}
