import type Stripe from "stripe";
import { db } from "./db";
import { track } from "./events";
import { isActiveStatus, planForPriceId } from "./stripe";

/** Update a user's plan from a Stripe subscription object. */
export async function applySubscription(sub: Stripe.Subscription) {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const userId = sub.metadata?.userId;
  const user =
    (userId ? await db.user.findUnique({ where: { id: userId } }) : null) ??
    (await db.user.findUnique({ where: { stripeCustomerId: customerId } }));
  if (!user) return;
  const priceId = sub.items.data[0]?.price?.id;
  const paidPlan = planForPriceId(priceId);
  const plan = isActiveStatus(sub.status) && paidPlan ? paidPlan : "FREE";
  await db.user.update({
    where: { id: user.id },
    data: {
      plan,
      stripeCustomerId: customerId,
      stripeSubscriptionId: sub.status === "canceled" ? null : sub.id,
      subscriptionStatus: sub.status,
    },
  });
  if (plan !== user.plan) await track("plan_changed", user.id, { from: user.plan, to: plan });
}
