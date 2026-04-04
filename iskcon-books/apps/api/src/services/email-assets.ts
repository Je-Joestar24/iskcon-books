import fs from "fs";
import path from "path";
import type { Attachment } from "nodemailer/lib/mailer";

/** CID referenced by branded HTML templates (`<img src="cid:...">`). */
export const BRAND_FAVICON_CID = "brand-favicon@iskcon-books";

/**
 * Resolves favicon.svg for dev (`src/`), production (`dist/` after build copy), or relative to this file.
 */
export function resolveFaviconPath(): string | null {
  const candidates = [
    path.join(process.cwd(), "src", "assets", "images", "favicon.svg"),
    path.join(process.cwd(), "dist", "assets", "images", "favicon.svg"),
    path.join(__dirname, "..", "assets", "images", "favicon.svg"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

/** Inline attachment so the logo displays in clients that support CID + SVG. */
export function getBrandedFaviconAttachments(): Attachment[] | undefined {
  const faviconPath = resolveFaviconPath();
  if (!faviconPath) return undefined;
  return [
    {
      filename: "favicon.svg",
      path: faviconPath,
      cid: BRAND_FAVICON_CID,
      contentType: "image/svg+xml",
      contentDisposition: "inline",
    },
  ];
}
