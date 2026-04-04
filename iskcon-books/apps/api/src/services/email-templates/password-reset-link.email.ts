import { escapeHtml, escapeAttr } from "./html";
import { buildBrandedEmailHtml } from "./branded-layout";

export function buildPasswordResetLinkEmail(params: {
  appName: string;
  resetUrl: string;
}): { subject: string; text: string; html: string } {
  const { appName, resetUrl } = params;
  const subject = `${appName} — reset your password`;
  const safeUrl = escapeAttr(resetUrl);

  const text = [
    `${appName} — reset your password`,
    "",
    "Open this link to choose a new password (it expires soon):",
    resetUrl,
    "",
    "If you did not request this, you can ignore this email.",
  ].join("\n");

  const bodyHtml = `
    <p style="margin:0 0 8px 0;font-size:15px;color:#5f6368;">Password reset</p>
    <h1 style="margin:0 0 20px 0;font-size:24px;font-weight:700;color:#1a1a1a;line-height:1.3;">Reset your password</h1>
    <p style="margin:0 0 24px 0;color:#3c4043;">We received a request to reset the password for your <strong>${escapeHtml(appName)}</strong> account. Use the button below to choose a new password.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 28px 0;">
      <tr>
        <td align="center" style="border-radius:8px;background-color:#C62828;background-image:linear-gradient(180deg,#e53935 0%,#C62828 100%);">
          <a href="${safeUrl}" role="button" aria-label="Reset your password" style="display:inline-block;padding:14px 28px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">Reset password</a>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 8px 0;font-size:13px;color:#5f6368;">If the button doesn&apos;t work, copy and paste this link into your browser:</p>
    <p style="margin:0;font-size:12px;word-break:break-all;color:#1a73e8;font-family:'SF Mono','Consolas',monospace;">${escapeHtml(resetUrl)}</p>
  `.trim();

  const html = buildBrandedEmailHtml({
    appName,
    preheader: `Reset your ${appName} password using the link we sent.`,
    bodyHtml,
  });

  return { subject, text, html };
}
