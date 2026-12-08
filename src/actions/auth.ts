"use server";
import { redirect } from "next/navigation";
import { consumeLoginToken, createSession, destroySession, requestLoginLink } from "@/lib/auth";
import { safeRedirectPath } from "@/lib/links";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string; email?: string };

export async function requestLoginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") || "");
  const next = safeRedirectPath(String(formData.get("next") || ""), "");
  const res = await requestLoginLink(email, next || undefined);
  if (!res.ok) return { status: "error", message: res.error, email };
  return { status: "sent", email };
}

export async function verifyLoginAction(formData: FormData) {
  const token = String(formData.get("token") || "");
  const next = safeRedirectPath(String(formData.get("next") || ""), "/dashboard");
  const result = await consumeLoginToken(token);
  if (!result) redirect("/login?error=expired");
  await createSession(result.user.id);
  redirect(result.user.onboardedAt ? next : "/onboarding");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
