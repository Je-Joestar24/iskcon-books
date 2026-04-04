import { escapeHtml } from "./html";
import { BRAND_FAVICON_CID } from "../email-assets";

const BRAND_RED = "#C62828";
const BRAND_RED_DARK = "#8E0000";
const BG_MUTED = "#f0f2f5";
const CARD_BG = "#ffffff";
const TEXT_MUTED = "#5f6368";

export type BrandedEmailOptions = {
  appName: string;
  /** Shown in inbox preview (hidden in body). */
  preheader: string;
  /** Inner HTML for the main card (already safe / escaped where needed). */
  bodyHtml: string;
  /** Optional footer line (plain text, will be escaped). */
  footerNote?: string;
};

/**
 * Table-based HTML email with embedded CSS + inline fallbacks (Gmail, Apple Mail, Outlook partial).
 */
export function buildBrandedEmailHtml(opts: BrandedEmailOptions): string {
  const name = escapeHtml(opts.appName);
  const preheader = escapeHtml(opts.preheader);
  const footer = opts.footerNote ? escapeHtml(opts.footerNote) : "";

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light" />
  <title>${name}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    html, body { margin: 0 !important; padding: 0 !important; height: 100% !important; width: 100% !important; }
    * { -ms-text-size-adjust: 100%; -webkit-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse !important; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    a { color: ${BRAND_RED}; font-weight: 600; }
    .preheader { display: none !important; visibility: hidden; opacity: 0; color: transparent; height: 0; width: 0; max-height: 0; max-width: 0; overflow: hidden; mso-hide: all; font-size: 1px; line-height: 1px; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; }
      .stack-pad { padding-left: 20px !important; padding-right: 20px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${BG_MUTED};font-family:Georgia,'Times New Roman',serif;">
  <span class="preheader">${preheader}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${BG_MUTED};">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <table role="presentation" class="email-container" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:${CARD_BG};border-radius:12px;overflow:hidden;box-shadow:0 8px 28px rgba(25,28,43,0.12);">
          <!-- Top accent bar -->
          <tr>
            <td style="height:6px;background-color:${BRAND_RED};background-image:linear-gradient(90deg,${BRAND_RED_DARK} 0%,${BRAND_RED} 40%,#e57373 100%);font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Header: logo + brand -->
          <tr>
            <td class="stack-pad" style="padding:28px 36px 20px 36px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="width:52px;padding-right:14px;">
                    <!-- CID image (SVG); clients that block it still see table fallback -->
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td align="center" valign="middle" style="width:48px;height:48px;border-radius:8px;background-color:${BRAND_RED};">
                          <img src="cid:${BRAND_FAVICON_CID}" width="48" height="48" alt="${name} logo" style="display:block;width:48px;height:48px;border-radius:8px;" />
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td valign="middle" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
                    <p style="margin:0;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:${TEXT_MUTED};font-weight:600;">Account security</p>
                    <p style="margin:4px 0 0 0;font-size:20px;font-weight:700;color:#1a1a1a;line-height:1.25;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">${name}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Decorative rule -->
          <tr>
            <td style="padding:0 36px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="height:1px;background:linear-gradient(90deg,transparent,${BRAND_RED}33,transparent);font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Main content -->
          <tr>
            <td class="stack-pad" style="padding:28px 36px 36px 36px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:16px;line-height:1.6;color:#202124;">
              ${opts.bodyHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:0 36px 28px 36px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:12px;line-height:1.5;color:${TEXT_MUTED};">
              ${footer ? `<p style="margin:0 0 12px 0;">${footer}</p>` : ""}
              <p style="margin:0;">This message was sent by <strong style="color:#3c4043;">${name}</strong>. If you did not expect it, you can safely ignore this email.</p>
            </td>
          </tr>
          <!-- Bottom strip -->
          <tr>
            <td style="padding:16px 36px;background-color:#fafbfc;border-top:1px solid #e8eaed;text-align:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:11px;color:#80868b;">
              © ${escapeHtml(String(new Date().getFullYear()))} ${name}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
