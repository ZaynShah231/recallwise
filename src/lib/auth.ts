import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { adminEmails, appUrl, isProduction } from "./config";
import { sendEmail } from "./email";
import { loginEmail } from "./email-templates";
import { track, trackVisit } from "./events";
import type { User } from "@/generated/prisma/client";

export const SESSION_COOKIE = "rw_session";
const LOGIN_TOKEN_MINUTES = 15;
const SESSION_DAYS = 30;
const MAX_LINKS_PER_HOUR = 5;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");

export function normalizeEmail(input: string): string | null {
  const email = (input || "").trim().toLowerCase();
  if (email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  return email;
}

export type LoginRequestResult = { ok: true } | { ok: false; error: string };

/** Email a one-time sign-in link. Works for new and existing users. */
export async function requestLoginLink(rawEmail: string, next?: string): Promise<LoginRequestResult> {
  const email = normalizeEmail(rawEmail);
  if (!email) return { ok: false, error: "Please enter a valid email address." };
  const recent = await db.loginToken.count({
    where: { email, createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= MAX_LINKS_PER_HOUR) {
    return { ok: false, error: "Too many sign-in links requested. Please wait an hour and try again." };
  }
  const token = newToken();
  await db.loginToken.create({
    data: { email, tokenHash: hash(token), expiresAt: new Date(Date.now() + LOGIN_TOKEN_MINUTES * 60 * 1000) },
  });
  const params = new URLSearchParams({ token });
  if (next) params.set("next", next);
  const link = `${appUrl()}/auth/verify?${params.toString()}`;
  const parts = loginEmail(link);
  const result = await sendEmail({ ...parts, to: email, kind: "login" });
  if (!result.sent) return { ok: false, error: "We couldn't send the email right now. Please try again in a minute." };
  return { ok: true };
}

/** Use a sign-in token once. Creates the account on first sign-in. */
export async function consumeLoginToken(token: string): Promise<{ user: User; isNew: boolean } | null> {
  if (!token || token.length < 20) return null;
  const row = await db.loginToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) return null;
  // Mark used atomically, so a token can't be used twice even with two clicks at once.
  const marked = await db.loginToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (marked.count !== 1) return null;
  const existing = await db.user.findUnique({ where: { email: row.email } });
  if (existing) {
    await track("login", existing.id);
    return { user: existing, isNew: false };
  }
  const user = await db.user.create({ data: { email: row.email, lastSeenAt: new Date() } });
  await track("signup", user.id);
  return { user, isNew: true };
}

export async function createSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.session.create({ data: { userId, tokenHash: hash(token), expiresAt } });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hash(token) } });
  jar.delete(SESSION_COOKIE);
}

/** The signed-in user, or null. Cached for the duration of one request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { tokenHash: hash(token) }, include: { user: true } });
  if (!session || session.expiresAt < new Date()) return null;
  await trackVisit(session.user.id, session.user.lastSeenAt);
  return session.user;
});

export async function requireUser(nextPath = "/dashboard"): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** Signed in and finished onboarding (which sets up the digest and alerts). */
export async function requireOnboardedUser(nextPath = "/dashboard"): Promise<User> {
  const user = await requireUser(nextPath);
  if (!user.onboardedAt) redirect("/onboarding");
  return user;
}

export function isAdmin(user: Pick<User, "email"> | null): boolean {
  return !!user && adminEmails().includes(user.email.toLowerCase());
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser("/admin");
  if (!isAdmin(user)) redirect("/dashboard");
  return user;
}
