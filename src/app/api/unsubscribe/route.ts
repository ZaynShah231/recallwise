import { NextResponse, type NextRequest } from "next/server";
import { applyUnsubscribe } from "@/lib/unsubscribe";

// One-click unsubscribe used by email apps (List-Unsubscribe-Post).
export async function POST(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const ok = await applyUnsubscribe(p.get("u") || "", p.get("w") || "", p.get("s") || "");
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
