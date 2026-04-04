import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import bcrypt from "bcryptjs";

import { getDb, setDbForTesting, disconnectDatabase } from "../src/config";
import { ResetPasswordService } from "../src/modules/resetpassword/resetpassword.service";
import { ResetPasswordErrorCode } from "../src/modules/resetpassword/resetpassword.constants";
import { EmailService } from "../src/services/email.service";
import { AppError } from "../src/utils/errors";

describe("ResetPasswordService", () => {
  let client: MongoClient;
  let mongod: MongoMemoryServer;
  let sendMailSpy: ReturnType<typeof vi.spyOn>;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    client = new MongoClient(mongod.getUri());
    await client.connect();
    const db = client.db();
    setDbForTesting(db, client);
    sendMailSpy = vi.spyOn(EmailService, "sendMail").mockResolvedValue(undefined as never);
    vi.spyOn(EmailService, "isConfigured").mockReturnValue(true);
  }, 30000);

  afterAll(async () => {
    sendMailSpy.mockRestore();
    await disconnectDatabase();
    setDbForTesting(null);
    await mongod.stop();
  });

  beforeEach(async () => {
    const db = getDb();
    await db.collection("users").deleteMany({});
    await db.collection("passwordResetChallenges").deleteMany({});
    sendMailSpy.mockClear();
    vi.mocked(EmailService.isConfigured).mockReturnValue(true);
  });

  async function seedUser(email = "member@example.com") {
    const db = getDb();
    await db.collection("users").insertOne({
      identifier: "member1",
      email,
      passwordHash: await bcrypt.hash("oldpass123", 12),
      name: "Member",
      role: "VOLUNTEER",
      status: "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  function catchAppError(p: Promise<unknown>): Promise<AppError | null> {
    return p.then(
      () => null,
      (e: unknown) => e as AppError
    );
  }

  it("requestCode: unknown email is a no-op and does not send mail", async () => {
    await ResetPasswordService.requestCode({ email: "ghost@example.com" });
    expect(sendMailSpy).not.toHaveBeenCalled();
    const count = await getDb().collection("passwordResetChallenges").countDocuments();
    expect(count).toBe(0);
  });

  it("requestCode: creates challenge and sends email for existing user", async () => {
    await seedUser();
    await ResetPasswordService.requestCode({ email: "member@example.com" });
    expect(sendMailSpy).toHaveBeenCalledTimes(1);
    const arg = sendMailSpy.mock.calls[0][0] as { to: string; text: string };
    expect(arg.to).toBe("member@example.com");
    expect(arg.text).toMatch(/\d{6}/);
    const pending = await getDb()
      .collection("passwordResetChallenges")
      .findOne({ email: "member@example.com", consumedAt: null });
    expect(pending).toBeTruthy();
    expect(pending!.verifiedAt).toBeNull();
  });

  it("verifyCode: NO_ACTIVE_CHALLENGE when none exists", async () => {
    const err = await catchAppError(
      ResetPasswordService.verifyCode({ email: "x@y.com", code: "123456" })
    );
    expect(err?.code).toBe(ResetPasswordErrorCode.NO_ACTIVE_CHALLENGE);
    expect(err?.statusCode).toBe(404);
  });

  it("verifyCode: CODE_INVALID increments attempts", async () => {
    await seedUser();
    await ResetPasswordService.requestCode({ email: "member@example.com" });
    const plain = (sendMailSpy.mock.calls[0][0] as { text: string }).text.match(
      /\d{6}/
    )![0];

    const err = await catchAppError(
      ResetPasswordService.verifyCode({ email: "member@example.com", code: "000000" })
    );
    expect(err?.code).toBe(ResetPasswordErrorCode.CODE_INVALID);

    const doc = await getDb().collection("passwordResetChallenges").findOne({
      email: "member@example.com",
    });
    expect(doc!.failedAttempts).toBe(1);

    await ResetPasswordService.verifyCode({ email: "member@example.com", code: plain });
    const verified = await getDb().collection("passwordResetChallenges").findOne({
      email: "member@example.com",
    });
    expect(verified!.verifiedAt).toBeInstanceOf(Date);
  });

  it("verifyCode: idempotent when already verified (same window)", async () => {
    await seedUser();
    await ResetPasswordService.requestCode({ email: "member@example.com" });
    const plain = (sendMailSpy.mock.calls[0][0] as { text: string }).text.match(
      /\d{6}/
    )![0];
    await ResetPasswordService.verifyCode({ email: "member@example.com", code: plain });
    const again = await ResetPasswordService.verifyCode({
      email: "member@example.com",
      code: plain,
    });
    expect(again.alreadyVerified).toBe(true);
  });

  it("completeReset: CODE_NOT_VERIFIED if verify skipped", async () => {
    await seedUser();
    await ResetPasswordService.requestCode({ email: "member@example.com" });
    const plain = (sendMailSpy.mock.calls[0][0] as { text: string }).text.match(
      /\d{6}/
    )![0];
    const err = await catchAppError(
      ResetPasswordService.completeReset({
        email: "member@example.com",
        code: plain,
        newPassword: "newpass99",
      })
    );
    expect(err?.code).toBe(ResetPasswordErrorCode.CODE_NOT_VERIFIED);
  });

  it("completeReset: updates password and marks challenge consumed", async () => {
    await seedUser();
    await ResetPasswordService.requestCode({ email: "member@example.com" });
    const plain = (sendMailSpy.mock.calls[0][0] as { text: string }).text.match(
      /\d{6}/
    )![0];
    await ResetPasswordService.verifyCode({ email: "member@example.com", code: plain });
    await ResetPasswordService.completeReset({
      email: "member@example.com",
      code: plain,
      newPassword: "newpass99",
    });

    const user = await getDb().collection("users").findOne({ email: "member@example.com" });
    const ok = await bcrypt.compare("newpass99", user!.passwordHash);
    expect(ok).toBe(true);

    const ch = await getDb().collection("passwordResetChallenges").findOne({
      email: "member@example.com",
    });
    expect(ch!.consumedAt).toBeInstanceOf(Date);
  });

  it("completeReset: CHALLENGE_ALREADY_USED on second complete", async () => {
    await seedUser();
    await ResetPasswordService.requestCode({ email: "member@example.com" });
    const plain = (sendMailSpy.mock.calls[0][0] as { text: string }).text.match(
      /\d{6}/
    )![0];
    await ResetPasswordService.verifyCode({ email: "member@example.com", code: plain });
    await ResetPasswordService.completeReset({
      email: "member@example.com",
      code: plain,
      newPassword: "newpass99",
    });
    const err = await catchAppError(
      ResetPasswordService.completeReset({
        email: "member@example.com",
        code: plain,
        newPassword: "otherpass99",
      })
    );
    expect(err?.code).toBe(ResetPasswordErrorCode.CHALLENGE_ALREADY_USED);
  });

  it("verifyCode: TOO_MANY_ATTEMPTS after max wrong tries", async () => {
    await seedUser();
    await ResetPasswordService.requestCode({ email: "member@example.com" });
    for (let i = 0; i < 5; i++) {
      await catchAppError(
        ResetPasswordService.verifyCode({ email: "member@example.com", code: "111111" })
      );
    }
    const err = await catchAppError(
      ResetPasswordService.verifyCode({ email: "member@example.com", code: "222222" })
    );
    expect(err?.code).toBe(ResetPasswordErrorCode.TOO_MANY_ATTEMPTS);
    expect(err?.statusCode).toBe(429);
  });

  it("verifyCode: CODE_EXPIRED when TTL passed", async () => {
    await seedUser();
    await ResetPasswordService.requestCode({ email: "member@example.com" });
    await getDb().collection("passwordResetChallenges").updateOne(
      { email: "member@example.com" },
      { $set: { expiresAt: new Date(Date.now() - 1000) } }
    );
    const err = await catchAppError(
      ResetPasswordService.verifyCode({
        email: "member@example.com",
        code: "123456",
      })
    );
    expect(err?.code).toBe(ResetPasswordErrorCode.CODE_EXPIRED);
  });

  it("requestCode: throws EMAIL_NOT_CONFIGURED when mail is not set up", async () => {
    vi.mocked(EmailService.isConfigured).mockReturnValue(false);
    await seedUser();
    const err = await catchAppError(
      ResetPasswordService.requestCode({ email: "member@example.com" })
    );
    expect(err?.code).toBe(ResetPasswordErrorCode.EMAIL_NOT_CONFIGURED);
  });
});
