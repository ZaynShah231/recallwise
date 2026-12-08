import type { Metadata } from "next";
import Link from "next/link";
import { requireOnboardedUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Check log", robots: { index: false } };

export default async function HistoryPage() {
  const user = await requireOnboardedUser("/history");
  const checks = await db.check.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Check log</h1>
          <p className="muted">A dated record of every check you ran and what it found. Keep it as proof that you checked.</p>
        </div>
        <a href="/api/export/checks" className="btn-secondary no-underline">Download CSV</a>
      </div>
      <section className="card overflow-x-auto">
        {checks.length === 0 ? (
          <p className="muted">No checks yet. <Link href="/dashboard#check">Run your first check</Link>.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-gray-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Date (UTC)</th>
                <th className="py-2 pr-3 font-medium">Searched for</th>
                <th className="py-2 pr-3 font-medium">Result</th>
                <th className="py-2 font-medium">Recalls shown</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {checks.map((c) => (
                <tr key={c.id}>
                  <td className="whitespace-nowrap py-2 pr-3">{c.createdAt.toISOString().replace("T", " ").slice(0, 16)}</td>
                  <td className="py-2 pr-3">{[c.brand, c.model, c.name, c.upc && `UPC ${c.upc}`].filter(Boolean).join(" · ")}</td>
                  <td className="py-2 pr-3">
                    {c.strongCount + c.possibleCount === 0 ? "No match found" : `${c.strongCount} strong, ${c.possibleCount} possible`}
                  </td>
                  <td className="py-2 text-xs text-gray-500">{c.resultRefs.slice(0, 4).join(", ")}{c.resultRefs.length > 4 ? "…" : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
