import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingShell } from "@/components/MarketingShell";
import { GUIDES, getGuide } from "@/content/guides";
import { APP_NAME } from "@/lib/config";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { type: "article", title: g.title, description: g.description },
  };
}

export default async function GuidePage({ params }: Props) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    dateModified: g.updated,
    publisher: { "@type": "Organization", name: APP_NAME },
  };
  return (
    <MarketingShell>
      <article className="container-page max-w-3xl py-10">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <Link href="/guides" className="text-sm text-forest-700">← All guides</Link>
        <h1 className="mt-3 text-3xl font-bold leading-tight">{g.title}</h1>
        <p className="mt-2 text-sm text-gray-500">Updated {g.updated}</p>
        <div className="prose-page mt-6">{g.body}</div>
        <div className="card mt-10 flex flex-wrap items-center justify-between gap-4">
          <p className="font-semibold">Check an item against CPSC, NHTSA and FDA recalls now: free, no sign-up.</p>
          <Link href="/check" className="btn-primary no-underline">Free recall check</Link>
        </div>
      </article>
    </MarketingShell>
  );
}
