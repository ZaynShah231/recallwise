import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";

export default function NotFound() {
  return (
    <MarketingShell>
      <div className="container-page py-20 text-center">
        <h1 className="text-3xl font-bold">Page not found</h1>
        <p className="mt-2 muted">That page doesn&apos;t exist or was moved.</p>
        <Link href="/" className="btn-primary mt-6 no-underline">Go home</Link>
      </div>
    </MarketingShell>
  );
}
