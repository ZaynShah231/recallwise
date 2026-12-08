import type { Metadata } from "next";
import Link from "next/link";
import { CheckForm } from "@/components/CheckForm";
import { MatchBadge } from "@/components/MatchBadge";
import { requireOnboardedUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/categories";
import { db } from "@/lib/db";
import { checksUsedThisMonth } from "@/lib/items";
import { planInfo } from "@/lib/plans";
import { daysAgo } from "@/lib/text";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };


export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const user = await requireOnboardedUser();
  const plan = planInfo(user.plan);
  const cats = user.categories.length ? user.categories : undefined;
  const [watched, openMatches, used, recentChecks, newRecalls, lastSync] = await Promise.all([
    db.item.count({ where: { userId: user.id, status: "ACTIVE" } }),
    db.match.findMany({
      where: { status: "NEW", item: { userId: user.id, status: "ACTIVE" } },
      include: { item: true, recall: true },
      orderBy: [{ strength: "asc" }, { createdAt: "desc" }],
      take: 8,
    }),
    checksUsedThisMonth(user.id),
    db.check.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.recall.findMany({
      where: { recallDate: { gte: daysAgo(14) }, ...(cats ? { category: { in: cats } } : {}) },
      orderBy: { recallDate: "desc" },
      take: 8,
    }),
    db.syncRun.findFirst({ where: { error: null, finishedAt: { not: null } }, orderBy: { finishedAt: "desc" } }),
  ]);

  return (
    <div className="space-y-8">
      {welcome && (
        <div className="rounded-xl bg-forest-50 p-4 text-sm leading-6 ring-1 ring-forest-100" role="status">
          <strong>You&apos;re set up.</strong> Check your first item below, then press <em>&quot;Watch this item&quot;</em> on the results to
          get an email if it&apos;s ever recalled.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Matches to review" value={openMatches.length} href="#review" highlight={openMatches.length > 0} />
        <Stat label="Items watched" value={`${watched} / ${plan.watchedItems}`} href="/items" />
        <Stat label="Checks this month" value={`${used} / ${plan.checksPerMonth}`} href="/history" />
      </div>

      <section className="card">
        <h1 className="mb-4 text-xl font-bold">Check an item</h1>
        <CheckForm compact />
      </section>

      <section id="review" className="card">
        <h2 className="text-lg font-bold">Matches to review</h2>
        {openMatches.length === 0 ? (
          <p className="mt-2 muted">Nothing to review. We&apos;ll email you if a new recall matches something you&apos;re watching.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {openMatches.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <Link href={`/items/${m.itemId}`} className="font-semibold">{m.item.name}</Link>
                  <p className="text-sm text-gray-600">{m.recall.title}</p>
                </div>
                <MatchBadge level={m.strength} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="text-lg font-bold">New recalls in your categories</h2>
          <p className="muted">Last 14 days · {user.categories.length ? user.categories.map(categoryLabel).join(", ") : "all categories"}</p>
          {newRecalls.length === 0 ? (
            <p className="mt-3 muted">No new recalls in your categories in the last two weeks.</p>
          ) : (
            <ul className="mt-3 space-y-3 text-sm">
              {newRecalls.map((r) => (
                <li key={r.id}>
                  <Link href={`/recalls/${r.id}`} className="text-ink">{r.title}</Link>
                  <div className="text-xs text-gray-500">
                    {r.recallDate.toISOString().slice(0, 10)} · {categoryLabel(r.category)}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-gray-500">
            Recall data last updated: {lastSync?.finishedAt ? lastSync.finishedAt.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "not yet"}
          </p>
        </section>
        <section className="card">
          <h2 className="text-lg font-bold">Your recent checks</h2>
          {recentChecks.length === 0 ? (
            <p className="mt-2 muted">No checks yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line text-sm">
              {recentChecks.map((c) => {
                const label = [c.brand, c.model, c.name, c.upc].filter(Boolean).join(" · ");
                const params = new URLSearchParams({ name: c.name, brand: c.brand, model: c.model, upc: c.upc });
                return (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                    <Link href={`/check?${params}`}>{label}</Link>
                    <span className="shrink-0 text-xs text-gray-500">
                      {c.strongCount + c.possibleCount > 0 ? `${c.strongCount + c.possibleCount} match(es)` : "no match"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/history" className="mt-3 inline-block text-sm text-forest-700">See full check log →</Link>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, href, highlight }: { label: string; value: string | number; href: string; highlight?: boolean }) {
  return (
    <Link href={href} className={`card block no-underline ${highlight ? "ring-2 ring-amber-300" : ""}`}>
      <div className="text-sm text-gray-600">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </Link>
  );
}
