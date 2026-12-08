// A small CSV reader for item imports (handles quotes, commas inside quotes, CRLF).

export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const text = input.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

export type ImportedItem = { name: string; brand: string; model: string; upc: string; notes: string };

const HEADER_ALIASES: Record<keyof ImportedItem, string[]> = {
  name: ["name", "title", "item", "product", "item name", "product name", "description"],
  brand: ["brand", "make", "manufacturer"],
  model: ["model", "model number", "model no", "mpn", "style"],
  upc: ["upc", "barcode", "ean", "gtin", "upc/ean"],
  notes: ["notes", "note", "sku", "location"],
};

/** Read items from CSV. The first row must be a header; column names are matched loosely. */
export function itemsFromCsv(input: string, maxRows = 5000): { items: ImportedItem[]; errors: string[] } {
  const rows = parseCsv(input);
  if (rows.length < 2) return { items: [], errors: ["The file needs a header row and at least one item."] };
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (key: keyof ImportedItem) => header.findIndex((h) => HEADER_ALIASES[key].includes(h));
  const idx = { name: col("name"), brand: col("brand"), model: col("model"), upc: col("upc"), notes: col("notes") };
  if (idx.name < 0 && idx.brand < 0 && idx.model < 0 && idx.upc < 0) {
    return { items: [], errors: ['Couldn\'t find columns. Use headers like "name", "brand", "model", "upc".'] };
  }
  const items: ImportedItem[] = [];
  const errors: string[] = [];
  for (let r = 1; r < rows.length && items.length < maxRows; r++) {
    const get = (i: number) => (i >= 0 ? (rows[r][i] || "").trim().slice(0, 300) : "");
    const item = { name: get(idx.name), brand: get(idx.brand), model: get(idx.model), upc: get(idx.upc), notes: get(idx.notes) };
    if (!item.name && !item.brand && !item.model && !item.upc) {
      errors.push(`Row ${r + 1}: empty, skipped.`);
      continue;
    }
    if (!item.name) item.name = [item.brand, item.model].filter(Boolean).join(" ") || item.upc;
    items.push(item);
  }
  if (rows.length - 1 > maxRows) errors.push(`Only the first ${maxRows} rows were imported.`);
  return { items, errors };
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows
    .map((r) =>
      r
        .map((v) => {
          let s = v == null ? "" : String(v);
          // Stop spreadsheet apps from treating text as a formula.
          if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
          return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\r\n");
}
