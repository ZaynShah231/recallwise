import { db } from "./db";
import { appUrl } from "./config";
import { categoryLabel, CATEGORY_IDS } from "./categories";
import { sendEmail } from "./email";
import { digestEmail } from "./email-templates";
import { trackedLink, unsubscribeLink } from "./links";
import { truncate } from "./text";

/** Monday-based week start (UTC), used to make sure each user gets one digest per week. */
export function weekKey(d: Date): string {
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return start.toISOString().slice(0, 10);
}

/** New recalls in the given categories: added to our data in the last 7 days and dated within 45 days. */
export async function recentRecallsForCategories(categories: string[], now = new Date(), take = 10) {
  const cats = categories.length ? categories : CATEGORY_IDS;
  return db.recall.findMany({
    where: {
      category: { in: cats },
      createdAt: { gte: new Date(now.getTime() - 7 * 86_400_000) },
      recallDate: { gte: new Date(now.getTime() - 45 * 86_400_000) },
    },
    orderBy: { recallDate: "desc" },
    take,
  });
}

export async function sendDigestTo(userId: string, now = new Date()): Promise<"sent" | "skipped" | "failed"> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !user.digestEnabled || !user.onboardedAt) return "skipped";
  const [openMatches, newRecalls, watchedCount, checksThisWeek] = await Promise.all([
    db.match.findMany({
      where: { status: "NEW", item: { userId, status: "ACTIVE" } },
      include: { item: true, recall: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    recentRecallsForCategories(user.categories, now),
    db.item.count({ where: { userId, status: "ACTIVE" } }),
    db.check.count({ where: { userId, createdAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } } }),
  ]);
  const parts = digestEmail({
    weekLabel: weekKey(now),
    openMatches: openMatches.map((m) => ({
      itemName: m.item.name,
      recallTitle: truncate(m.recall.title, 140),
      url: trackedLink(userId, "digest", `/items/${m.itemId}`),
    })),
    newRecalls: newRecalls.map((r) => ({
      title: truncate(r.title, 140),
      categoryLabel: categoryLabel(r.category),
      url: trackedLink(userId, "digest", `/recalls/${r.id}`),
    })),
    categoriesLabel: user.categories.length ? user.categories.map(categoryLabel).join(", ") : "all categories",
    watchedCount,
    checksThisWeek,
    dashboardUrl: trackedLink(userId, "digest", "/dashboard"),
    checkUrl: trackedLink(userId, "digest", "/dashboard#check"),
    settingsUrl: `${appUrl()}/settings`,
    unsubscribeUrl: unsubscribeLink(userId, "digest"),
  });
  const res = await sendEmail({
    ...parts,
    to: user.email,
    kind: "digest",
    userId,
    dedupeKey: `digest:${userId}:${weekKey(now)}`,
    unsubscribeUrl: unsubscribeLink(userId, "digest"),
  });
  if (res.skipped) return "skipped";
  return res.sent ? "sent" : "failed";
}

/** Send the digest to everyone whose chosen day is today (UTC). Safe to run more than once a day. */
export async function sendDueDigests(now = new Date()): Promise<{ sent: number; skipped: number; failed: number }> {
  const users = await db.user.findMany({
    where: { digestEnabled: true, onboardedAt: { not: null }, digestDay: now.getUTCDay() },
    select: { id: true },
  });
  const tally = { sent: 0, skipped: 0, failed: 0 };
  for (const u of users) tally[await sendDigestTo(u.id, now)]++;
  return tally;
}
