"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { track } from "@/lib/events";
import { getStripe, isActiveStatus, isStripeConfigured, priceIdFor } from "@/lib/stripe";

export async function startCheckoutAction(formData: FormData) {
  const user = await requireOnboardedUser("/billing");
  const plan = String(formData.get("plan")) === "SHOP" ? "SHOP" : "SELLER";
  const price = priceIdFor(plan);
  if (!isStripeConfigured() || !price) redirect("/billing?error=not-configured");
  // Already subscribed: change plans in the billing portal instead of creating a second subscription.
  if (user.stripeSubscriptionId && isActiveStatus(user.subscriptionStatus)) redirect("/billing?error=use-portal");
  const stripe = getStripe();
  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, metadata: { userId: user.id } });
    customerId = customer.id;
    await db.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } });
  }
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price, quantity: 1 }],
    success_url: `${appUrl()}/billing?success=1`,
    cancel_url: `${appUrl()}/billing?canceled=1`,
    allow_promotion_codes: true,
    subscription_data: { metadata: { userId: user.id } },
  });
  await track("upgrade_started", user.id, { plan });
  redirect(session.url!);
}

export async function openBillingPortalAction() {
  const user = await requireOnboardedUser("/billing");
  if (!user.stripeCustomerId || !isStripeConfigured()) redirect("/billing");
  const portal = await getStripe().billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${appUrl()}/billing`,
  });
  redirect(portal.url);
}
