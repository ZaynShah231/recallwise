import { Prisma } from "@/generated/prisma/client";
import type { Recall } from "@/generated/prisma/client";
import { db } from "./db";
import { scoreMatch, type ItemQuery, type MatchResult } from "./matching";
import { compact, modelTokens, normalize, normalizeUpc, significantWords } from "./text";

export type ScoredRecall = { recall: Recall; match: MatchResult };

export type SearchResults = {
  matches: ScoredRecall[]; // STRONG and POSSIBLE, best first
  brandOnly: ScoredRecall[]; // same brand, nothing else matched
};

/** Build the SQL filter that finds candidate recalls cheaply; scoring happens in TypeScript. */
export function candidateFilter(q: ItemQuery): Prisma.Sql | null {
  const ors: Prisma.Sql[] = [];
  const upc = normalizeUpc(q.upc);
  if (upc) ors.push(Prisma.sql`"searchCompact" LIKE ${"%" + upc + "%"}`);
  for (const t of modelTokens(q.model)) {
    if (t.length >= 3) ors.push(Prisma.sql`"searchCompact" LIKE ${"%" + t + "%"}`);
  }
  const brand = normalize(q.brand);
  if (brand.length >= 2) {
    ors.push(Prisma.sql`"searchText" LIKE ${"% " + brand + " %"}`);
    const bc = compact(q.brand);
    if (bc.length >= 4) ors.push(Prisma.sql`"searchCompact" LIKE ${"%" + bc + "%"}`);
  }
  if (ors.length) return Prisma.sql`(${Prisma.join(ors, " OR ")})`;

  // Only a product name: require every meaningful word.
  const words = significantWords(q.name).slice(0, 6);
  if (!words.length) return null;
  const ands = words.map((w) => Prisma.sql`"searchText" LIKE ${"% " + w.replace(/s$/, "") + "%"}`);
  return Prisma.sql`(${Prisma.join(ands, " AND ")})`;
}

export async function searchRecalls(
  q: ItemQuery,
  opts: { candidateLimit?: number; createdSince?: Date } = {},
): Promise<SearchResults> {
  const filter = candidateFilter(q);
  if (!filter) return { matches: [], brandOnly: [] };
  const limit = opts.candidateLimit ?? 600;
  const since = opts.createdSince ? Prisma.sql` AND "createdAt" >= ${opts.createdSince}` : Prisma.empty;
  const candidates = await db.$queryRaw<Recall[]>(
    Prisma.sql`SELECT * FROM "Recall" WHERE ${filter}${since} ORDER BY "recallDate" DESC LIMIT ${limit}`,
  );
  const scored = candidates.map((recall) => ({ recall, match: scoreMatch(q, recall) }));
  // If the model number or barcode matched some recalls, recalls that only share the brand and a few
  // words are most likely other products: show them under "other recalls from this brand" instead.
  if (scored.some((s) => s.match.identifierHit)) {
    for (const s of scored) {
      if (s.match.level === "POSSIBLE" && !s.match.identifierHit) s.match = { ...s.match, level: "BRAND_ONLY" };
    }
  }
  const rank = { STRONG: 0, POSSIBLE: 1, BRAND_ONLY: 2, NONE: 3 } as const;
  scored.sort(
    (a, b) =>
      rank[a.match.level] - rank[b.match.level] ||
      b.match.score - a.match.score ||
      b.recall.recallDate.getTime() - a.recall.recallDate.getTime(),
  );
  return {
    matches: scored.filter((s) => s.match.level === "STRONG" || s.match.level === "POSSIBLE").slice(0, 25),
    brandOnly: scored.filter((s) => s.match.level === "BRAND_ONLY").slice(0, 25),
  };
}

export function recallRef(r: Pick<Recall, "source" | "recallNumber" | "sourceId">): string {
  return `${r.source}:${r.recallNumber || r.sourceId}`;
}
