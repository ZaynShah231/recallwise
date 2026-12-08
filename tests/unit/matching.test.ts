import { describe, expect, it } from "vitest";
import { isQueryUsable, scoreMatch } from "@/lib/matching";
import { mapCpsc } from "@/lib/sources/cpsc";
import { mapFda } from "@/lib/sources/fda";
import { mapNhtsa } from "@/lib/sources/nhtsa";
import { cpscAnker, cpscRockNPlay, fdaCheese, nhtsaBritax } from "../fixtures/recalls";

const anker = mapCpsc(cpscAnker);
const rnp = mapCpsc(cpscRockNPlay);
const britax = mapNhtsa(nhtsaBritax)!;
const cheese = mapFda(fdaCheese)!;

describe("scoreMatch", () => {
  it("is STRONG when brand and model number both appear", () => {
    const r = scoreMatch({ brand: "Britax", model: "E1D197A", name: "car seat" }, britax);
    expect(r.level).toBe("STRONG");
    expect(r.identifierHit).toBe(true);
    expect(r.reasons.join(" ")).toMatch(/E1D197A/);
  });

  it("finds a model number even when the brand is written differently (AnkerWork vs Anker)", () => {
    expect(scoreMatch({ brand: "Anker", model: "A3305" }, anker).level).toBe("STRONG");
    expect(scoreMatch({ model: "a-3305" }, anker).level).toBe("POSSIBLE");
  });

  it("is STRONG on a barcode match", () => {
    expect(scoreMatch({ upc: "887961123456" }, rnp).level).toBe("STRONG");
  });

  it("is POSSIBLE for brand plus most product words", () => {
    expect(scoreMatch({ brand: "Fisher Price", name: "rock n play sleeper" }, rnp).level).toBe("POSSIBLE");
  });

  it("is BRAND_ONLY when only the brand matches", () => {
    expect(scoreMatch({ brand: "Fisher-Price", name: "xylophone" }, rnp).level).toBe("BRAND_ONLY");
  });

  it("does not match a number-only model inside another company's lot code", () => {
    // "22811" appears in the cheese recall's codes; a Hamilton Beach toaster 22811 must not match it.
    expect(scoreMatch({ brand: "Hamilton Beach", model: "22811", name: "toaster" }, cheese).level).toBe("NONE");
  });

  it("does not match unrelated items", () => {
    expect(scoreMatch({ brand: "Graco", model: "1234567", name: "stroller" }, anker).level).toBe("NONE");
  });
});

describe("isQueryUsable", () => {
  it("needs at least one useful field", () => {
    expect(isQueryUsable({})).toBe(false);
    expect(isQueryUsable({ name: "a" })).toBe(false);
    expect(isQueryUsable({ brand: "IKEA" })).toBe(true);
    expect(isQueryUsable({ upc: "012345678905" })).toBe(true);
  });
});
