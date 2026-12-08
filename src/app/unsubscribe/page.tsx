import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MarketingShell } from "@/components/MarketingShell";
import { SubmitButton } from "@/components/SubmitButton";
import { applyUnsubscribe } from "@/lib/unsubscribe";

export const metadata: Metadata = { title: "Email preferences", robots: { index: false } };

async function unsubscribe(formData: FormData) {
  "use server";
  const u = String(formData.get("u") || "");
  const w = String(formData.get("w") || "");
  const s = String(formData.get("s") || "");
  const ok = await applyUnsubscribe(u, w, s);
  redirect(`/unsubscribe?done=${ok ? w : "error"}`);
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ u?: string; w?: string; s?: string; done?: string }> }) {
  const sp = await searchParams;
  const what = sp.w === "alerts" ? "recall alert emails" : "the weekly digest";
  return (
    <MarketingShell>
      <div className="container-page flex justify-center py-14">
        <div className="card w-full max-w-md space-y-4 text-center">
          {sp.done === "error" ? (
            <p>That link isn&apos;t valid any more. You can change emails in <Link href="/settings">Settings</Link>.</p>
          ) : sp.done ? (
            <>
              <h1 className="text-xl font-bold">Done</h1>
              <p className="muted">You won&apos;t receive {sp.done === "alerts" ? "recall alert emails" : "the weekly digest"} any more. You can turn it back on in <Link href="/settings">Settings</Link>.</p>
            </>
          ) : (
            <form action={unsubscribe} className="space-y-4">
              <h1 className="text-xl font-bold">Stop {what}?</h1>
              <input type="hidden" name="u" value={sp.u || ""} />
              <input type="hidden" name="w" value={sp.w || ""} />
              <input type="hidden" name="s" value={sp.s || ""} />
              <SubmitButton pendingText="Saving…">Yes, stop these emails</SubmitButton>
            </form>
          )}
        </div>
      </div>
    </MarketingShell>
  );
}
