// U.S. Food and Drug Administration food & dietary-supplement recalls, via openFDA.
// Docs: https://open.fda.gov/apis/food/enforcement/
import { fetchJson, type FetchFn, type RecallInput } from "./types";

export type FdaRecall = {
  recall_number: string;
  event_id?: string;
  status?: string;
  classification?: string;
  recalling_firm?: string;
  product_description?: string;
  reason_for_recall?: string;
  code_info?: string;
  recall_initiation_date?: string;
  report_date?: string;
  distribution_pattern?: string;
};

type FdaResponse = { meta?: { results?: { total?: number } }; results?: FdaRecall[] };

const BASE = "https://api.fda.gov/food/enforcement.json";

function parseYmd(s?: string): Date | null {
  if (!s || !/^\d{8}$/.test(s)) return null;
  return new Date(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T00:00:00Z`);
}

function shortProduct(desc: string): string {
  const first = desc.split(/[;.\n]/)[0]?.trim() || desc;
  return first.length > 90 ? first.slice(0, 89).trimEnd() + "…" : first;
}

export function mapFda(r: FdaRecall): RecallInput | null {
  const date = parseYmd(r.recall_initiation_date) || parseYmd(r.report_date);
  if (!r.recall_number || !date) return null;
  const firm = (r.recalling_firm || "").trim();
  const product = (r.product_description || "").trim();
  const upcs = Array.from(
    new Set(
      [...`${product} ${r.code_info || ""}`.matchAll(/UPC[^0-9]{0,12}([0-9][0-9 -]{9,18}[0-9])/gi)].map((m) =>
        m[1].replace(/\D/g, ""),
      ),
    ),
  ).filter((d) => d.length >= 10 && d.length <= 14);
  return {
    source: "FDA",
    sourceId: r.recall_number,
    recallNumber: r.recall_number,
    title: `${firm || "Firm"} recalls ${shortProduct(product)}`,
    url: `https://api.fda.gov/food/enforcement.json?search=recall_number:%22${encodeURIComponent(r.recall_number)}%22`,
    recallDate: date,
    products: product,
    firms: firm,
    description: [product, r.code_info ? `Codes: ${r.code_info}` : "", r.status ? `Status: ${r.status}` : ""]
      .filter(Boolean)
      .join("\n"),
    hazard: [r.classification, r.reason_for_recall].filter(Boolean).join(": "),
    remedy: "Do not sell or eat this product. Check the lot codes and contact the recalling firm or the FDA for details.",
    upcs,
    category: "food",
    imageUrl: null,
  };
}

/** Food recalls reported between `since` and `until` (YYYY-MM-DD, default today). Pages through results. */
export async function fetchFda(since: string, fetchFn?: FetchFn, until?: string): Promise<RecallInput[]> {
  const from = since.replace(/-/g, "");
  const to = (until || new Date().toISOString().slice(0, 10)).replace(/-/g, "");
  const out: RecallInput[] = [];
  const pageSize = 1000;
  // openFDA allows skip up to 25,000. We import by date windows if needed (see sync.ts).
  for (let skip = 0; skip <= 25_000; skip += pageSize) {
    const url = `${BASE}?search=report_date:[${from}+TO+${to}]&sort=report_date:asc&limit=${pageSize}&skip=${skip}`;
    let data: FdaResponse;
    try {
      data = await fetchJson<FdaResponse>(url, fetchFn);
    } catch (e) {
      // openFDA answers 404 when there are no results.
      if ((e as { status?: number }).status === 404) break;
      throw e;
    }
    for (const r of data.results || []) {
      const mapped = mapFda(r);
      if (mapped) out.push(mapped);
    }
    const total = data.meta?.results?.total ?? 0;
    if (skip + pageSize >= total) break;
  }
  return out;
}
