import { db } from "@/lib/db";
import type { CpscRecall } from "@/lib/sources/cpsc";
import type { FdaRecall } from "@/lib/sources/fda";
import type { NhtsaRecall } from "@/lib/sources/nhtsa";

export async function resetDb() {
  await db.$executeRawUnsafe(
    `TRUNCATE "Match","Check","Item","Event","EmailLog","Session","LoginToken","User","Recall","SyncRun" RESTART IDENTITY CASCADE`,
  );
}

export type FakeData = { cpsc: CpscRecall[]; fda: FdaRecall[]; nhtsa: Record<string, NhtsaRecall[]> };

/** A stand-in for the government APIs, so tests don't depend on the network. */
export function fakeFetch(data: FakeData): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
    if (url.hostname === "www.saferproducts.gov") return json(data.cpsc);
    if (url.hostname === "api.fda.gov") {
      if (!data.fda.length) return json({ error: { code: "NOT_FOUND" } }, 404);
      const skip = Number(url.searchParams.get("skip") || 0);
      return json({ meta: { results: { total: data.fda.length } }, results: skip === 0 ? data.fda : [] });
    }
    if (url.hostname === "api.nhtsa.gov") {
      const rows = data.nhtsa[url.searchParams.get("campaignNumber") || ""] || [];
      return json({ Count: rows.length, results: rows });
    }
    return json({}, 404);
  }) as typeof fetch;
}

export async function makeUser(email = "seller@example.com", extra: Partial<{ plan: "FREE" | "SELLER" | "SHOP"; digestDay: number; categories: string[] }> = {}) {
  return db.user.create({ data: { email, onboardedAt: new Date(), ...extra } });
}
