import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { track } from "@/lib/events";
import { safeRedirectPath, verify } from "@/lib/links";

// Email link redirect: records that the user came back from an email (for retention metrics),
// then sends them to a page on this site only.
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const userId = p.get("u") || "";
  const kind = (p.get("k") || "").slice(0, 20);
  const to = safeRedirectPath(p.get("to"), "/dashboard");
  if (userId && verify(`${userId}.${kind}`, p.get("s") || "")) {
    const exists = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (exists) await track("email_click", userId, { kind });
  }
  return NextResponse.redirect(new URL(to, req.nextUrl.origin));
}
