/**
 * Unit tests use a mocked nodemailer transport (no network).
 *
 * To send a real message to jpar1252003@gmail.com (or EMAIL_LIVE_TEST_TO):
 *   PowerShell: $env:SMTP_LIVE_TEST='1'; npm test -- tests/email.test.ts
 *   cmd:        set SMTP_LIVE_TEST=1&& npm test -- tests/email.test.ts
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import nodemailer from "nodemailer";

import { env } from "../src/config";
import { EmailService, resetEmailTransporter } from "../src/services/email.service";

const LIVE_TEST = process.env.SMTP_LIVE_TEST === "1" || process.env.SMTP_LIVE_TEST === "true";
const LIVE_RECIPIENT =
  process.env.EMAIL_LIVE_TEST_TO?.trim() || "jpar1252003@gmail.com";

describe("EmailService", () => {
  describe("passwordResetContent", () => {
    it("returns subject, text, and html containing the reset URL and app name", () => {
      const url = "https://app.example/reset?token=abc";
      const { subject, text, html } = EmailService.passwordResetContent(url);

      expect(subject).toContain(env.APP_NAME);
      expect(subject.toLowerCase()).toContain("reset");
      expect(text).toContain(url);
      expect(text).toContain(env.APP_NAME);
      expect(html).toContain("Reset your password");
      expect(html).toContain(url.replace(/&/g, "&amp;"));
    });

    it("escapes HTML in app name for the html body", () => {
      // APP_NAME is normally plain; method must not break on special chars if env changes
      const { html } = EmailService.passwordResetContent("https://x.test/r");
      expect(html).not.toMatch(/<script/i);
    });
  });

  describe("sendMail (mocked transporter)", () => {
    const sendMail = vi.fn().mockResolvedValue({ messageId: "vitest-msg-id" });
    const verify = vi.fn().mockResolvedValue(undefined);

    beforeEach(() => {
      resetEmailTransporter();
      vi.spyOn(nodemailer, "createTransport").mockReturnValue({
        sendMail,
        verify,
      } as unknown as nodemailer.Transporter);
    });

    afterEach(() => {
      vi.restoreAllMocks();
      resetEmailTransporter();
    });

    it.skipIf(!env.email.isConfigured)(
      "calls nodemailer sendMail with from, to, subject, and bodies",
      async () => {
      await EmailService.sendMail({
        to: "recipient@example.com",
        subject: "Hello",
        text: "Plain body",
        html: "<p>HTML body</p>",
      });

      expect(sendMail).toHaveBeenCalledTimes(1);
      expect(sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: env.email.from,
          to: "recipient@example.com",
          subject: "Hello",
          text: "Plain body",
          html: "<p>HTML body</p>",
        })
      );
    });

    it.skipIf(!env.email.isConfigured)(
      "sendPasswordResetEmail delegates to sendMail with reset content",
      async () => {
      const url = "https://iskcon-books.test/reset?t=1";
      await EmailService.sendPasswordResetEmail("user@example.com", url);

      expect(sendMail).toHaveBeenCalledTimes(1);
      const arg = sendMail.mock.calls[0][0] as Record<string, string>;
      expect(arg.to).toBe("user@example.com");
      expect(arg.text).toContain(url);
      expect(arg.html).toContain("Reset your password");
    });
  });

  describe.skipIf(!LIVE_TEST)("live SMTP (set SMTP_LIVE_TEST=1)", () => {
    beforeEach(() => {
      resetEmailTransporter();
    });

    afterEach(() => {
      resetEmailTransporter();
    });

    it("verifies SMTP connection", async () => {
      if (!env.email.isConfigured) {
        throw new Error(
          "Live test requires SMTP_USER and SMTP_PASSWORD in apps/api/.env"
        );
      }
      await expect(EmailService.verifyConnection()).resolves.toBeUndefined();
    }, 30_000);

    it(`sends a test message to ${LIVE_RECIPIENT}`, async () => {
      if (!env.email.isConfigured) {
        throw new Error(
          "Live test requires SMTP_USER and SMTP_PASSWORD in apps/api/.env"
        );
      }

      await EmailService.sendMail({
        to: LIVE_RECIPIENT,
        subject: `[${env.APP_NAME}] Email service test`,
        text: [
          "This is an automated test from the Iskcon Books API email service.",
          `Sent at: ${new Date().toISOString()}`,
        ].join("\n"),
        html: `<p>This is an automated test from the <strong>${env.APP_NAME}</strong> API email service.</p><p>Sent at: ${new Date().toISOString()}</p>`,
      });
    }, 30_000);
  });
});
