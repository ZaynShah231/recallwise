import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/SubmitButton";
import { addItemAction } from "@/actions/items";
import { requireOnboardedUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { planInfo } from "@/lib/plans";
import { ImportForm } from "./ImportForm";

export const metadata: Metadata = { title: "Watched items", robots: { index: false } };

const STATUS_LABEL = { ACTIVE: "Watching", SOLD: "Sold", ARCHIVED: "Archived" } as const;

export default async function ItemsPage({ searchParams }: { searchParams: Promise<{ error?: string; show?: string }> }) {
  const { error, show } = await searchParams;
  const user = await requireOnboardedUser("/items");
  const plan = planInfo(user.plan);
  const status = show === "sold" ? "SOLD" : show === "archived" ? "ARCHIVED" : "ACTIVE";
  const items = await db.item.findMany({
    where: { userId: user.id, status },
    orderBy: { createdAt: "desc" },
    include: { matches: { where: { status: { in: ["NEW", "CONFIRMED"] } }, select: { status: true, strength: true } } },
    take: 500,
  });
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Watched items</h1>
        <p className="muted">Every watched item is re-checked against new recalls each day.</p>
      </div>
      {error && <p className="rounded-lg bg-amber-soft p-3 text-sm text-amber-ink" role="alert">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 text-lg font-bold">Add an item</h2>
          <form action={addItemAction} className="grid gap-3 sm:grid-cols-2">
            <input className="input" name="brand" placeholder="Brand" aria-label="Brand" />
            <input className="input" name="model" placeholder="Model number" aria-label="Model number" />
            <input className="input" name="name" placeholder="What is it? (e.g. stroller)" aria-label="Item name" />
            <input className="input" name="upc" placeholder="Barcode (optional)" aria-label="Barcode" inputMode="numeric" />
            <input className="input sm:col-span-2" name="notes" placeholder="Notes, e.g. SKU or shelf (optional)" aria-label="Notes" />
            <div className="sm:col-span-2">
              <SubmitButton pendingText="Adding and checking…">Add and check</SubmitButton>
            </div>
          </form>
        </section>
        <section className="card">
          <h2 className="mb-3 text-lg font-bold">Import a spreadsheet</h2>
          <ImportForm allowed={plan.csvImport} />
        </section>
      </div>

      <section className="card">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          {(["", "sold", "archived"] as const).map((s) => (
            <Link
              key={s}
              href={s ? `/items?show=${s}` : "/items"}
              className={`rounded-full px-3 py-1 no-underline ${(show || "") === s ? "bg-forest-800 text-white" : "bg-forest-50"}`}
            >
              {s === "" ? "Watching" : s === "sold" ? "Sold" : "Archived"}
            </Link>
          ))}
        </div>
        {items.length === 0 ? (
          <p className="muted">No items here yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Item</th>
                  <th className="py-2 pr-3 font-medium">Model</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Recall matches</th>
                  <th className="py-2 font-medium">Last checked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((it) => {
                  const open = it.matches.filter((m) => m.status === "NEW").length;
                  const confirmed = it.matches.filter((m) => m.status === "CONFIRMED").length;
                  return (
                    <tr key={it.id}>
                      <td className="py-2 pr-3">
                        <Link href={`/items/${it.id}`} className="font-medium">{it.name}</Link>
                        {it.brand && <div className="text-xs text-gray-500">{it.brand}</div>}
                      </td>
                      <td className="py-2 pr-3">{it.model || "—"}</td>
                      <td className="py-2 pr-3">{STATUS_LABEL[it.status]}</td>
                      <td className="py-2 pr-3">
                        {confirmed > 0 && <span className="mr-2 rounded-full bg-red-soft px-2 py-0.5 text-xs font-semibold text-red-ink">{confirmed} confirmed</span>}
                        {open > 0 && <span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber-ink">{open} to review</span>}
                        {open + confirmed === 0 && <span className="text-gray-500">None</span>}
                      </td>
                      <td className="py-2 text-gray-500">{it.lastCheckedAt?.toISOString().slice(0, 10) ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
