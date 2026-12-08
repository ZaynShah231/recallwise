import type { Metadata } from "next";
import { MarketingShell } from "@/components/MarketingShell";
import { APP_NAME, LEGAL_JURISDICTION, LEGAL_NAME, SUPPORT_EMAIL } from "@/lib/config";

export const metadata: Metadata = { title: "Terms of service", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <MarketingShell>
      <article className="container-page prose-page max-w-3xl py-10">
        <h1 className="text-3xl font-bold">Terms of service</h1>
        <p className="text-sm text-gray-500">Last updated: 8 December 2026</p>
        <p>These terms are an agreement between you and {LEGAL_NAME} for using {APP_NAME}. By creating an account or using the site, you agree to them.</p>

        <h2>What {APP_NAME} does, and doesn&apos;t do</h2>
        <p>
          {APP_NAME} compares the details you enter with recall data published by U.S. government agencies (the CPSC, NHTSA and FDA)
          and shows <strong>possible matches</strong>. It is an information tool.
        </p>
        <ul>
          <li><strong>It is not a safety guarantee.</strong> &quot;No match found&quot; does not mean an item is safe or has never been recalled. Government data can be incomplete, delayed or vague, and our matching can miss recalls or show matches that don&apos;t apply to your item.</li>
          <li><strong>It is not legal advice.</strong> You are responsible for deciding what you sell and for following the laws and marketplace rules that apply to you.</li>
          <li><strong>Always confirm with the official notice</strong> before acting on a result.</li>
          <li>{APP_NAME} is independent and is not affiliated with or endorsed by any government agency or marketplace.</li>
        </ul>

        <h2>Your account</h2>
        <p>Keep access to your email secure, because sign-in links are sent there. Use the service lawfully, and don&apos;t try to disrupt it, scrape it in bulk, or get around plan limits.</p>

        <h2>Plans and payment</h2>
        <ul>
          <li>Paid plans renew monthly until you cancel. You can cancel any time from the Plan page; you keep paid features until the end of the period you paid for.</li>
          <li>Payments are processed by Stripe. Prices are shown before you pay and may change with at least 30 days&apos; notice by email.</li>
          <li>If you downgrade, items over your new limit stay saved, but you can&apos;t add more until you&apos;re under the limit.</li>
        </ul>

        <h2>Availability</h2>
        <p>We work to keep {APP_NAME} running and the recall data updated daily, but we can&apos;t promise it will always be available or error-free. Alerts depend on email delivery, which we don&apos;t fully control.</p>

        <h2>Limitation of liability</h2>
        <p>
          To the fullest extent the law allows, {APP_NAME} is provided &quot;as is&quot;, and {LEGAL_NAME} is not liable for indirect or
          consequential losses, or for losses arising from relying on recall results. Our total liability for any claim is limited to the
          amount you paid us in the 12 months before the claim. Nothing in these terms limits rights you have under consumer-protection
          laws that can&apos;t be waived.
        </p>

        <h2>Ending the agreement</h2>
        <p>You can delete your account at any time in Settings. We may suspend accounts that break these terms.</p>

        <h2>Governing law</h2>
        <p>These terms are governed by the laws of {LEGAL_JURISDICTION}.</p>

        <h2>Contact</h2>
        <p>Questions? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
      </article>
    </MarketingShell>
  );
}
