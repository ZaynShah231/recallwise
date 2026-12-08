import Stripe from "stripe";
import type { Plan } from "@/generated/prisma/enums";

/**
 * Stripe client. Refuses LIVE keys unless ALLOW_LIVE_PAYMENTS=true is set on purpose,
 * so the app stays in test mode until the owner decides otherwise.
 */
export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Payments are not set up yet (STRIPE_SECRET_KEY missing).");
  assertTestModeKey(key);
  return new Stripe(key);
}

export function assertTestModeKey(key: string) {
  if ((key.startsWith("sk_live_") || key.startsWith("rk_live_")) && process.env.ALLOW_LIVE_PAYMENTS !== "true") {
    throw new Error("A live Stripe key was provided but live payments are switched off. Use a test key (sk_test_…).");
  }
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_SELLER && process.env.STRIPE_PRICE_SHOP);
}

export function priceIdFor(plan: Plan): string | null {
  if (plan === "SELLER") return process.env.STRIPE_PRICE_SELLER || null;
  if (plan === "SHOP") return process.env.STRIPE_PRICE_SHOP || null;
  return null;
}

export function planForPriceId(priceId: string | null | undefined): Plan | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_SELLER) return "SELLER";
  if (priceId === process.env.STRIPE_PRICE_SHOP) return "SHOP";
  return null;
}

/** Subscription statuses that should keep paid features on. */
export function isActiveStatus(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}
