import { db } from "./db";
import type { Prisma } from "@/generated/prisma/client";

export type EventType =
  | "signup"
  | "login"
  | "visit"
  | "check"
  | "public_check"
  | "item_added"
  | "items_imported"
  | "match_reviewed"
  | "email_click"
  | "onboarded"
  | "upgrade_started"
  | "plan_changed";

/** Record a product event. Never throws: metrics must not break the app. */
export async function track(type: EventType, userId?: string | null, meta?: Prisma.InputJsonValue) {
  try {
    await db.event.create({ data: { type, userId: userId ?? null, meta: meta ?? undefined } });
  } catch (e) {
    console.error("track failed", type, e);
  }
}

/** Record at most one "visit" per user per hour, and keep lastSeenAt fresh. */
export async function trackVisit(userId: string, lastSeenAt: Date | null) {
  const now = new Date();
  if (lastSeenAt && now.getTime() - lastSeenAt.getTime() < 60 * 60 * 1000) return;
  try {
    await db.user.update({ where: { id: userId }, data: { lastSeenAt: now } });
    await db.event.create({ data: { type: "visit", userId } });
  } catch (e) {
    console.error("trackVisit failed", e);
  }
}
