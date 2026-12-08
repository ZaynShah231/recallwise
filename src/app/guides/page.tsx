import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { GUIDES } from "@/content/guides";

export const metadata: Metadata = {
  title: "Recall guides for resellers",
  description: "Plain-English guides to product recalls for eBay, Poshmark and Marketplace sellers, thrift shops and consignment sales.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <MarketingShell>
      <div className="container-page max-w-3xl py-10">
        <h1 className="text-3xl font-bold">Guides for resellers</h1>
        <p className="mt-2 muted">Plain-English answers about recalls and reselling, with links to the official sources.</p>
        <div className="mt-8 space-y-4">
          {GUIDES.map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="card block no-underline hover:ring-2 hover:ring-forest-100">
              <h2 className="text-lg font-semibold">{g.title}</h2>
              <p className="mt-1 muted">{g.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </MarketingShell>
  );
}
