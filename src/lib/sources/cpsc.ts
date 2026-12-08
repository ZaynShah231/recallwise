// U.S. Consumer Product Safety Commission recalls (toys, baby gear, electronics, furniture, ...).
// API docs: https://www.cpsc.gov/Recalls/CPSC-Recalls-Application-Program-Interface-API-Information
import { categorize } from "../categories";
import { fetchJson, type FetchFn, type RecallInput } from "./types";

type Named = { Name?: string | null };
export type CpscRecall = {
  RecallID: number;
  RecallNumber?: string | null;
  RecallDate: string;
  Title?: string | null;
  Description?: string | null;
  URL?: string | null;
  Products?: { Name?: string; Description?: string; Model?: string; Type?: string }[];
  Manufacturers?: Named[];
  Importers?: Named[];
  Distributors?: Named[];
  Hazards?: Named[];
  Remedies?: Named[];
  ProductUPCs?: { UPC?: string }[];
  Images?: { URL?: string }[];
};

const BASE = "https://www.saferproducts.gov/RestWebServices/Recall";

const names = (list?: Named[]) =>
  (list || [])
    .map((x) => (x?.Name || "").trim())
    .filter(Boolean);

export function mapCpsc(r: CpscRecall): RecallInput {
  const products = (r.Products || [])
    .map((p) => [p.Name, p.Model, p.Type, p.Description].filter(Boolean).join(" — "))
    .filter(Boolean)
    .join("; ");
  const firms = [...names(r.Manufacturers), ...names(r.Importers), ...names(r.Distributors)].join("; ");
  const title = (r.Title || products || "CPSC recall").trim();
  return {
    source: "CPSC",
    sourceId: String(r.RecallID),
    recallNumber: r.RecallNumber || null,
    title,
    url: r.URL || null,
    recallDate: new Date(r.RecallDate),
    products,
    firms,
    description: (r.Description || "").trim(),
    hazard: names(r.Hazards).join(" "),
    remedy: names(r.Remedies).join(" "),
    upcs: (r.ProductUPCs || []).map((u) => (u.UPC || "").trim()).filter(Boolean),
    category: categorize(`${title} ${products}`),
    imageUrl: r.Images?.[0]?.URL || null,
  };
}

/** CPSC recalls published on or after `since` (and up to `until`, if given), as YYYY-MM-DD. */
export async function fetchCpsc(since: string, fetchFn?: FetchFn, until?: string): Promise<RecallInput[]> {
  const url =
    `${BASE}?format=json&RecallDateStart=${encodeURIComponent(since)}` +
    (until ? `&RecallDateEnd=${encodeURIComponent(until)}` : "");
  const data = await fetchJson<CpscRecall[]>(url, fetchFn, 180_000);
  return data.filter((r) => r && r.RecallID && r.RecallDate).map(mapCpsc);
}
