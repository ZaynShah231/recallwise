import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Disclaimer } from "@/components/Disclaimer";
import { RecallCard } from "@/components/RecallCard";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteItemAction, reviewMatchAction, setItemStatusAction } from "@/actions/items";
import { requireOnboardedUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Item", robots: { index: false } };

export default async function ItemPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ added?: string }> }) {
  const { id } = await params;
  const { added } = await searchParams;
  const user = await requireOnboardedUser(`/items/${id}`);
  const item = await db.item.findFirst({
    where: { id, userId: user.id },
    include: {
      matches: { include: { recall: true }, orderBy: [{ status: "asc" }, { strength: "asc" }, { score: "desc" }] },
      checks: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!item) notFound();
  const open = item.matches.filter((m) => m.status === "NEW");
  const confirmed = item.matches.filter((m) => m.status === "CONFIRMED");
  const dismissed = item.matches.filter((m) => m.status === "DISMISSED");

  return (
    <div className="space-y-6">
      <Link href="/items" className="text-sm text-forest-700">← All items</Link>
      {added && (
        <div className="rounded-xl bg-forest-50 p-4 text-sm ring-1 ring-forest-100" role="status" data-testid="item-added">
          Saved. {item.matches.length > 0 ? `We found ${item.matches.length} possible match(es) to review below.` : "No matching recalls right now. We'll keep checking every day."}
        </div>
      )}
      <div className="card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{item.name}</h1>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-gray-500">Brand</dt><dd>{item.brand || "—"}</dd>
            <dt className="text-gray-500">Model</dt><dd>{item.model || "—"}</dd>
            <dt className="text-gray-500">Barcode</dt><dd>{item.upc || "—"}</dd>
            {item.notes && (<><dt className="text-gray-500">Notes</dt><dd>{item.notes}</dd></>)}
            <dt className="text-gray-500">Added</dt><dd>{item.createdAt.toISOString().slice(0, 10)}</dd>
            <dt className="text-gray-500">Last checked</dt><dd>{item.lastCheckedAt?.toISOString().slice(0, 10) ?? "—"}</dd>
          </dl>
        </div>
        <div className="flex flex-col gap-2">
          <form action={setItemStatusAction.bind(null, item.id)} className="flex gap-2">
            <select name="status" defaultValue={item.status} className="input w-auto py-1.5" aria-label="Item status">
              <option value="ACTIVE">Watching</option>
              <option value="SOLD">Sold</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <SubmitButton className="btn-secondary" pendingText="…">Update</SubmitButton>
          </form>
          <form action={deleteItemAction.bind(null, item.id)}>
            <SubmitButton className="btn-danger w-full" pendingText="Deleting…">Delete item</SubmitButton>
          </form>
        </div>
      </div>

      {(open.length > 0 || confirmed.length > 0) && <Disclaimer compact />}

      {open.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Possible matches to review ({open.length})</h2>
          <p className="muted">Compare the photos, model numbers and dates in the official notice with your item, then mark it.</p>
          {open.map((m) => (
            <RecallCard key={m.id} recall={m.recall} level={m.strength} reasons={m.reasons}>
              <form action={reviewMatchAction.bind(null, m.id)} className="flex gap-2">
                <SubmitButton name="decision" value="CONFIRMED" className="btn-danger py-1.5" pendingText="…">It&apos;s this recall</SubmitButton>
                <SubmitButton name="decision" value="DISMISSED" className="btn-secondary py-1.5" pendingText="…">Not my item</SubmitButton>
              </form>
            </RecallCard>
          ))}
        </section>
      )}

      {confirmed.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-red-ink">Confirmed recalls ({confirmed.length})</h2>
          <p className="muted">Don&apos;t sell this item unless the official remedy has been applied. Follow the remedy in the notice.</p>
          {confirmed.map((m) => (
            <RecallCard key={m.id} recall={m.recall} level={m.strength}>
              <form action={reviewMatchAction.bind(null, m.id)}>
                <SubmitButton name="decision" value="NEW" className="btn-secondary py-1.5" pendingText="…">Undo</SubmitButton>
              </form>
            </RecallCard>
          ))}
        </section>
      )}

      {item.matches.length === 0 && (
        <div className="card muted">No matching recalls found. We re-check this item against new recalls every day.</div>
      )}

      {dismissed.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer font-semibold">Marked &quot;not my item&quot; ({dismissed.length})</summary>
          <ul className="mt-3 space-y-2 text-sm">
            {dismissed.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2">
                <Link href={`/recalls/${m.recall.id}`}>{m.recall.title}</Link>
                <form action={reviewMatchAction.bind(null, m.id)}>
                  <SubmitButton name="decision" value="NEW" className="text-xs underline" pendingText="…">Undo</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}

      {item.checks.length > 0 && (
        <section className="card">
          <h2 className="text-lg font-bold">Check log for this item</h2>
          <ul className="mt-2 text-sm text-gray-700">
            {item.checks.map((c) => (
              <li key={c.id}>
                {c.createdAt.toISOString().replace("T", " ").slice(0, 16)} UTC: {c.strongCount} strong, {c.possibleCount} possible
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
