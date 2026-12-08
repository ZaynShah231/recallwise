import { compact, containsPhrase, modelTokens, normalize, normalizeUpc, significantWords, digitsOnly } from "./text";

/** What the seller tells us about an item. */
export type ItemQuery = {
  name?: string;
  brand?: string;
  model?: string;
  upc?: string;
};

/** The parts of a recall the matcher needs. */
export type RecallText = {
  title: string;
  products: string;
  firms: string;
  description: string;
  upcs: string[];
};

export type MatchLevel = "STRONG" | "POSSIBLE" | "BRAND_ONLY" | "NONE";

export type MatchResult = {
  level: MatchLevel;
  score: number;
  reasons: string[];
  /** True when the barcode or model number itself matched (not just brand/words). */
  identifierHit: boolean;
};

/**
 * Score how likely a recall applies to an item.
 *
 * We never say an item is "safe". STRONG and POSSIBLE both mean "please check the official notice".
 * - STRONG: same barcode, or the model number AND the brand both appear in the recall.
 * - POSSIBLE: model number appears, or brand plus most of the product name words appear.
 * - BRAND_ONLY: same brand, but nothing else matched (shown separately as "other recalls from this brand").
 */
export function scoreMatch(item: ItemQuery, recall: RecallText): MatchResult {
  const reasons: string[] = [];
  let score = 0;

  const allText = [recall.title, recall.products, recall.firms, recall.description].join(" ");
  const textNorm = normalize(allText);
  const textCompact = compact(allText);
  const textDigits = digitsOnly(allText);

  // 1. Barcode (UPC/EAN).
  const upc = normalizeUpc(item.upc);
  let upcHit = false;
  if (upc) {
    const recallUpcs = recall.upcs.map(normalizeUpc).filter(Boolean);
    if (recallUpcs.includes(upc) || (upc.length >= 10 && textDigits.includes(upc))) {
      upcHit = true;
      score += 100;
      reasons.push("Same barcode (UPC) is listed in the recall");
    }
  }

  // 2. Model number.
  let modelHit = false;
  let numericOnlyModel = false;
  for (const token of modelTokens(item.model)) {
    const mixed = /[a-z]/.test(token) && /\d/.test(token);
    if (mixed) {
      if (token.length >= 3 && textCompact.includes(token)) modelHit = true;
    } else if (token.length >= 4) {
      // Digits only (e.g. "22811"): must appear as its own word, not inside a longer lot code or barcode.
      if (textNorm.split(" ").includes(token)) {
        modelHit = true;
        numericOnlyModel = true;
      }
    }
    if (modelHit) {
      score += 60;
      reasons.push(`Model number "${token.toUpperCase()}" appears in the recall`);
      break;
    }
  }

  // 3. Brand.
  const brandNorm = normalize(item.brand);
  let brandHit = false;
  if (brandNorm.length >= 2 && containsPhrase(textNorm, brandNorm)) {
    brandHit = true;
    score += 25;
    reasons.push(`Brand "${item.brand?.trim()}" appears in the recall`);
  } else if (brandNorm.length >= 4 && textCompact.includes(compact(item.brand))) {
    // Handles "Fisher-Price" vs "FisherPrice" style spellings.
    brandHit = true;
    score += 20;
    reasons.push(`Brand "${item.brand?.trim()}" appears in the recall`);
  }

  // 4. Product name words.
  const words = significantWords(item.name);
  let overlap = 0;
  if (words.length > 0) {
    const productNorm = normalize([recall.title, recall.products, recall.description].join(" "));
    const hits = words.filter((w) => containsPhrase(productNorm, w) || containsPhrase(productNorm, w.replace(/s$/, "")));
    overlap = hits.length / words.length;
    if (hits.length > 0) {
      score += Math.round(overlap * 20);
      reasons.push(`Product words match: ${hits.slice(0, 5).join(", ")}`);
    }
  }

  let level: MatchLevel = "NONE";
  const brandGiven = brandNorm.length >= 2;
  if (upcHit || (modelHit && brandHit)) level = "STRONG";
  // A number-only model from a different brand is almost always a coincidence.
  else if (modelHit && numericOnlyModel && brandGiven) level = "NONE";
  else if (modelHit) level = "POSSIBLE";
  else if (brandHit && overlap >= 0.5 && words.length > 0) level = "POSSIBLE";
  else if (brandHit) level = "BRAND_ONLY";
  else if (!item.brand && !item.model && !item.upc && words.length >= 2 && overlap === 1) level = "POSSIBLE";

  return { level, score, reasons, identifierHit: (upcHit || modelHit) && level !== "NONE" };
}

/** At least one useful field must be filled in to run a check. */
export function isQueryUsable(q: ItemQuery): boolean {
  return Boolean(
    normalizeUpc(q.upc) ||
      modelTokens(q.model).length ||
      normalize(q.brand).length >= 2 ||
      significantWords(q.name).length >= 1,
  );
}
