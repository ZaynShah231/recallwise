import { beforeEach, describe, expect, it } from "vitest";
import { consumeLoginToken, requestLoginLink } from "@/lib/auth";
import { db } from "@/lib/db";
import { resetDb } from "./helpers";

async function lastLink(email: string) {
  const log = await db.emailLog.findFirst({ where: { to: email, kind: "login" }, orderBy: { createdAt: "desc" } });
  const token = log?.devBody?.match(/token=([A-Za-z0-9_-]+)/)?.[1];
  return token!;
}

describe("magic-link sign in", () => {
  beforeEach(resetDb);

  it("creates an account on first sign-in and logs the signup", async () => {
    expect(await requestLoginLink("New.User@Example.com")).toEqual({ ok: true });
    const token = await lastLink("new.user@example.com");
    const res = await consumeLoginToken(token);
    expect(res?.isNew).toBe(true);
    expect(res?.user.email).toBe("new.user@example.com");
    expect(await db.event.count({ where: { type: "signup" } })).toBe(1);
  });

  it("refuses a token used twice", async () => {
    await requestLoginLink("a@example.com");
    const token = await lastLink("a@example.com");
    expect(await consumeLoginToken(token)).not.toBeNull();
    expect(await consumeLoginToken(token)).toBeNull();
  });

  it("refuses an expired token", async () => {
    await requestLoginLink("b@example.com");
    const token = await lastLink("b@example.com");
    await db.loginToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await consumeLoginToken(token)).toBeNull();
  });

  it("signs an existing user in without creating a duplicate", async () => {
    await db.user.create({ data: { email: "c@example.com" } });
    await requestLoginLink("c@example.com");
    const res = await consumeLoginToken(await lastLink("c@example.com"));
    expect(res?.isNew).toBe(false);
    expect(await db.user.count()).toBe(1);
  });

  it("rejects bad emails and rate-limits link requests", async () => {
    expect((await requestLoginLink("not-an-email")).ok).toBe(false);
    for (let i = 0; i < 5; i++) expect((await requestLoginLink("d@example.com")).ok).toBe(true);
    const sixth = await requestLoginLink("d@example.com");
    expect(sixth.ok).toBe(false);
  });
});
