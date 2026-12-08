import type { Metadata } from "next";
import { PreferencesFields } from "@/components/PreferencesFields";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteAccountAction, updateSettingsAction } from "@/actions/account";
import { requireOnboardedUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleteError?: string }> }) {
  const sp = await searchParams;
  const user = await requireOnboardedUser("/settings");
  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold">Settings</h1>
      {sp.saved && <p className="rounded-lg bg-forest-50 p-3 text-sm" role="status">Settings saved.</p>}
      <form action={updateSettingsAction} className="card space-y-6">
        <PreferencesFields user={user} />
        <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
      </form>

      <section className="card space-y-3">
        <h2 className="text-lg font-bold">Your data</h2>
        <p className="muted leading-6">
          Download your check log from the <a href="/history" className="text-forest-700">check log</a> page. Deleting your account
          permanently removes your email, items, matches, check log and usage history, and cancels any subscription.
        </p>
        <form action={deleteAccountAction} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="confirm">Type <strong>delete</strong> to confirm</label>
            <input id="confirm" name="confirm" className="input w-48" autoComplete="off" />
          </div>
          <SubmitButton className="btn-danger" pendingText="Deleting…">Delete my account</SubmitButton>
        </form>
        {sp.deleteError && <p className="text-sm text-red-ink">Type the word &quot;delete&quot; to confirm.</p>}
      </section>
    </div>
  );
}
