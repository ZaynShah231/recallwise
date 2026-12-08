import type { Plan } from "@/generated/prisma/enums";

export type PlanInfo = {
  id: Plan;
  name: string;
  priceLabel: string;
  checksPerMonth: number;
  watchedItems: number;
  csvImport: boolean;
  blurb: string;
  features: string[];
};

// Prices shown here are for display. The real amounts are set on the Stripe Prices
// whose ids you put in STRIPE_PRICE_SELLER / STRIPE_PRICE_SHOP.
export const PLANS: Record<Plan, PlanInfo> = {
  FREE: {
    id: "FREE",
    name: "Free",
    priceLabel: "$0",
    checksPerMonth: 20,
    watchedItems: 10,
    csvImport: false,
    blurb: "Try it on your next few listings.",
    features: ["20 checks a month", "Watch 10 items for new recalls", "Weekly recall digest", "Check log you can download"],
  },
  SELLER: {
    id: "SELLER",
    name: "Seller",
    priceLabel: "$8/mo",
    checksPerMonth: 1000,
    watchedItems: 500,
    csvImport: true,
    blurb: "For people who list every week.",
    features: ["1,000 checks a month", "Watch 500 items", "Bulk import from a spreadsheet (CSV)", "Instant email alerts", "Weekly recall digest"],
  },
  SHOP: {
    id: "SHOP",
    name: "Shop",
    priceLabel: "$29/mo",
    checksPerMonth: 10000,
    watchedItems: 5000,
    csvImport: true,
    blurb: "For thrift, consignment and resale shops.",
    features: ["10,000 checks a month", "Watch 5,000 items", "Bulk import from a spreadsheet (CSV)", "Instant email alerts", "Weekly recall digest"],
  },
};

export function planInfo(plan: Plan): PlanInfo {
  return PLANS[plan];
}

export function startOfMonthUtc(d = new Date()): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
