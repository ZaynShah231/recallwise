import { Resend } from "resend";
import { db } from "./db";
import { APP_NAME, isProduction } from "./config";

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  kind: "login" | "alert" | "digest" | "welcome";
  userId?: string | null;
  /** If set, the same key is never sent twice (protects against a job running twice). */
  dedupeKey?: string;
  unsubscribeUrl?: string;
};

/** EmailLog status for emails written to the log because Resend isn't set up yet. */
export const LOGGED_STATUS = "logged (Resend not set up)";

export type SendResult = { sent: boolean; skipped?: "duplicate"; error?: string };

function fromAddress(): string {
  return process.env.EMAIL_FROM || `${APP_NAME} <onboarding@resend.dev>`;
}

export async function sendEmail(email: OutgoingEmail): Promise<SendResult> {
  let logId: string;
  try {
    const log = await db.emailLog.create({
      data: {
        to: email.to,
        kind: email.kind,
        subject: email.subject,
        userId: email.userId ?? null,
        dedupeKey: email.dedupeKey ?? null,
        status: "pending",
        devBody: isProduction() ? null : email.text,
      },
    });
    logId = log.id;
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { sent: false, skipped: "duplicate" };
    throw e;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !process.env.EMAIL_FROM) {
    // Resend isn't set up yet (it needs both the key and a sender on your own domain).
    // Write the email to the server log instead: the terminal locally, Vercel's
    // Runtime Logs when deployed. Nothing is sent.
    console.log(
      `\n--- EMAIL NOT SENT (Resend not set up yet) to ${email.to}: ${email.subject}\n${email.text}\n---\n`,
    );
    await db.emailLog.update({ where: { id: logId }, data: { status: LOGGED_STATUS } });
    return { sent: true };
  }

  try {
    const resend = new Resend(apiKey);
    const headers: Record<string, string> = {};
    if (email.unsubscribeUrl) {
      // One-click unsubscribe (RFC 8058) posts to the API route; the footer link opens a page.
      headers["List-Unsubscribe"] = `<${email.unsubscribeUrl.replace("/unsubscribe?", "/api/unsubscribe?")}>`;
      headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
    }
    const { data, error } = await resend.emails.send({
      from: fromAddress(),
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      headers,
    });
    if (error) throw new Error(error.message);
    await db.emailLog.update({ where: { id: logId }, data: { status: "sent", providerId: data?.id ?? null } });
    return { sent: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await db.emailLog.update({ where: { id: logId }, data: { status: `failed: ${message.slice(0, 200)}` } });
    console.error("Email send failed", message);
    return { sent: false, error: message };
  }
}
