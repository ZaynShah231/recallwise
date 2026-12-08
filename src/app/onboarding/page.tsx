import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { PreferencesFields } from "@/components/PreferencesFields";
import { SubmitButton } from "@/components/SubmitButton";
import { completeOnboardingAction } from "@/actions/account";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Set up your account", robots: { index: false } };

export default async function OnboardingPage() {
  const user = await requireUser("/onboarding");
  return (
    <main className="container-page max-w-2xl py-10">
      <Logo href="/dashboard" />
      <div className="card mt-6">
        <p className="text-sm font-semibold text-forest-700">Step 1 of 1 · takes 30 seconds</p>
        <h1 className="mt-1 text-2xl font-bold">What do you sell?</h1>
        <p className="mt-2 muted leading-6">
          We use this to pick the new recalls in your weekly digest. Your watched items are always checked against every recall,
          whatever you choose here.
        </p>
        <form action={completeOnboardingAction} className="mt-6 space-y-6">
          <PreferencesFields user={user} />
          <SubmitButton pendingText="Saving…" className="btn-primary w-full sm:w-auto">Save and go to my dashboard</SubmitButton>
        </form>
      </div>
    </main>
  );
}
