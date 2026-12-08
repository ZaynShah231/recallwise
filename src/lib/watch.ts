import { db } from "./db";
import { appUrl } from "./config";
import { sendEmail } from "./email";
import { alertEmail, type AlertLine } from "./email-templates";
import { saveMatches } from "./items";
import { trackedLink, unsubscribeLink } from "./links";
import { isQueryUsable } from "./matching";
import { searchRecalls } from "./search";

/**
 * Check every active watched item against recalls added since `since`.
 * New matches are saved un-notified, so the alert step emails them.
 */
export async function matchNewRecalls(since: Date): Promise<number> {
  const newRecalls = await db.recall.count({ where: { createdAt: { gte: since } } });
  if (newRecalls === 0) return 0;
  let created = 0;
  let cursor: string | undefined;
  for (;;) {
    const items = await db.item.findMany({
      where: { status: "ACTIVE" },
      orderBy: { id: "asc" },
      take: 200,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    if (!items.length) break;
    for (const item of items) {
      const q = { name: item.name, brand: item.brand, model: item.model, upc: item.upc };
      if (!isQueryUsable(q)) continue;
      const results = await searchRecalls(q, { createdSince: since });
      created += await saveMatches(item.id, results, { notified: false });
    }
    await db.item.updateMany({ where: { id: { in: items.map((i) => i.id) } }, data: { lastCheckedAt: new Date() } });
    cursor = items[items.length - 1].id;
  }
  return created;
}

/** Email users about matches we haven't told them about yet (one email per user per run). */
export async function sendAlerts(): Promise<{ emails: number; matches: number }> {
  const pending = await db.match.findMany({
    where: { notifiedAt: null, status: "NEW" },
    include: { item: { include: { user: true } }, recall: true },
    orderBy: { createdAt: "asc" },
    take: 5000,
  });
  const byUser = new Map<string, typeof pending>();
  for (const m of pending) {
    const list = byUser.get(m.item.userId) || [];
    list.push(m);
    byUser.set(m.item.userId, list);
  }
  let emails = 0;
  for (const [userId, matches] of byUser) {
    const user = matches[0].item.user;
    if (user.alertsEnabled) {
      const lines: AlertLine[] = matches.slice(0, 20).map((m) => ({
        itemName: m.item.name,
        recallTitle: m.recall.title,
        strength: m.strength,
        itemUrl: trackedLink(userId, "alert", `/items/${m.itemId}`),
        recallUrl: m.recall.url,
      }));
      const parts = alertEmail(lines, `${appUrl()}/settings`, unsubscribeLink(userId, "alerts"));
      const key = `alert:${userId}:${matches.map((m) => m.id).sort().join(",")}`.slice(0, 500);
      const res = await sendEmail({ ...parts, to: user.email, kind: "alert", userId, dedupeKey: key, unsubscribeUrl: unsubscribeLink(userId, "alerts") });
      if (res.sent) emails++;
      if (!res.sent && !res.skipped) continue; // leave un-notified so the next run retries
    }
    await db.match.updateMany({ where: { id: { in: matches.map((m) => m.id) } }, data: { notifiedAt: new Date() } });
  }
  return { emails, matches: pending.length };
}
