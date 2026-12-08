import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { sendDigestTo, sendDueDigests } from "@/lib/digest";
import { addItem, runCheck } from "@/lib/items";
import { runDailyJob } from "@/lib/jobs";
import { getAdminMetrics } from "@/lib/metrics";
import { applyUnsubscribe } from "@/lib/unsubscribe";
import { sign } from "@/lib/links";
import { cpscAnker, cpscRockNPlay, fdaCheese, nhtsaBritax } from "../fixtures/recalls";
import { fakeFetch, makeUser, resetDb, type FakeData } from "./helpers";

const baseData = (): FakeData => ({ cpsc: [cpscRockNPlay], fda: [fdaCheese], nhtsa: { "24C001000": [nhtsaBritax] } });

describe("daily job, checks, watching and emails", () => {
  beforeEach(resetDb);

  it("imports all three sources on the first run, then only new ones", async () => {
    const data = baseData();
    const first = await runDailyJob(fakeFetch(data));
    expect(first.sync.map((s) => [s.source, s.mode, s.added])).toEqual([
      ["CPSC", "full", 1],
      ["NHTSA", "full", 1],
      ["FDA", "full", 1],
    ]);
    const second = await runDailyJob(fakeFetch(data));
    expect(second.sync.every((s) => s.mode === "incremental" && s.added === 0)).toBe(true);
    expect(await db.recall.count()).toBe(3);
  });

  it("records a failed source without stopping the others", async () => {
    const broken = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("saferproducts")) return new Response("down", { status: 503 });
      return fakeFetch(baseData())(input);
    }) as typeof fetch;
    const report = await runDailyJob(broken);
    expect(report.sync.find((s) => s.source === "CPSC")?.error).toMatch(/503/);
    expect(report.sync.find((s) => s.source === "NHTSA")?.added).toBe(1);
  });

  it("runs a check, logs it, and does not double-count a page refresh", async () => {
    await runDailyJob(fakeFetch(baseData()));
    const user = await makeUser();
    const res = await runCheck(user, { brand: "Britax", model: "E1D197A", name: "car seat" });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.results.matches[0].match.level).toBe("STRONG");
    expect(res.results.matches[0].recall.source).toBe("NHTSA");
    await runCheck(user, { brand: "Britax", model: "E1D197A", name: "car seat" });
    const checks = await db.check.findMany({ where: { userId: user.id } });
    expect(checks).toHaveLength(1);
    expect(checks[0].resultRefs).toEqual(["NHTSA:24C001000"]);
  });

  it("enforces the free plan's monthly check limit", async () => {
    const user = await makeUser();
    await db.check.createMany({ data: Array.from({ length: 20 }, (_, i) => ({ userId: user.id, name: `x${i}` })) });
    const res = await runCheck(user, { brand: "IKEA" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.limitReached).toBe(true);
  });

  it("enforces the watched-item limit", async () => {
    const user = await makeUser();
    await db.item.createMany({ data: Array.from({ length: 10 }, (_, i) => ({ userId: user.id, name: `item ${i}` })) });
    const res = await addItem(user, { brand: "Graco", name: "stroller" });
    expect(res.ok).toBe(false);
  });

  it("alerts a user when a NEW recall matches a watched item, once", async () => {
    await runDailyJob(fakeFetch(baseData()));
    const user = await makeUser("watcher@example.com");
    const added = await addItem(user, { brand: "Anker", model: "A3305", name: "conference speaker" });
    expect(added.ok && added.matches).toBe(0);

    // Next day the CPSC publishes the Anker recall.
    const data = baseData();
    data.cpsc.push(cpscAnker);
    const report = await runDailyJob(fakeFetch(data));
    expect(report.newMatches).toBe(1);
    expect(report.alerts.emails).toBe(1);
    const alert = await db.emailLog.findFirst({ where: { kind: "alert", to: "watcher@example.com" } });
    expect(alert?.subject).toMatch(/may be recalled/);
    expect(alert?.devBody).toContain("/r?");

    // Running again does not send a second alert.
    const again = await runDailyJob(fakeFetch(data));
    expect(again.alerts.emails).toBe(0);
    expect(await db.emailLog.count({ where: { kind: "alert" } })).toBe(1);
  });

  it("respects users who turned alerts off (matches still saved)", async () => {
    await runDailyJob(fakeFetch(baseData()));
    const user = await makeUser("quiet@example.com");
    await db.user.update({ where: { id: user.id }, data: { alertsEnabled: false } });
    await addItem(user, { brand: "Anker", model: "A3305" });
    const data = baseData();
    data.cpsc.push(cpscAnker);
    const report = await runDailyJob(fakeFetch(data));
    expect(report.newMatches).toBe(1);
    expect(report.alerts.emails).toBe(0);
    expect(await db.match.count({ where: { notifiedAt: { not: null } } })).toBe(1);
  });

  it("sends the weekly digest on the chosen day, once per week", async () => {
    await runDailyJob(fakeFetch(baseData()));
    const tuesday = new Date("2026-12-08T12:00:00Z");
    await makeUser("tue@example.com", { digestDay: 2, categories: ["car_seats"] });
    await makeUser("mon@example.com", { digestDay: 1 });
    // Make the car seat recall "new this week" relative to our fixed date.
    await db.recall.updateMany({ data: { createdAt: new Date("2026-12-07T00:00:00Z"), recallDate: new Date("2026-12-01T00:00:00Z") } });
    expect(await sendDueDigests(tuesday)).toEqual({ sent: 1, skipped: 0, failed: 0 });
    expect(await sendDueDigests(tuesday)).toEqual({ sent: 0, skipped: 1, failed: 0 });
    const digest = await db.emailLog.findFirst({ where: { kind: "digest" } });
    expect(digest?.to).toBe("tue@example.com");
    expect(digest?.devBody).toContain("Car seats & boosters");
    expect(digest?.devBody).not.toContain("Rizo"); // food is not in this user's categories
  });

  it("does not send a digest to users who turned it off via the unsubscribe link", async () => {
    const user = await makeUser("unsub@example.com");
    expect(await applyUnsubscribe(user.id, "digest", "wrong")).toBe(false);
    expect(await applyUnsubscribe(user.id, "digest", sign(`unsub.${user.id}.digest`))).toBe(true);
    expect(await sendDigestTo(user.id)).toBe("skipped");
  });

  it("produces admin metrics from real rows", async () => {
    const user = await makeUser("m@example.com");
    await db.event.create({ data: { type: "visit", userId: user.id } });
    const m = await getAdminMetrics();
    expect(m.totalUsers).toBe(1);
    expect(m.signups7).toBe(1);
    expect(m.wau).toBe(1);
    expect(m.retention).toHaveLength(3);
  });

  it("deleting a user removes their data", async () => {
    const user = await makeUser("gone@example.com");
    await addItem(user, { brand: "IKEA", name: "dresser" });
    await db.event.create({ data: { type: "visit", userId: user.id } });
    await db.user.delete({ where: { id: user.id } });
    expect(await db.item.count()).toBe(0);
    expect(await db.event.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.check.count({ where: { userId: user.id } })).toBe(0);
  });
});

describe("email before Resend is set up", () => {
  beforeEach(resetDb);

  it("writes the email to the log instead of sending, even in production", async () => {
    const { sendEmail, LOGGED_STATUS } = await import("@/lib/email");
    const env = process.env as Record<string, string | undefined>;
    const before = env.NODE_ENV;
    const logs: string[] = [];
    const orig = console.log;
    console.log = (...a: unknown[]) => void logs.push(a.join(" "));
    try {
      env.NODE_ENV = "production";
      const r = await sendEmail({ to: "a@example.com", subject: "Hello", html: "<p>Hi</p>", text: "Hi there", kind: "login" });
      expect(r.sent).toBe(true);
    } finally {
      console.log = orig;
      env.NODE_ENV = before;
    }
    expect(logs.join("\n")).toContain("Hi there");
    const row = await db.emailLog.findFirstOrThrow({ where: { to: "a@example.com" } });
    expect(row.status).toBe(LOGGED_STATUS);
    expect(row.devBody).toBeNull(); // production never stores email text in the database
  });
});

describe("first full CPSC import", () => {
  beforeEach(resetDb);

  it("loads CPSC history in chunks and keeps one copy of each recall", async () => {
    const { syncSource } = await import("@/lib/sync");
    const urls: string[] = [];
    const fake = (async (url: string) => {
      urls.push(url);
      return new Response(JSON.stringify([cpscAnker, cpscRockNPlay]), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await syncSource("CPSC", fake);
    expect(r.error).toBeUndefined();
    expect(urls.length).toBeGreaterThan(3); // 1973–1999, then 5-year chunks
    expect(urls[0]).toContain("RecallDateEnd=1999-12-31");
    expect(urls.at(-1)).not.toContain("RecallDateEnd"); // the latest chunk runs up to today
    expect(await db.recall.count({ where: { source: "CPSC" } })).toBe(2);
  });
});
