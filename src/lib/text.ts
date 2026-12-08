// Small text helpers shared by the data importers and the matcher.

/** Lower-case, turn punctuation into spaces, collapse whitespace. */
export function normalize(input: string | null | undefined): string {
  return (input || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Lower-case letters and digits only: "SB-500 x" -> "sb500x". */
export function compact(input: string | null | undefined): string {
  return normalize(input).replace(/ /g, "");
}

export function digitsOnly(input: string | null | undefined): string {
  return (input || "").replace(/\D/g, "");
}

/**
 * Normalise a barcode so UPC-A (12 digits) and EAN-13 with a leading zero compare equal.
 * Returns "" if it doesn't look like a barcode.
 */
export function normalizeUpc(input: string | null | undefined): string {
  const d = digitsOnly(input);
  if (d.length < 8 || d.length > 14) return "";
  return d.replace(/^0+/, "");
}

export const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "are", "was", "were", "has", "have", "its",
  "into", "due", "risk", "recall", "recalls", "recalled", "hazard", "hazards", "injury", "serious",
  "sold", "units", "about", "model", "models", "number", "numbers", "item", "items", "product",
  "products", "inc", "llc", "ltd", "co", "corp", "company", "brand", "new", "used", "size",
  "color", "colors", "black", "white", "blue", "red", "pink", "green", "gray", "grey", "set",
  "pack", "kit", "of", "in", "on", "by", "to", "a", "an", "or", "be", "as", "at", "is", "it",
]);

/** Meaningful words of a product name (no stopwords, at least 3 letters). */
export function significantWords(input: string | null | undefined): string[] {
  const words = normalize(input).split(" ").filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return Array.from(new Set(words));
}

/**
 * Model-number-like tokens: contain a digit, 3+ characters once compacted.
 * "SB-500, A3305" -> ["sb500", "a3305"]. Also keeps the whole compacted string
 * when the user typed a single model with spaces ("E1D 197A" -> "e1d197a").
 */
export function modelTokens(input: string | null | undefined): string[] {
  const raw = (input || "").toLowerCase();
  const parts = raw.split(/[,;/|]+|\s{2,}/).flatMap((p) => [p, ...p.split(/\s+/)]);
  const tokens = new Set<string>();
  for (const p of parts) {
    const c = compact(p);
    if (c.length >= 3 && /\d/.test(c) && c.length <= 30) tokens.add(c);
  }
  return Array.from(tokens);
}

/** True when `phrase` appears in `haystack` as whole words (both normalised). */
export function containsPhrase(haystackNormalized: string, phrase: string): boolean {
  const p = normalize(phrase);
  if (!p) return false;
  return ` ${haystackNormalized} `.includes(` ${p} `);
}

export function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1).trimEnd() + "…";
}

/** The moment `days` days before now. */
export function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}
