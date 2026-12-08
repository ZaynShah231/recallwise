import { afterEach, describe, expect, it } from "vitest";
import { itemsFromCsv, parseCsv, toCsv } from "@/lib/csv";
import { safeRedirectPath, sign, verify } from "@/lib/links";
import { activeUsers, dayNRetention, weeklyCohorts } from "@/lib/retention";
import { assertTestModeKey, isActiveStatus, planForPriceId } from "@/lib/stripe";
import { weekKey } from "@/lib/digest";
import { alertEmail, loginEmail } from "@/lib/email-templates";

describe("CSV", () => {
  it("parses quotes, commas and CRLF", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n')).toEqual([["a", "b"], ["x, y", 'say "hi"']]);
  });
  it("reads items with loose headers", () => {
    const { items, errors } = itemsFromCsv("Title,Brand,Model Number,UPC\nHigh chair,Graco,1234-5,\n,,,\n,IKEA,MALM,");
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ name: "High chair", brand: "Graco", model: "1234-5" });
    expect(items[1].name).toBe("IKEA MALM");
    expect(errors).toHaveLength(0); // fully empty rows are skipped silently
  });
  it("rejects files without known columns", () => {
    expect(itemsFromCsv("foo,bar\n1,2").errors[0]).toMatch(/Couldn't find columns/);
  });
  it("escapes output and blocks spreadsheet formulas", () => {
    expect(toCsv([["=SUM(A1)", 'a"b', "x,y"]])).toBe(`'=SUM(A1),"a""b","x,y"`);
  });
});

describe("links", () => {
  it("only allows redirects to this site", () => {
    expect(safeRedirectPath("/items/1")).toBe("/items/1");
    expect(safeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(safeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(safeRedirectPath(undefined, "/x")).toBe("/x");
  });
  it("signs and verifies values", () => {
    const s = sign("user1.alert");
    expect(verify("user1.alert", s)).toBe(true);
    expect(verify("user2.alert", s)).toBe(false);
    expect(verify("user1.alert", "nope")).toBe(false);
  });
});

describe("stripe safety", () => {
  afterEach(() => {
    delete process.env.ALLOW_LIVE_PAYMENTS;
    delete process.env.STRIPE_PRICE_SELLER;
  });
  it("refuses live keys unless explicitly allowed", () => {
    expect(() => assertTestModeKey("sk_live_abc")).toThrow(/live/);
    expect(() => assertTestModeKey("sk_test_abc")).not.toThrow();
    process.env.ALLOW_LIVE_PAYMENTS = "true";
    expect(() => assertTestModeKey("sk_live_abc")).not.toThrow();
  });
  it("maps prices to plans", () => {
    process.env.STRIPE_PRICE_SELLER = "price_seller";
    expect(planForPriceId("price_seller")).toBe("SELLER");
    expect(planForPriceId("price_other")).toBeNull();
    expect(isActiveStatus("active")).toBe(true);
    expect(isActiveStatus("canceled")).toBe(false);
  });
});

const DAY = 86_400_000;
describe("retention", () => {
  const now = new Date("2026-06-30T12:00:00Z");
  const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * DAY);
  const signups = [
    { id: "a", createdAt: at(40) },
    { id: "b", createdAt: at(40) },
    { id: "c", createdAt: at(3) },
  ];
  const activity = [
    { userId: "a", createdAt: at(39) }, // day 1
    { userId: "a", createdAt: at(5) }, // day 35
    { userId: "b", createdAt: at(38) }, // day 2
    { userId: "c", createdAt: at(2) }, // day 1
  ];
  it("computes day-N retention over eligible users", () => {
    const [d1, d7, d30] = dayNRetention(signups, activity, [1, 7, 30], now);
    expect(d1).toMatchObject({ eligible: 3, returned: 3 });
    expect(d7).toMatchObject({ eligible: 2, returned: 1, rate: 0.5 });
    expect(d30).toMatchObject({ eligible: 2, returned: 1 });
  });
  it("counts active users in a window", () => {
    expect(activeUsers(activity, now, 7)).toBe(2);
    expect(activeUsers(activity, now, 1)).toBe(0);
  });
  it("leaves incomplete cohort weeks empty", () => {
    const cohorts = weeklyCohorts(signups, activity, now, 8, 4);
    expect(cohorts).toHaveLength(8);
    expect(cohorts[cohorts.length - 1].weeks.every((w) => w === null)).toBe(true);
  });
});

describe("digest week key", () => {
  it("uses the Monday of the week", () => {
    expect(weekKey(new Date("2026-12-08T10:00:00Z"))).toBe("2026-12-07"); // Tuesday -> Monday
    expect(weekKey(new Date("2026-12-13T10:00:00Z"))).toBe("2026-12-07"); // Sunday -> previous Monday
  });
});

describe("email templates", () => {
  it("escapes user-entered text in HTML", () => {
    const e = alertEmail(
      [{ itemName: "<script>x</script>", recallTitle: "T", strength: "STRONG", itemUrl: "https://x/items/1", recallUrl: null }],
      "https://x/settings",
      "https://x/unsubscribe",
    );
    expect(e.html).not.toContain("<script>x</script>");
    expect(e.html).toContain("&lt;script&gt;");
  });
  it("puts the link in the login email", () => {
    expect(loginEmail("https://x/auth/verify?token=abc").text).toContain("https://x/auth/verify?token=abc");
  });
});
