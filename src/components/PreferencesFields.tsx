import type { User } from "@/generated/prisma/client";
import { CATEGORIES } from "@/lib/categories";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function PreferencesFields({ user }: { user: User }) {
  const selected = new Set(user.onboardedAt ? user.categories : ["baby", "toys", "car_seats"]);
  return (
    <>
      <fieldset>
        <legend className="label">Categories you sell</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {CATEGORIES.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-white p-3 hover:bg-forest-50">
              <input type="checkbox" name="categories" value={c.id} defaultChecked={selected.has(c.id)} className="mt-1 h-4 w-4 accent-forest-700" />
              <span>
                <span className="block text-sm font-medium">{c.label}</span>
                <span className="block text-xs text-gray-500">{c.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="label">Emails</legend>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="alertsEnabled" defaultChecked={user.alertsEnabled} className="mt-1 h-4 w-4 accent-forest-700" />
          <span className="text-sm">
            <strong>Recall alerts</strong>: email me when a new recall may match an item I&apos;m watching. <span className="text-gray-500">(recommended)</span>
          </span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="digestEnabled" defaultChecked={user.digestEnabled} className="mt-1 h-4 w-4 accent-forest-700" />
          <span className="text-sm">
            <strong>Weekly digest</strong>: new recalls in my categories, plus any matches I haven&apos;t reviewed.
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-2 pl-7 text-sm">
          <label htmlFor="digestDay">Send my digest on</label>
          <select id="digestDay" name="digestDay" defaultValue={String(user.digestDay)} className="input w-auto py-1.5">
            {DAYS.map((d, i) => (
              <option key={d} value={i}>{d}</option>
            ))}
          </select>
        </div>
      </fieldset>
    </>
  );
}
