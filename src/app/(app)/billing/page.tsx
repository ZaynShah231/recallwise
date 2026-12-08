import type { Metadata } from "next";
import { SubmitButton } from "@/components/SubmitButton";
import { openBillingPortalAction, startCheckoutAction } from "@/actions/billing";
import { requireOnboardedUser } from "@/lib/auth";
import { checksUsedThisMonth } from "@/lib/items";
import { PLANS, planInfo } from "@/lib/plans";
import { isActiveStatus, isStripeConfigured } from "@/lib/stripe";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Plan & billing", robots: { index: false } };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ success?: string; canceled?: string; error?: string }> }) {
  const sp = await searchParams;
  const user = await requireOnboardedUser("/billing");
  const current = planInfo(user.plan);
  const configured = isStripeConfigured();
  const [used, watched] = await Promise.all([checksUsedThisMonth(user.id), db.item.count({ where: { userId: user.id, status: "ACTIVE" } })]);
  const subscribed = Boolean(user.stripeSubscriptionId && isActiveStatus(user.subscriptionStatus));
  const testMode = (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_test_");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Plan & billing</h1>
      {sp.success && <p className="rounded-lg bg-forest-50 p-3 text-sm" role="status">Thanks! Your plan will update within a minute once payment is confirmed.</p>}
      {sp.canceled && <p className="rounded-lg bg-amber-soft p-3 text-sm text-amber-ink">Checkout was canceled. Nothing was charged.</p>}
      {(sp.error === "not-configured" || !configured) && (
        <p className="rounded-lg bg-amber-soft p-3 text-sm text-amber-ink">Paid plans aren&apos;t available yet: payments haven&apos;t been set up.</p>
      )}
      {sp.error === "use-portal" && (
        <p className="rounded-lg bg-amber-soft p-3 text-sm text-amber-ink">You already have a subscription. Use &quot;Manage or cancel subscription&quot; to change plans.</p>
      )}
      {testMode && <p className="rounded-lg bg-forest-50 p-3 text-xs">Payments are in <strong>Stripe test mode</strong>. Use card 4242 4242 4242 4242; no real money moves.</p>}

      <div className="card">
        <p className="text-sm text-gray-600">Current plan</p>
        <p className="text-2xl font-bold">{current.name}</p>
        <p className="mt-2 text-sm">
          {used} of {current.checksPerMonth} checks used this month · {watched} of {current.watchedItems} items watched
        </p>
        {subscribed && configured && (
          <form action={openBillingPortalAction} className="mt-4">
            <SubmitButton className="btn-secondary" pendingText="Opening…">Manage, switch or cancel subscription</SubmitButton>
          </form>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {Object.values(PLANS).map((p) => (
          <div key={p.id} className={`card ${p.id === user.plan ? "ring-2 ring-forest-600" : ""}`}>
            <h2 className="text-lg font-bold">{p.name}</h2>
            <p className="text-2xl font-extrabold">{p.priceLabel}</p>
            <ul className="mt-3 space-y-1 text-sm">
              {p.features.map((f) => (
                <li key={f}>✓ {f}</li>
              ))}
            </ul>
            {p.id !== "FREE" && p.id !== user.plan && !subscribed && (
              <form action={startCheckoutAction} className="mt-4">
                <input type="hidden" name="plan" value={p.id} />
                <SubmitButton className="btn-primary w-full" pendingText="Opening checkout…">
                  {user.plan === "FREE" ? `Upgrade to ${p.name}` : `Switch to ${p.name}`}
                </SubmitButton>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
