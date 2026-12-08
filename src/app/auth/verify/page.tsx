import type { Metadata } from "next";
import { MarketingShell } from "@/components/MarketingShell";
import { SubmitButton } from "@/components/SubmitButton";
import { verifyLoginAction } from "@/actions/auth";

export const metadata: Metadata = { title: "Confirm sign-in", robots: { index: false } };

// The link in the email opens this page. Signing in needs one click on the button,
// so email security scanners that "pre-open" links can't use up the link.
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string; next?: string }> }) {
  const { token = "", next = "" } = await searchParams;
  return (
    <MarketingShell>
      <div className="container-page flex justify-center py-14">
        <form action={verifyLoginAction} className="card w-full max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-bold">Finish signing in</h1>
          <p className="muted">Click the button to continue.</p>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="next" value={next} />
          <SubmitButton pendingText="Signing in…" className="btn-primary w-full">Continue</SubmitButton>
        </form>
      </div>
    </MarketingShell>
  );
}
