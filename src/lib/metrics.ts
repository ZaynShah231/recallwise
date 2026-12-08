import { db } from "./db";
import { activeUsers, dayNRetention, weeklyCohorts } from "./retention";
import { LOGGED_STATUS } from "./email";

export const ACTIVITY_TYPES = ["visit", "login", "check", "item_added", "items_imported", "match_reviewed", "email_click"];

const DAY = 86_400_000;

export async function getAdminMetrics(now = new Date()) {
  const since90 = new Date(now.getTime() - 90 * DAY);
  const [
    totalUsers,
    signups,
    activityRaw,
    onboarded,
    planCounts,
    checks7,
    checks30,
    publicChecks30,
    itemsWatched,
    matchesOpen,
    alertEmails30,
    digestEmails30,
    emailClicks30,
    recallCounts,
    lastSyncs,
  ] = await Promise.all([
    db.user.count(),
    db.user.findMany({ where: { createdAt: { gte: since90 } }, select: { id: true, createdAt: true } }),
    db.event.findMany({
      where: { createdAt: { gte: since90 }, type: { in: ACTIVITY_TYPES }, userId: { not: null } },
      select: { userId: true, createdAt: true },
    }),
    db.user.count({ where: { onboardedAt: { not: null } } }),
    db.user.groupBy({ by: ["plan"], _count: { _all: true } }),
    db.check.count({ where: { userId: { not: null }, createdAt: { gte: new Date(now.getTime() - 7 * DAY) } } }),
    db.check.count({ where: { userId: { not: null }, createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
    db.event.count({ where: { type: "public_check", createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
    db.item.count({ where: { status: "ACTIVE" } }),
    db.match.count({ where: { status: "NEW" } }),
    db.emailLog.count({ where: { kind: "alert", status: { in: ["sent", LOGGED_STATUS] }, createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
    db.emailLog.count({ where: { kind: "digest", status: { in: ["sent", LOGGED_STATUS] }, createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
    db.event.count({ where: { type: "email_click", createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
    db.recall.groupBy({ by: ["source"], _count: { _all: true }, _max: { recallDate: true } }),
    db.syncRun.findMany({ orderBy: { startedAt: "desc" }, take: 9 }),
  ]);

  const activity = activityRaw.map((a) => ({ userId: a.userId as string, createdAt: a.createdAt }));

  // Sign-ups per day, last 30 days.
  const perDay: { date: string; count: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY).toISOString().slice(0, 10);
    perDay.push({ date: d, count: 0 });
  }
  const idx = new Map(perDay.map((p, i) => [p.date, i]));
  for (const s of signups) {
    const i = idx.get(s.createdAt.toISOString().slice(0, 10));
    if (i !== undefined) perDay[i].count++;
  }

  return {
    totalUsers,
    signups7: signups.filter((s) => s.createdAt.getTime() >= now.getTime() - 7 * DAY).length,
    signups30: signups.filter((s) => s.createdAt.getTime() >= now.getTime() - 30 * DAY).length,
    signupsPerDay: perDay,
    onboarded,
    dau: activeUsers(activity, now, 1),
    wau: activeUsers(activity, now, 7),
    mau: activeUsers(activity, now, 30),
    retention: dayNRetention(signups, activity, [1, 7, 30], now),
    cohorts: weeklyCohorts(signups, activity, now),
    plans: Object.fromEntries(planCounts.map((p) => [p.plan, p._count._all])) as Record<string, number>,
    checks7,
    checks30,
    publicChecks30,
    itemsWatched,
    matchesOpen,
    alertEmails30,
    digestEmails30,
    emailClicks30,
    recallCounts: recallCounts.map((r) => ({ source: r.source, count: r._count._all, latest: r._max.recallDate })),
    lastSyncs,
  };
}
