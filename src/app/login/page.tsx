import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingShell } from "@/components/MarketingShell";
import { getCurrentUser } from "@/lib/auth";
import { safeRedirectPath } from "@/lib/links";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeRedirectPath(sp.next, "");
  if (await getCurrentUser()) redirect(next || "/dashboard");
  const signup = sp.mode === "signup";
  return (
    <MarketingShell>
      <div className="container-page flex justify-center py-14">
        <div className="card w-full max-w-md">
          <h1 className="text-2xl font-bold">{signup ? "Create your free account" : "Sign in"}</h1>
          <p className="mt-2 mb-6 muted">
            {signup ? "Enter your email and we'll send you a link to get started." : "Enter your email and we'll send you a sign-in link."}
          </p>
          {sp.error === "expired" && (
            <p className="mb-4 rounded-lg bg-amber-soft p-3 text-sm text-amber-ink" role="alert">
              That sign-in link has expired or was already used. Request a new one below.
            </p>
          )}
          <LoginForm next={next} />
        </div>
      </div>
    </MarketingShell>
  );
}
