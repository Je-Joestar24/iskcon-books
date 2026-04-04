import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer";

import { env } from "../config";
import { AppError } from "../utils/errors";
import { buildPasswordResetLinkEmail } from "./email-templates/password-reset-link.email";
import { getBrandedFaviconAttachments } from "./email-assets";

export type SendMailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  /** Inline images (e.g. CID favicon for branded HTML). */
  attachments?: Attachment[];
};

let transporter: Transporter | null = null;

/** Clears the cached SMTP transport (for tests or config reload). */
export function resetEmailTransporter(): void {
  transporter = null;
}

function getTransporter(): Transporter {
  if (!env.email.isConfigured) {
    throw new AppError(
      "Email is not configured. Set SMTP_USER and SMTP_PASSWORD.",
      503
    );
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.secure,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }
  return transporter;
}

export class EmailService {
  static isConfigured(): boolean {
    return env.email.isConfigured;
  }

  static assertConfigured(): void {
    if (!env.email.isConfigured) {
      throw new AppError(
        "Email is not configured. Set SMTP_USER and SMTP_PASSWORD.",
        503
      );
    }
  }

  static async verifyConnection(): Promise<void> {
    this.assertConfigured();
    await getTransporter().verify();
  }

  static async sendMail(input: SendMailInput): Promise<void> {
    this.assertConfigured();
    if (!env.email.from) {
      throw new AppError(
        "EMAIL_FROM is missing and could not be derived from SMTP_USER.",
        503
      );
    }
    await getTransporter().sendMail({
      from: env.email.from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      replyTo: input.replyTo,
      attachments: input.attachments,
    });
  }

  static passwordResetContent(resetUrl: string): {
    subject: string;
    text: string;
    html: string;
  } {
    return buildPasswordResetLinkEmail({
      appName: env.APP_NAME,
      resetUrl,
    });
  }

  static async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    const { subject, text, html } = this.passwordResetContent(resetUrl);
    await this.sendMail({
      to,
      subject,
      text,
      html,
      attachments: getBrandedFaviconAttachments(),
    });
  }
}
