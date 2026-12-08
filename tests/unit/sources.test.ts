import { describe, expect, it } from "vitest";
import { categorize } from "@/lib/categories";
import { mapCpsc } from "@/lib/sources/cpsc";
import { mapFda } from "@/lib/sources/fda";
import { campaignNumber, mapNhtsa, mergeCampaign } from "@/lib/sources/nhtsa";
import { cpscAnker, cpscRockNPlay, fdaCheese, nhtsaBritax } from "../fixtures/recalls";

describe("CPSC mapping", () => {
  it("maps the fields we need", () => {
    const r = mapCpsc(cpscAnker);
    expect(r.source).toBe("CPSC");
    expect(r.sourceId).toBe("11080");
    expect(r.recallDate.toISOString().slice(0, 10)).toBe("2026-12-03");
    expect(r.firms).toContain("Fantasia Trading");
    expect(r.category).toBe("electronics");
    expect(r.imageUrl).toMatch(/^https:/);
  });
  it("keeps UPCs and picks the baby category", () => {
    const r = mapCpsc(cpscRockNPlay);
    expect(r.upcs).toEqual(["887961123456"]);
    expect(r.category).toBe("baby");
  });
});

describe("FDA mapping", () => {
  it("builds a readable title and pulls UPCs from the text", () => {
    const r = mapFda(fdaCheese)!;
    expect(r.title).toMatch(/^Rizo Lopez Foods, Inc\. recalls Rizo Bros Cotija/);
    expect(r.upcs).toContain("022811111120");
    expect(r.category).toBe("food");
    expect(r.recallDate.toISOString().slice(0, 10)).toBe("2024-01-11");
  });
  it("skips records without a date", () => {
    expect(mapFda({ recall_number: "X" })).toBeNull();
  });
});

describe("NHTSA mapping", () => {
  it("formats campaign numbers", () => {
    expect(campaignNumber(2024, 1)).toBe("24C001000");
    expect(campaignNumber(2009, 42)).toBe("09C042000");
  });
  it("parses dd/mm/yyyy dates and links to nhtsa.gov", () => {
    const r = mapNhtsa(nhtsaBritax)!;
    expect(r.recallDate.toISOString().slice(0, 10)).toBe("2024-11-19");
    expect(r.url).toBe("https://www.nhtsa.gov/recalls?nhtsaId=24C001000");
    expect(r.category).toBe("car_seats");
  });
  it("merges a campaign that lists several models", () => {
    const r = mergeCampaign([nhtsaBritax, { ...nhtsaBritax, Model: "ONE4LIFE" }])!;
    expect(r.products).toContain("BRITAX ONE4LIFE SLIM");
    expect(r.products).toContain("BRITAX ONE4LIFE —");
  });
});

describe("categorize", () => {
  it.each([
    ["Graco Recalls Strollers Due to Fall Hazard", "baby"],
    ["IKEA Recalls MALM Chests and Dressers Due to Tip-Over", "home"],
    ["Power Banks Recalled Due to Fire Hazard; lithium battery", "electronics"],
    ["Children's Hooded Sweatshirts with Drawstrings Recalled", "clothing"],
    ["Mystery widget", "other"],
  ])("%s -> %s", (text, cat) => {
    expect(categorize(text)).toBe(cat);
  });
});

describe("fetching from government APIs", () => {
  it("retries when a site is busy or rate-limiting, then succeeds", async () => {
    const { fetchJson } = await import("@/lib/sources/types");
    const statuses = [503, 403, 200];
    const calls: string[] = [];
    const fake = (async (url: string) => {
      calls.push(url);
      const status = statuses.shift()!;
      return new Response(JSON.stringify({ ok: true }), { status });
    }) as unknown as typeof fetch;
    await expect(fetchJson("https://x.test/a", fake)).resolves.toEqual({ ok: true });
    expect(calls).toHaveLength(3);
  });

  it("does not retry a plain 'not found', and gives up after 3 retries", async () => {
    const { fetchJson } = await import("@/lib/sources/types");
    let n = 0;
    const notFound = (async () => (n++, new Response("", { status: 404 }))) as unknown as typeof fetch;
    await expect(fetchJson("https://x.test/b", notFound)).rejects.toThrow(/404/);
    expect(n).toBe(1);
    n = 0;
    const down = (async () => (n++, new Response("", { status: 503 }))) as unknown as typeof fetch;
    await expect(fetchJson("https://x.test/c", down)).rejects.toThrow(/503/);
    expect(n).toBe(4);
  });

  it("asks CPSC for a date range when given an end date", async () => {
    const { fetchCpsc } = await import("@/lib/sources/cpsc");
    let seen = "";
    const fake = (async (url: string) => ((seen = url), new Response("[]", { status: 200 }))) as unknown as typeof fetch;
    await fetchCpsc("2000-01-01", fake, "2004-12-31");
    expect(seen).toContain("RecallDateStart=2000-01-01");
    expect(seen).toContain("RecallDateEnd=2004-12-31");
  });
});
