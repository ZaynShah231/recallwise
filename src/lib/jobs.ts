import { sendDueDigests } from "./digest";
import { syncAll, type SyncSummary } from "./sync";
import type { FetchFn } from "./sources/types";
import { matchNewRecalls, sendAlerts } from "./watch";

export type DailyReport = {
  sync: { source: string; mode: string; added: number; updated: number; error?: string }[];
  newMatches: number;
  alerts: { emails: number; matches: number };
  digests: { sent: number; skipped: number; failed: number };
  ms: number;
};

/** The daily job: refresh recall data, match new recalls to watched items, email alerts, send due digests. */
export async function runDailyJob(fetchFn?: FetchFn, now = new Date()): Promise<DailyReport> {
  const started = Date.now();
  const startedAt = new Date();
  const sync: SyncSummary[] = await syncAll(fetchFn);
  const newMatches = await matchNewRecalls(startedAt);
  const alerts = await sendAlerts();
  const digests = await sendDueDigests(now);
  return {
    sync: sync.map((s) => ({ source: s.source, mode: s.mode, added: s.added.length, updated: s.updated, error: s.error })),
    newMatches,
    alerts,
    digests,
    ms: Date.now() - started,
  };
}
