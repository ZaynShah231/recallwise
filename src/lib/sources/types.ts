import type { RecallSource } from "@/generated/prisma/enums";

/** A recall in our own shape, ready to save. */
export type RecallInput = {
  source: RecallSource;
  sourceId: string;
  recallNumber: string | null;
  title: string;
  url: string | null;
  recallDate: Date;
  products: string;
  firms: string;
  description: string;
  hazard: string;
  remedy: string;
  upcs: string[];
  category: string;
  imageUrl: string | null;
};

export type FetchFn = typeof fetch;

/** Wait between retries. Tests set RECALL_RETRY_DELAY_MS=0 so they stay fast. */
function retryDelayMs(attempt: number): number {
  const base = Number(process.env.RECALL_RETRY_DELAY_MS ?? 2000);
  return base * attempt * attempt; // 2s, 8s, 18s
}

/** Government APIs sometimes say "busy" (5xx) or "slow down" (403/429) to cloud servers. Those are worth retrying. */
function isRetryable(status: number | undefined): boolean {
  return status === undefined || status === 403 || status === 408 || status === 429 || status >= 500;
}

export async function fetchJson<T>(url: string, fetchFn: FetchFn = fetch, timeoutMs = 60_000, retries = 3): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetchFn(url, {
        headers: { Accept: "application/json", "User-Agent": "Recallwise/1.0 (recall-checker)" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status} for ${url}`) as Error & { status?: number };
        err.status = res.status;
        throw err;
      }
      return (await res.json()) as T;
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (attempt >= retries || !isRetryable(status)) throw e;
      await new Promise((r) => setTimeout(r, retryDelayMs(attempt + 1)));
    }
  }
}
