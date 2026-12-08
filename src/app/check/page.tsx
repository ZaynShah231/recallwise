import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { CheckForm } from "@/components/CheckForm";
import { Disclaimer } from "@/components/Disclaimer";
import { RecallCard } from "@/components/RecallCard";
import { SubmitButton } from "@/components/SubmitButton";
import { addItemAction } from "@/actions/items";
import { getCurrentUser } from "@/lib/auth";
import { runCheck } from "@/lib/items";

export const metadata: Metadata = {
  title: "Free recall check for secondhand items",
  description: "Search official CPSC, NHTSA car seat and FDA recall data by brand, model number or barcode before you resell an item.",
  alternates: { canonical: "/check" },
};

type SP = { name?: string; brand?: string; model?: string; upc?: string };

export default async function CheckPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const query = { name: sp.name || "", brand: sp.brand || "", model: sp.model || "", upc: sp.upc || "" };
  const hasQuery = Object.values(query).some((v) => v.trim());
  const user = await getCurrentUser();
  const outcome = hasQuery ? await runCheck(user?.onboardedAt ? user : null, query) : null;
  const described = [query.brand, query.model, query.name, query.upc && `UPC ${query.upc}`].filter(Boolean).join(" · ");

  return (
    <MarketingShell>
      <div className="container-page py-10">
        <h1 className="text-3xl font-bold">Recall check</h1>
        <p className="mt-2 muted">The model number is the best clue. It&apos;s usually printed on a label underneath or on the back.</p>
        <div className="card mt-6">
          <CheckForm defaults={query} />
        </div>

        {outcome && !outcome.ok && (
          <div className="mt-6 rounded-lg bg-amber-soft p-4 text-amber-ink" role="alert">
            {outcome.error}{" "}
            {outcome.limitReached && <Link href="/billing" className="font-semibold">See plans</Link>}
          </div>
        )}

        {outcome && outcome.ok && (
          <section className="mt-8 space-y-4" aria-live="polite">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold" data-testid="result-heading">
                  {outcome.results.matches.length === 0
                    ? "No matching recalls found"
                    : `${outcome.results.matches.length} possible recall match${outcome.results.matches.length === 1 ? "" : "es"}`}
                </h2>
                <p className="muted">For: {described}</p>
              </div>
              {user?.onboardedAt ? (
                <form action={addItemAction}>
                  {Object.entries(query).map(([k, v]) => (
                    <input key={k} type="hidden" name={k} value={v} />
                  ))}
                  <input type="hidden" name="fromCheck" value="1" />
                  <SubmitButton pendingText="Saving…">Watch this item for new recalls</SubmitButton>
                </form>
              ) : (
                <Link href={`/login?mode=signup&next=${encodeURIComponent(`/check?${new URLSearchParams(query).toString()}`)}`} className="btn-primary no-underline">
                  Watch this item free →
                </Link>
              )}
            </div>
            <Disclaimer compact />
            {outcome.results.matches.length === 0 && (
              <div className="card text-sm leading-6 text-gray-700">
                We didn&apos;t find a recall that matches what you entered. Try adding the exact model number, or check the spelling of the
                brand. You can also search the official sites directly:{" "}
                <a href="https://www.cpsc.gov/Recalls" target="_blank" rel="noopener noreferrer" className="text-forest-700">CPSC</a>,{" "}
                <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noopener noreferrer" className="text-forest-700">NHTSA</a>,{" "}
                <a href="https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts" target="_blank" rel="noopener noreferrer" className="text-forest-700">FDA</a>.
              </div>
            )}
            {outcome.results.matches.map((m) => (
              <RecallCard key={m.recall.id} recall={m.recall} level={m.match.level} reasons={m.match.reasons} />
            ))}
            {outcome.results.brandOnly.length > 0 && (
              <details className="card">
                <summary className="cursor-pointer font-semibold">
                  Other recalls from this brand ({outcome.results.brandOnly.length}{outcome.results.brandOnly.length === 25 ? "+" : ""}), not matched to your model or item
                </summary>
                <ul className="mt-3 space-y-2 text-sm">
                  {outcome.results.brandOnly.map((m) => (
                    <li key={m.recall.id}>
                      <Link href={`/recalls/${m.recall.id}`} className="text-forest-700">{m.recall.title}</Link>{" "}
                      <span className="text-gray-500">({m.recall.recallDate.getUTCFullYear()})</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        )}
      </div>
    </MarketingShell>
  );
}
