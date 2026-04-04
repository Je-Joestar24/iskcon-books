import { escapeHtml } from "./html";
import { buildBrandedEmailHtml } from "./branded-layout";

export function buildPasswordResetCodeEmail(params: {
  appName: string;
  code: string;
  expiryMinutes: number;
}): { subject: string; text: string; html: string } {
  const { appName, code, expiryMinutes } = params;
  const safeName = escapeHtml(appName);
  const safeCode = escapeHtml(code);
  const subject = `${appName} — your password reset code`;

  const text = [
    `${appName} — password reset`,
    "",
    `Your verification code is: ${code}`,
    "",
    `This code expires in ${expiryMinutes} minutes.`,
    "",
    "If you did not request a password reset, ignore this email.",
  ].join("\n");

  const bodyHtml = `
    <p style="margin:0 0 8px 0;font-size:15px;color:#5f6368;">Password reset verification</p>
    <h1 style="margin:0 0 20px 0;font-size:24px;font-weight:700;color:#1a1a1a;line-height:1.3;">Use this code to continue</h1>
    <p style="margin:0 0 20px 0;color:#3c4043;">Enter the code below in the app to verify your identity. For your security, do not share this code with anyone.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 24px 0;">
      <tr>
        <td align="center" style="padding:24px 16px;background-color:#f8f9fa;border:2px dashed #dadce0;border-radius:12px;">
          <p style="margin:0 0 8px 0;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#5f6368;font-weight:600;">Your code</p>
          <p role="text" aria-label="Verification code" style="margin:0;font-family:'SF Mono','Consolas','Menlo',monospace;font-size:32px;font-weight:700;letter-spacing:0.35em;color:#C62828;line-height:1.2;">${safeCode}</p>
        </td>
      </tr>
    </table>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color:#fff8e6;border-left:4px solid #f9a825;border-radius:0 8px 8px 0;margin:0 0 20px 0;">
      <tr>
        <td style="padding:14px 18px;font-size:14px;color:#5d4037;">
          <strong>Expires in ${expiryMinutes} minutes.</strong> After that, request a new code from the sign-in page.
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:14px;color:#5f6368;">Didn&apos;t request this? Your account is still secure — simply delete this message.</p>
  `.trim();

  const html = buildBrandedEmailHtml({
    appName,
    preheader: `Your ${appName} verification code is ${code}. Expires in ${expiryMinutes} minutes.`,
    bodyHtml,
    footerNote: `Security tip: ${safeName} will never ask for this code by phone or chat.`,
  });

  return { subject, text, html };
}
