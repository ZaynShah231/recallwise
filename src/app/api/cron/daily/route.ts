import { NextResponse, type NextRequest } from "next/server";
import { runDailyJob } from "@/lib/jobs";

// Called once a day by Vercel Cron (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>".
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const report = await runDailyJob();
  console.log("daily job", JSON.stringify(report));
  const failed = report.sync.some((s) => s.error);
  return NextResponse.json(report, { status: failed ? 207 : 200 });
}
