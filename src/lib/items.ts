import { db } from "./db";
import { track } from "./events";
import { isQueryUsable, type ItemQuery } from "./matching";
import { planInfo, startOfMonthUtc } from "./plans";
import { recallRef, searchRecalls, type SearchResults } from "./search";
import type { User } from "@/generated/prisma/client";

export type CheckOutcome =
  | { ok: true; results: SearchResults; checkId: string | null }
  | { ok: false; error: string; limitReached?: boolean };

export function cleanQuery(input: ItemQuery): Required<ItemQuery> {
  const t = (s?: string, max = 200) => (s || "").trim().replace(/\s+/g, " ").slice(0, max);
  return { name: t(input.name), brand: t(input.brand, 100), model: t(input.model, 100), upc: t(input.upc, 20) };
}

export async function checksUsedThisMonth(userId: string): Promise<number> {
  return db.check.count({ where: { userId, createdAt: { gte: startOfMonthUtc() } } });
}

/** Run a recall check and record it in the user's check log. `user` null = anonymous check on the public page. */
export async function runCheck(user: User | null, input: ItemQuery, opts: { itemId?: string } = {}): Promise<CheckOutcome> {
  const q = cleanQuery(input);
  if (!isQueryUsable(q)) {
    return { ok: false, error: "Add at least a brand, a model number, a barcode, or a product name." };
  }
  if (user) {
    // Refreshing the results page shouldn't use up another check.
    const recent = await db.check.findFirst({
      where: { userId: user.id, ...q, itemId: opts.itemId ?? null, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
      orderBy: { createdAt: "desc" },
    });
    if (recent) return { ok: true, results: await searchRecalls(q), checkId: recent.id };
    const used = await checksUsedThisMonth(user.id);
    const limit = planInfo(user.plan).checksPerMonth;
    if (used >= limit) {
      return { ok: false, limitReached: true, error: `You've used all ${limit} checks for this month on the ${planInfo(user.plan).name} plan.` };
    }
  }
  const results = await searchRecalls(q);
  let checkId: string | null = null;
  if (user) {
    const check = await db.check.create({
      data: {
        userId: user.id,
        itemId: opts.itemId ?? null,
        ...q,
        strongCount: results.matches.filter((m) => m.match.level === "STRONG").length,
        possibleCount: results.matches.filter((m) => m.match.level === "POSSIBLE").length,
        resultRefs: results.matches.map((m) => recallRef(m.recall)),
      },
    });
    checkId = check.id;
    await track("check", user.id);
  } else {
    await track("public_check", null);
  }
  return { ok: true, results, checkId };
}

export async function activeItemCount(userId: string) {
  return db.item.count({ where: { userId, status: "ACTIVE" } });
}

/** Save results of a search as Match rows for an item. Returns how many new matches were created. */
export async function saveMatches(itemId: string, results: SearchResults, opts: { notified: boolean }): Promise<number> {
  if (!results.matches.length) return 0;
  const created = await db.match.createMany({
    data: results.matches.map((m) => ({
      itemId,
      recallId: m.recall.id,
      score: m.match.score,
      strength: m.match.level as "STRONG" | "POSSIBLE",
      reasons: m.match.reasons,
      notifiedAt: opts.notified ? new Date() : null,
    })),
    skipDuplicates: true,
  });
  return created.count;
}

export type AddItemResult = { ok: true; itemId: string; matches: number } | { ok: false; error: string; limitReached?: boolean };

/** Add an item to the watch list and check it against all recalls right away. */
export async function addItem(user: User, input: ItemQuery & { notes?: string }, opts: { skipCheckLog?: boolean } = {}): Promise<AddItemResult> {
  const q = cleanQuery(input);
  if (!isQueryUsable(q)) return { ok: false, error: "Add at least a brand, a model number, a barcode, or a product name." };
  const limit = planInfo(user.plan).watchedItems;
  if ((await activeItemCount(user.id)) >= limit) {
    return { ok: false, limitReached: true, error: `Your plan can watch ${limit} items. Mark sold items as sold, or upgrade.` };
  }
  const item = await db.item.create({
    data: {
      userId: user.id,
      name: q.name || [q.brand, q.model].filter(Boolean).join(" ") || q.upc,
      brand: q.brand,
      model: q.model,
      upc: q.upc,
      notes: (input.notes || "").trim().slice(0, 500),
      lastCheckedAt: new Date(),
    },
  });
  const results = await searchRecalls(q);
  const matches = await saveMatches(item.id, results, { notified: true });
  if (!opts.skipCheckLog) {
    await db.check.create({
      data: {
        userId: user.id,
        itemId: item.id,
        ...q,
        strongCount: results.matches.filter((m) => m.match.level === "STRONG").length,
        possibleCount: results.matches.filter((m) => m.match.level === "POSSIBLE").length,
        resultRefs: results.matches.map((m) => recallRef(m.recall)),
      },
    });
  }
  await track("item_added", user.id, { matches });
  return { ok: true, itemId: item.id, matches };
}
