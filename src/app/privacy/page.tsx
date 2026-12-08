import type { Metadata } from "next";
import { MarketingShell } from "@/components/MarketingShell";
import { APP_NAME, LEGAL_ADDRESS, LEGAL_NAME, SUPPORT_EMAIL } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <MarketingShell>
      <article className="container-page prose-page max-w-3xl py-10">
        <h1 className="text-3xl font-bold">Privacy policy</h1>
        <p className="text-sm text-gray-500">Last updated: 8 December 2026</p>
        <p>
          {APP_NAME} is run by {LEGAL_NAME} ({LEGAL_ADDRESS}). This policy explains what we collect, why, and your choices. We collect
          as little as we need to run the service.
        </p>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Your email address</strong>, to sign you in and send the emails you chose (recall alerts and the weekly digest).</li>
          <li><strong>What you enter</strong>: item names, brands, model numbers, barcodes and notes, your check log, and your settings.</li>
          <li><strong>Usage events</strong>, such as &quot;ran a check&quot;, &quot;visited the dashboard&quot; or &quot;clicked a link in an email&quot;, with a timestamp. We use these to understand whether the product is useful (for example, how many people come back each week). We do not store your IP address or device fingerprint in our database.</li>
          <li><strong>Billing details</strong>, if you upgrade. Payments are handled by Stripe; we never see or store your card number. We keep your Stripe customer ID and subscription status.</li>
        </ul>
        <p>Checks on the public check page without an account are not linked to any person; we only count that a check happened.</p>
        <h2>Cookies</h2>
        <p>
          We use one essential cookie to keep you signed in. We don&apos;t use advertising cookies or third-party analytics trackers.
        </p>
        <h2>Who processes data for us</h2>
        <ul>
          <li><strong>Vercel</strong>: hosting (its servers may log IP addresses for security and operations).</li>
          <li><strong>Neon</strong>: database hosting.</li>
          <li><strong>Resend</strong>: sending emails.</li>
          <li><strong>Stripe</strong>: payments, only if you upgrade.</li>
        </ul>
        <p>We don&apos;t sell your personal information and we don&apos;t share it for advertising.</p>
        <h2>How long we keep it</h2>
        <p>
          We keep your account data until you delete your account. You can delete it at any time in <strong>Settings → Delete my
          account</strong>; this removes your email, items, matches, check log and usage events from our database. Records our payment
          provider must keep for tax and accounting are kept by them under their own policy.
        </p>
        <h2>Your rights</h2>
        <p>
          You can download your check log, change your email settings, and delete your account yourself. For any other request about
          your data (access, correction, or questions), email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. Depending on
          where you live, you may have extra rights under laws such as the GDPR or California&apos;s CCPA, and we&apos;ll honor them.
        </p>
        <h2>Children</h2>
        <p>{APP_NAME} is a tool for sellers and isn&apos;t directed at children under 16. We don&apos;t knowingly collect their data.</p>
        <h2>Changes</h2>
        <p>If we change this policy in a meaningful way, we&apos;ll update the date above and tell account holders by email.</p>
      </article>
    </MarketingShell>
  );
}
