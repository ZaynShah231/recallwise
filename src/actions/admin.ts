"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { runDailyJob } from "@/lib/jobs";

export async function runDailyJobAction() {
  await requireAdmin();
  const report = await runDailyJob();
  console.log("Manual daily job", JSON.stringify(report));
  revalidatePath("/admin");
}
