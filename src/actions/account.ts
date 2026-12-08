"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { destroySession, requireUser } from "@/lib/auth";
import { sanitizeCategories } from "@/lib/categories";
import { track } from "@/lib/events";
import { getStripe } from "@/lib/stripe";

const prefsSchema = z.object({
  digestDay: z.coerce.number().int().min(0).max(6),
  digestEnabled: z.boolean(),
  alertsEnabled: z.boolean(),
});

function readPrefs(formData: FormData) {
  return {
    categories: sanitizeCategories(formData.getAll("categories")),
    ...prefsSchema.parse({
      digestDay: formData.get("digestDay") ?? 1,
      digestEnabled: formData.get("digestEnabled") === "on",
      alertsEnabled: formData.get("alertsEnabled") === "on",
    }),
  };
}

export async function completeOnboardingAction(formData: FormData) {
  const user = await requireUser("/onboarding");
  const prefs = readPrefs(formData);
  await db.user.update({ where: { id: user.id }, data: { ...prefs, onboardedAt: user.onboardedAt ?? new Date() } });
  if (!user.onboardedAt) await track("onboarded", user.id, { categories: prefs.categories, digestDay: prefs.digestDay });
  redirect("/dashboard?welcome=1");
}

export async function updateSettingsAction(formData: FormData) {
  const user = await requireUser("/settings");
  await db.user.update({ where: { id: user.id }, data: readPrefs(formData) });
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

/** Deletes the account and all its data. Cancels any Stripe subscription first. */
export async function deleteAccountAction(formData: FormData) {
  const user = await requireUser("/settings");
  if (String(formData.get("confirm") || "").trim().toLowerCase() !== "delete") {
    redirect("/settings?deleteError=1");
  }
  if (user.stripeSubscriptionId) {
    try {
      await getStripe().subscriptions.cancel(user.stripeSubscriptionId);
    } catch (e) {
      console.error("Could not cancel subscription during account deletion", e);
    }
  }
  await destroySession();
  // Cascades remove items, matches, checks, events, sessions and the user's email log.
  await db.user.delete({ where: { id: user.id } });
  // Sign-in records aren't linked to the user row, so remove them by address too.
  await db.loginToken.deleteMany({ where: { email: user.email } });
  await db.emailLog.deleteMany({ where: { to: user.email } });
  redirect("/?deleted=1");
}
