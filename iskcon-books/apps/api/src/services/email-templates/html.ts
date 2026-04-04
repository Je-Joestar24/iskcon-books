export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Safe for use inside double-quoted HTML attributes (e.g. href). */
export function escapeAttr(url: string): string {
  return escapeHtml(url).replace(/'/g, "&#39;");
}
