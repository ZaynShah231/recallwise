import { db } from "./db";
import { saveRecalls } from "./recall-store";
import { fetchCpsc } from "./sources/cpsc";
import { fetchFda } from "./sources/fda";
import { fetchNhtsaChildSeats } from "./sources/nhtsa";
import type { FetchFn, RecallInput } from "./sources/types";
import type { RecallSource } from "@/generated/prisma/enums";

export const SOURCES: RecallSource[] = ["CPSC", "NHTSA", "FDA"];

/** How far back the first (full) import goes for each source. */
export const FULL_IMPORT = {
  CPSC: "1973-01-01", // CPSC's whole history: old cribs and toys are still resold.
  NHTSA_FROM_YEAR: 2000,
  FDA_YEARS: 5, // Older food recalls are almost always past their shelf life.
};

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Chunks can overlap by a day; keep one copy of each recall. */
function dedupe(rows: RecallInput[]): RecallInput[] {
  return [...new Map(rows.map((r) => [r.sourceId, r])).values()];
}
const daysAgo = (n: number, from = new Date()) => new Date(from.getTime() - n * 86_400_000);

export type SyncSummary = { source: RecallSource; mode: "full" | "incremental"; added: string[]; updated: number; error?: string };

async function lastSuccess(source: RecallSource) {
  return db.syncRun.findFirst({
    where: { source, error: null, finishedAt: { not: null } },
    orderBy: { startedAt: "desc" },
  });
}

async function fetchFor(source: RecallSource, mode: "full" | "incremental", since: Date, fetchFn?: FetchFn): Promise<RecallInput[]> {
  const now = new Date();
  if (source === "CPSC") {
    if (mode === "incremental") return fetchCpsc(ymd(since), fetchFn);
    // Full import in chunks: one request for 50 years of recalls is too big for CPSC's server.
    const all: RecallInput[] = [];
    const windows: [string, string | undefined][] = [[FULL_IMPORT.CPSC, "1999-12-31"]];
    for (let y = 2000; y <= now.getUTCFullYear(); y += 5) {
      const end = y + 4 >= now.getUTCFullYear() ? undefined : `${y + 4}-12-31`;
      windows.push([`${y}-01-01`, end]);
      if (!end) break;
    }
    for (const [from, to] of windows) all.push(...(await fetchCpsc(from, fetchFn, to)));
    return dedupe(all);
  }
  if (source === "FDA") {
    if (mode === "incremental") return fetchFda(ymd(since), fetchFn);
    // Full import one year at a time to stay under openFDA's paging limit.
    const all: RecallInput[] = [];
    for (let y = FULL_IMPORT.FDA_YEARS; y >= 1; y--) {
      const from = daysAgo(365 * y, now);
      const to = daysAgo(365 * (y - 1) + (y > 1 ? 1 : 0), now);
      all.push(...(await fetchFda(ymd(from), fetchFn, ymd(to))));
    }
    return dedupe(all);
  }
  // NHTSA
  const year = now.getUTCFullYear();
  const years =
    mode === "full"
      ? Array.from({ length: year - FULL_IMPORT.NHTSA_FROM_YEAR + 1 }, (_, i) => FULL_IMPORT.NHTSA_FROM_YEAR + i)
      : [year - 1, year];
  return fetchNhtsaChildSeats(years, fetchFn);
}

/**
 * Sync one source. First run (no data yet) imports everything; later runs only fetch
 * recalls since the last successful sync, minus a safety margin.
 */
export async function syncSource(source: RecallSource, fetchFn?: FetchFn, opts: { forceFull?: boolean } = {}): Promise<SyncSummary> {
  const count = await db.recall.count({ where: { source } });
  const last = await lastSuccess(source);
  const mode: "full" | "incremental" = opts.forceFull || count === 0 || !last ? "full" : "incremental";
  const since = last ? daysAgo(21, last.startedAt) : daysAgo(21);
  const run = await db.syncRun.create({ data: { source, mode } });
  try {
    const rows = await fetchFor(source, mode, since, fetchFn);
    const { added, updated } = await saveRecalls(source, rows);
    await db.syncRun.update({
      where: { id: run.id },
      data: { finishedAt: new Date(), added: added.length, updated },
    });
    return { source, mode, added, updated };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await db.syncRun.update({ where: { id: run.id }, data: { finishedAt: new Date(), error: message.slice(0, 1000) } });
    return { source, mode, added: [], updated: 0, error: message };
  }
}

/** The three sources are independent, so fetch them side by side (the first full load must fit in one 5-minute run). */
export async function syncAll(fetchFn?: FetchFn): Promise<SyncSummary[]> {
  return Promise.all(SOURCES.map((s) => syncSource(s, fetchFn)));
}
