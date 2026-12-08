import type { Metadata } from "next";
import { SubmitButton } from "@/components/SubmitButton";
import { runDailyJobAction } from "@/actions/admin";
import { requireAdmin } from "@/lib/auth";
import { getAdminMetrics } from "@/lib/metrics";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
// The "Run daily job now" button can do the first full data load, which takes a minute or two.
export const maxDuration = 300;

const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);

export default async function AdminPage() {
  await requireAdmin();
  const m = await getAdminMetrics();
  const maxDay = Math.max(1, ...m.signupsPerDay.map((d) => d.count));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Admin</h1>
          <p className="muted">Real numbers from this app&apos;s database. &quot;Active&quot; = visited, checked, added an item, reviewed a match or clicked an email link.</p>
        </div>
        <form action={runDailyJobAction}>
          <SubmitButton className="btn-secondary" pendingText="Running (can take a minute)…">Run daily job now</SubmitButton>
        </form>
      </div>

      <section aria-labelledby="growth">
        <h2 id="growth" className="mb-3 text-lg font-bold">Growth & activity</h2>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Tile label="Total users" value={m.totalUsers} />
          <Tile label="Sign-ups, 7 days" value={m.signups7} />
          <Tile label="Sign-ups, 30 days" value={m.signups30} />
          <Tile label="Daily active" value={m.dau} />
          <Tile label="Weekly active" value={m.wau} />
          <Tile label="Monthly active" value={m.mau} />
        </div>
      </section>

      <section aria-labelledby="retention" className="card">
        <h2 id="retention" className="text-lg font-bold">Retention</h2>
        <p className="muted">Of users who signed up at least N days ago (last 90 days), the share who came back on day N or later.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {m.retention.map((r) => (
            <div key={r.day} className="rounded-xl border border-line p-4">
              <div className="text-sm text-gray-600">Day {r.day} retention</div>
              <div className="text-3xl font-bold">{pct(r.rate)}</div>
              <div className="text-xs text-gray-500">{r.returned} of {r.eligible} eligible users</div>
            </div>
          ))}
        </div>
        <h3 className="mt-6 mb-2 font-semibold">Weekly cohorts</h3>
        <p className="muted mb-3">Share of each sign-up week active in week 1–4 after joining. Blank = not enough time has passed.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-gray-500">
              <tr>
                <th className="py-1 pr-3 text-left font-medium">Week of</th>
                <th className="py-1 pr-3 text-right font-medium">Users</th>
                {[1, 2, 3, 4].map((w) => (
                  <th key={w} className="px-1 py-1 text-center font-medium">Week {w}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {m.cohorts.map((c) => (
                <tr key={c.weekStart}>
                  <td className="py-1 pr-3">{c.weekStart}</td>
                  <td className="py-1 pr-3 text-right tabular-nums">{c.size}</td>
                  {c.weeks.map((v, i) => (
                    <td key={i} className="px-1 py-1">
                      <div
                        className="rounded px-2 py-1 text-center tabular-nums"
                        style={v === null ? undefined : { background: `rgba(20, 83, 45, ${0.08 + v * 0.8})`, color: v > 0.45 ? "#fff" : "#1c2b26" }}
                        title={v === null ? "Not enough time yet" : `${pct(v)} of ${c.size} users active in week ${i + 1}`}
                      >
                        {v === null ? "" : pct(v)}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="signups" className="card">
        <h2 id="signups" className="text-lg font-bold">Sign-ups per day (last 30 days)</h2>
        <div className="mt-4 flex h-40 items-end gap-[2px] border-b border-line" role="img" aria-label={`Sign-ups per day, last 30 days. Total ${m.signups30}.`}>
          {m.signupsPerDay.map((d) => (
            <div key={d.date} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full rounded-t-[4px] bg-forest-700 group-hover:bg-forest-900"
                style={{ height: d.count ? `${Math.max(4, (d.count / maxDay) * 100)}%` : "0" }}
              />
              <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs text-white group-hover:block">
                {d.date}: {d.count}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-gray-500">
          <span>{m.signupsPerDay[0].date}</span>
          <span>max {maxDay}/day</span>
          <span>{m.signupsPerDay[m.signupsPerDay.length - 1].date}</span>
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-gray-600">Show as table</summary>
          <table className="mt-2 text-sm">
            <tbody>
              {m.signupsPerDay.filter((d) => d.count > 0).map((d) => (
                <tr key={d.date}><td className="pr-4">{d.date}</td><td className="tabular-nums">{d.count}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section aria-labelledby="usage">
        <h2 id="usage" className="mb-3 text-lg font-bold">Usage & email</h2>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Tile label="Finished onboarding" value={m.onboarded} />
          <Tile label="Checks, 7 days" value={m.checks7} />
          <Tile label="Checks, 30 days" value={m.checks30} />
          <Tile label="Public checks, 30 days" value={m.publicChecks30} />
          <Tile label="Items watched" value={m.itemsWatched} />
          <Tile label="Matches awaiting review" value={m.matchesOpen} />
          <Tile label="Alert emails, 30 days" value={m.alertEmails30} />
          <Tile label="Digest emails, 30 days" value={m.digestEmails30} />
          <Tile label="Email link clicks, 30 days" value={m.emailClicks30} />
          <Tile label="Free users" value={m.plans.FREE ?? 0} />
          <Tile label="Seller (paid)" value={m.plans.SELLER ?? 0} />
          <Tile label="Shop (paid)" value={m.plans.SHOP ?? 0} />
        </div>
      </section>

      <section aria-labelledby="data" className="card">
        <h2 id="data" className="text-lg font-bold">Recall data</h2>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-gray-500"><tr><th className="py-1">Source</th><th className="py-1 text-right">Recalls</th><th className="py-1 text-right">Newest recall date</th></tr></thead>
          <tbody>
            {m.recallCounts.map((r) => (
              <tr key={r.source}><td className="py-1">{r.source}</td><td className="py-1 text-right tabular-nums">{r.count.toLocaleString("en-US")}</td><td className="py-1 text-right">{r.latest?.toISOString().slice(0, 10)}</td></tr>
            ))}
          </tbody>
        </table>
        <h3 className="mt-5 mb-2 font-semibold">Recent sync runs</h3>
        <ul className="space-y-1 text-sm">
          {m.lastSyncs.map((s) => (
            <li key={s.id} className={s.error ? "text-red-ink" : ""}>
              {s.startedAt.toISOString().replace("T", " ").slice(0, 16)} · {s.source} · {s.mode} · +{s.added} new, {s.updated} updated
              {s.error ? ` · ERROR: ${s.error}` : s.finishedAt ? "" : " · running"}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="text-xs text-gray-600">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
    </div>
  );
}
