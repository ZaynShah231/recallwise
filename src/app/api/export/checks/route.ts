import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { db } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const checks = await db.check.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50_000 });
  const csv = toCsv([
    ["checked_at_utc", "name", "brand", "model", "upc", "strong_matches", "possible_matches", "recalls_shown"],
    ...checks.map((c) => [c.createdAt.toISOString(), c.name, c.brand, c.model, c.upc, c.strongCount, c.possibleCount, c.resultRefs.join(" ")]),
  ]);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="recall-check-log-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
