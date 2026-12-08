// One place for the product name and public settings, so renaming is easy.
export const APP_NAME = "Recallwise";
export const APP_TAGLINE = "Recall checks for secondhand sellers";
export const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || "support@example.com";

export function appUrl(): string {
  const url = process.env.APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Shown in the privacy policy and terms. Set these in Vercel before launch. */
export const LEGAL_NAME = process.env.LEGAL_NAME || "[your business name]";
export const LEGAL_ADDRESS = process.env.LEGAL_ADDRESS || "[your business postal address]";
export const LEGAL_JURISDICTION = process.env.LEGAL_JURISDICTION || "[your state/country]";
