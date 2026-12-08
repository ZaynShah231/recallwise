"use client";
import { useActionState } from "react";
import { requestLoginAction, type LoginState } from "@/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<LoginState, FormData>(requestLoginAction, { status: "idle" });
  if (state.status === "sent") {
    return (
      <div className="rounded-lg bg-forest-50 p-4 leading-7" role="status" data-testid="login-sent">
        <p className="font-semibold">Check your email</p>
        <p className="muted">
          We sent a sign-in link to <strong>{state.email}</strong>. It works once and expires in 15 minutes. If you don&apos;t see it,
          check your spam folder.
        </p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next || ""} />
      <div>
        <label className="label" htmlFor="email">Email address</label>
        <input className="input" id="email" name="email" type="email" required autoComplete="email" defaultValue={state.email} placeholder="you@example.com" />
      </div>
      {state.status === "error" && <p className="text-sm text-red-ink" role="alert">{state.message}</p>}
      <SubmitButton pendingText="Sending link…" className="btn-primary w-full">Email me a sign-in link</SubmitButton>
      <p className="text-xs leading-5 text-gray-500">
        No password needed. By continuing you agree to the <a href="/terms" className="underline">terms</a> and{" "}
        <a href="/privacy" className="underline">privacy policy</a>.
      </p>
    </form>
  );
}
