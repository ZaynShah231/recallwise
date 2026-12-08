import { APP_NAME } from "./config";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type EmailParts = { subject: string; html: string; text: string };

function layout(title: string, bodyHtml: string, footerHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f6f5f1;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1c2b26">
<div style="max-width:560px;margin:0 auto;padding:24px">
<div style="font-weight:700;font-size:18px;color:#14532d;margin-bottom:16px">${esc(APP_NAME)}</div>
<div style="background:#fff;border-radius:12px;padding:24px;border:1px solid #e5e2d9">
<h1 style="font-size:20px;margin:0 0 12px">${esc(title)}</h1>
${bodyHtml}
</div>
<div style="font-size:12px;color:#6b7280;margin-top:16px;line-height:1.5">${footerHtml}</div>
</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="background:#14532d;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;display:inline-block;font-weight:600">${esc(label)}</a></p>`;

const DISCLAIMER =
  "Recall results are possible matches from official CPSC, NHTSA and FDA data. They are not a safety guarantee or legal advice: always confirm with the official notice.";

export function loginEmail(link: string): EmailParts {
  return {
    subject: `Your ${APP_NAME} sign-in link`,
    text: `Sign in to ${APP_NAME}:\n${link}\n\nThis link works once and expires in 15 minutes. If you didn't ask for it, you can ignore this email.`,
    html: layout(
      "Sign in",
      `<p>Click the button to sign in. The link works once and expires in 15 minutes.</p>${button(link, "Sign in to " + APP_NAME)}<p style="font-size:13px;color:#6b7280">If you didn't ask for this, you can ignore this email.</p>`,
      `You received this because someone entered this address on ${esc(APP_NAME)}.`,
    ),
  };
}

export type AlertLine = { itemName: string; recallTitle: string; strength: "STRONG" | "POSSIBLE"; itemUrl: string; recallUrl: string | null };

export function alertEmail(lines: AlertLine[], settingsUrl: string, unsubscribeUrl: string): EmailParts {
  const n = lines.length;
  const subject = n === 1 ? `Recall alert: "${lines[0].itemName}" may be recalled` : `Recall alert: ${n} of your items may be recalled`;
  const text =
    `New recalls may affect items you're watching:\n\n` +
    lines
      .map((l) => `• ${l.itemName} (${l.strength === "STRONG" ? "strong match" : "possible match"})\n  ${l.recallTitle}\n  Review: ${l.itemUrl}`)
      .join("\n\n") +
    `\n\nIf the item is listed for sale, consider pausing the listing until you've checked the official notice.\n\n${DISCLAIMER}\n\nTurn off alerts: ${unsubscribeUrl}`;
  const rows = lines
    .map(
      (l) => `<div style="border-top:1px solid #eee;padding:12px 0">
<div style="font-weight:600">${esc(l.itemName)} <span style="font-size:12px;padding:2px 8px;border-radius:999px;background:${l.strength === "STRONG" ? "#fee2e2;color:#991b1b" : "#fef3c7;color:#92400e"}">${l.strength === "STRONG" ? "Strong match" : "Possible match"}</span></div>
<div style="color:#374151;margin:4px 0">${esc(l.recallTitle)}</div>
<a href="${esc(l.itemUrl)}" style="color:#14532d;font-weight:600">Review this match →</a></div>`,
    )
    .join("");
  return {
    subject,
    text,
    html: layout(
      n === 1 ? "An item you're watching may be recalled" : `${n} items you're watching may be recalled`,
      `<p>New official recalls were published that look like items you're watching. If an item is listed for sale, consider pausing the listing until you've checked.</p>${rows}<p style="font-size:12px;color:#6b7280;margin-top:16px">${esc(DISCLAIMER)}</p>`,
      `<a href="${esc(settingsUrl)}" style="color:#6b7280">Email settings</a> · <a href="${esc(unsubscribeUrl)}" style="color:#6b7280">Turn off recall alerts</a>`,
    ),
  };
}

export type DigestData = {
  weekLabel: string;
  openMatches: { itemName: string; recallTitle: string; url: string }[];
  newRecalls: { title: string; categoryLabel: string; url: string }[];
  categoriesLabel: string;
  watchedCount: number;
  checksThisWeek: number;
  dashboardUrl: string;
  checkUrl: string;
  settingsUrl: string;
  unsubscribeUrl: string;
};

export function digestEmail(d: DigestData): EmailParts {
  const subject =
    d.openMatches.length > 0
      ? `Your weekly recall digest: ${d.openMatches.length} match${d.openMatches.length === 1 ? "" : "es"} to review`
      : `Your weekly recall digest: ${d.newRecalls.length} new recall${d.newRecalls.length === 1 ? "" : "s"} in your categories`;
  const textParts = [
    `Week of ${d.weekLabel}`,
    d.openMatches.length
      ? `Matches waiting for your review:\n${d.openMatches.map((m) => `• ${m.itemName}: ${m.recallTitle}\n  ${m.url}`).join("\n")}`
      : `No open matches for your ${d.watchedCount} watched item${d.watchedCount === 1 ? "" : "s"}.`,
    d.newRecalls.length
      ? `New recalls this week in ${d.categoriesLabel}:\n${d.newRecalls.map((r) => `• [${r.categoryLabel}] ${r.title}\n  ${r.url}`).join("\n")}`
      : `No new recalls this week in ${d.categoriesLabel}.`,
    `You ran ${d.checksThisWeek} check${d.checksThisWeek === 1 ? "" : "s"} this week. Check your next item: ${d.checkUrl}`,
    DISCLAIMER,
    `Stop the weekly digest: ${d.unsubscribeUrl}`,
  ];
  const matchesHtml = d.openMatches.length
    ? `<h2 style="font-size:16px;margin:16px 0 8px">Matches waiting for your review</h2>${d.openMatches
        .map((m) => `<div style="padding:6px 0"><a href="${esc(m.url)}" style="color:#14532d;font-weight:600">${esc(m.itemName)}</a><br><span style="color:#374151;font-size:14px">${esc(m.recallTitle)}</span></div>`)
        .join("")}`
    : `<p>No open matches for your ${d.watchedCount} watched item${d.watchedCount === 1 ? "" : "s"}. Nice.</p>`;
  const recallsHtml = d.newRecalls.length
    ? `<h2 style="font-size:16px;margin:16px 0 8px">New recalls this week in ${esc(d.categoriesLabel)}</h2>${d.newRecalls
        .map((r) => `<div style="padding:6px 0"><span style="font-size:12px;color:#6b7280">${esc(r.categoryLabel)}</span><br><a href="${esc(r.url)}" style="color:#1c2b26">${esc(r.title)}</a></div>`)
        .join("")}`
    : `<p>No new recalls this week in ${esc(d.categoriesLabel)}.</p>`;
  return {
    subject,
    text: textParts.join("\n\n"),
    html: layout(
      `Your recall digest · week of ${d.weekLabel}`,
      `${matchesHtml}${recallsHtml}<p style="margin-top:16px">You ran <b>${d.checksThisWeek}</b> check${d.checksThisWeek === 1 ? "" : "s"} this week.</p>${button(d.checkUrl, "Check your next item")}<p style="font-size:12px;color:#6b7280">${esc(DISCLAIMER)}</p>`,
      `<a href="${esc(d.dashboardUrl)}" style="color:#6b7280">Dashboard</a> · <a href="${esc(d.settingsUrl)}" style="color:#6b7280">Email settings</a> · <a href="${esc(d.unsubscribeUrl)}" style="color:#6b7280">Stop weekly digest</a>`,
    ),
  };
}
