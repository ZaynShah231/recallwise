// National Highway Traffic Safety Administration child car seat recalls.
// NHTSA campaign numbers look like "24C001000": year, "C" for child seats, then a sequence number.
// Docs: https://www.nhtsa.gov/nhtsa-datasets-and-apis
import { fetchJson, type FetchFn, type RecallInput } from "./types";

export type NhtsaRecall = {
  Manufacturer?: string;
  NHTSACampaignNumber: string;
  ReportReceivedDate?: string; // dd/mm/yyyy
  Component?: string;
  Summary?: string;
  Consequence?: string;
  Remedy?: string;
  Make?: string;
  Model?: string;
  PotentialNumberofUnitsAffected?: number;
};

type NhtsaResponse = { Count?: number; results?: NhtsaRecall[] };

const BASE = "https://api.nhtsa.gov/recalls/campaignNumber";

export function campaignNumber(year: number, seq: number): string {
  return `${String(year % 100).padStart(2, "0")}C${String(seq).padStart(3, "0")}000`;
}

function parseDmy(s?: string): Date | null {
  const m = s?.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  return new Date(`${m[3]}-${m[2]}-${m[1]}T00:00:00Z`);
}

export function mapNhtsa(r: NhtsaRecall): RecallInput | null {
  const date = parseDmy(r.ReportReceivedDate);
  if (!r.NHTSACampaignNumber || !date) return null;
  const make = (r.Make || "").trim();
  const model = (r.Model || "").trim();
  const product = [make, model].filter(Boolean).join(" ");
  const title = `${r.Manufacturer || make} recalls ${product || "child car seats"}`.replace(/\s+/g, " ").trim();
  return {
    source: "NHTSA",
    sourceId: r.NHTSACampaignNumber,
    recallNumber: r.NHTSACampaignNumber,
    title,
    url: `https://www.nhtsa.gov/recalls?nhtsaId=${encodeURIComponent(r.NHTSACampaignNumber)}`,
    recallDate: date,
    products: [product, r.Component].filter(Boolean).join(" — "),
    firms: [r.Manufacturer, make].filter(Boolean).join("; "),
    description: (r.Summary || "").trim(),
    hazard: (r.Consequence || "").trim(),
    remedy: (r.Remedy || "").trim(),
    upcs: [],
    category: "car_seats",
    imageUrl: null,
  };
}

/** One campaign may list several makes/models. We merge them into one recall. */
export function mergeCampaign(rows: NhtsaRecall[]): RecallInput | null {
  if (!rows.length) return null;
  const base = mapNhtsa(rows[0]);
  if (!base) return null;
  if (rows.length > 1) {
    const models = Array.from(new Set(rows.map((r) => [r.Make, r.Model].filter(Boolean).join(" ")).filter(Boolean)));
    base.products = `${models.join("; ")} — ${rows[0].Component || "CHILD SEAT"}`;
    base.title = `${rows[0].Manufacturer || rows[0].Make} recalls ${models.slice(0, 3).join(", ")}${models.length > 3 ? " and more" : ""}`;
  }
  return base;
}

/**
 * Walk campaign numbers for each year until several in a row are missing.
 * `concurrency` keeps us polite to NHTSA's servers.
 */
export async function fetchNhtsaChildSeats(
  years: number[],
  fetchFn?: FetchFn,
  opts: { maxMissesInARow?: number; concurrency?: number; maxSeq?: number; pauseMs?: number } = {},
): Promise<RecallInput[]> {
  const maxMisses = opts.maxMissesInARow ?? 6;
  const concurrency = opts.concurrency ?? 2;
  const maxSeq = opts.maxSeq ?? 150;
  const pauseMs = opts.pauseMs ?? (process.env.RECALL_RETRY_DELAY_MS === "0" ? 0 : 150);
  const out: RecallInput[] = [];
  for (const year of years) {
    let seq = 1;
    let misses = 0;
    while (misses < maxMisses && seq <= maxSeq) {
      const batch = Array.from({ length: concurrency }, (_, i) => seq + i).filter((s) => s <= maxSeq);
      const results = await Promise.all(
        batch.map(async (s) => {
          try {
            const data = await fetchJson<NhtsaResponse>(`${BASE}?campaignNumber=${campaignNumber(year, s)}`, fetchFn, 30_000);
            return mergeCampaign(data.results || []);
          } catch (e) {
            if ((e as { status?: number }).status === 400 || (e as { status?: number }).status === 404) return null;
            throw e;
          }
        }),
      );
      for (const r of results) {
        if (r) {
          out.push(r);
          misses = 0;
        } else {
          misses++;
        }
      }
      seq += batch.length;
      if (pauseMs > 0) await new Promise((r) => setTimeout(r, pauseMs)); // be gentle with NHTSA's servers
    }
  }
  return out;
}
