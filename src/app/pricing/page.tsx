import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free plan with 20 recall checks a month. Seller and Shop plans for people and stores that list every week.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <MarketingShell>
      <div className="container-page py-12">
        <h1 className="text-center text-3xl font-bold">Simple pricing</h1>
        <p className="mx-auto mt-2 max-w-xl text-center muted">Start free. Upgrade when you list more. Cancel any time from your account.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {Object.values(PLANS).map((p) => (
            <div key={p.id} className={`card flex flex-col ${p.id === "SELLER" ? "ring-2 ring-forest-600" : ""}`}>
              {p.id === "SELLER" && <span className="mb-2 self-start rounded-full bg-forest-50 px-2 py-0.5 text-xs font-semibold text-forest-700">Most sellers</span>}
              <h2 className="text-xl font-bold">{p.name}</h2>
              <p className="mt-1 text-3xl font-extrabold">{p.priceLabel}</p>
              <p className="mt-1 muted">{p.blurb}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              <Link href="/login?mode=signup" className={`${p.id === "SELLER" ? "btn-primary" : "btn-secondary"} mt-6 no-underline`}>
                {p.id === "FREE" ? "Start free" : `Start free, upgrade to ${p.name}`}
              </Link>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-5 text-gray-500">
          Prices in USD. Every plan includes all three recall sources (CPSC, NHTSA car seats, FDA food), the check log and the weekly digest.
          Results are possible matches from official data, not a safety guarantee or legal advice.
        </p>
      </div>
    </MarketingShell>
  );
}
