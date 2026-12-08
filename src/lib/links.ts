import { createHmac, timingSafeEqual } from "node:crypto";
import { appUrl } from "./config";

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set (at least 16 characters).");
  return s;
}

export function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url").slice(0, 32);
}

export function verify(value: string, signature: string): boolean {
  const expected = Buffer.from(sign(value));
  const given = Buffer.from(signature || "");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Only allow redirects to paths on our own site ("/dashboard"), never to other sites. */
export function safeRedirectPath(to: string | null | undefined, fallback = "/dashboard"): string {
  if (!to || typeof to !== "string") return fallback;
  if (!to.startsWith("/") || to.startsWith("//") || to.startsWith("/\\") || to.includes("://")) return fallback;
  return to;
}

/** A link used inside emails: records the click (for retention metrics) then opens `to`. */
export function trackedLink(userId: string, kind: string, to: string): string {
  const payload = `${userId}.${kind}`;
  const params = new URLSearchParams({ u: userId, k: kind, s: sign(payload), to });
  return `${appUrl()}/r?${params.toString()}`;
}

export function unsubscribeLink(userId: string, what: "digest" | "alerts"): string {
  const params = new URLSearchParams({ u: userId, w: what, s: sign(`unsub.${userId}.${what}`) });
  return `${appUrl()}/unsubscribe?${params.toString()}`;
}
