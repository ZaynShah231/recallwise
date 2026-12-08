import Link from "next/link";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="container-page grid gap-6 py-10 text-sm text-gray-600 sm:grid-cols-3">
        <div>
          <div className="font-semibold text-ink">{APP_NAME}</div>
          <p className="mt-2 leading-6">
            Recall data comes from the U.S. CPSC, NHTSA and FDA. {APP_NAME} is an independent tool and is not affiliated with or endorsed by any government agency.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/check">Free recall check</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/guides">Guides for resellers</Link>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms of service</Link>
          <a href={`mailto:${SUPPORT_EMAIL}`}>Contact</a>
        </div>
      </div>
    </footer>
  );
}
