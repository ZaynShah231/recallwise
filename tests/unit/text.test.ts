import { describe, expect, it } from "vitest";
import { compact, containsPhrase, modelTokens, normalize, normalizeUpc, significantWords } from "@/lib/text";

describe("text helpers", () => {
  it("normalizes punctuation, case and accents", () => {
    expect(normalize("  Fisher-Price® Rock ’n Play!! ")).toBe("fisher price rock n play");
    expect(normalize("Crème Brûlée")).toBe("creme brulee");
  });

  it("compacts to letters and digits", () => {
    expect(compact("SB-500 x")).toBe("sb500x");
  });

  it("treats UPC-A and EAN-13 with a leading zero as the same barcode", () => {
    expect(normalizeUpc("0 12345 67890 5")).toBe(normalizeUpc("012345678905"));
    expect(normalizeUpc("0012345678905")).toBe(normalizeUpc("012345678905"));
    expect(normalizeUpc("123")).toBe("");
  });

  it("extracts model-number-like tokens", () => {
    expect(modelTokens("SB-500, A3305")).toEqual(expect.arrayContaining(["sb500", "a3305"]));
    expect(modelTokens("Deluxe")).toEqual([]);
    expect(modelTokens("E1D 197A")).toContain("e1d197a");
  });

  it("drops stopwords from product names", () => {
    expect(significantWords("The blue high chair for babies")).toEqual(["high", "chair", "babies"]);
  });

  it("matches whole phrases only", () => {
    expect(containsPhrase("britax child safety inc", "Britax")).toBe(true);
    expect(containsPhrase("britaxx child", "britax")).toBe(false);
  });
});
