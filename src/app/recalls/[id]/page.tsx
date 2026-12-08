import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingShell } from "@/components/MarketingShell";
import { Disclaimer } from "@/components/Disclaimer";
import { SourceBadge } from "@/components/MatchBadge";
import { categoryLabel } from "@/lib/categories";
import { db } from "@/lib/db";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const r = await db.recall.findUnique({ where: { id }, select: { title: true } });
  // Recall pages mirror government notices, so we keep them out of search results.
  return { title: r?.title ?? "Recall", robots: { index: false, follow: true } };
}

function Section({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return null;
  return (
    <section>
      <h2 className="mt-6 mb-2 text-lg font-semibold">{title}</h2>
      <p className="whitespace-pre-line leading-7 text-gray-800">{text}</p>
    </section>
  );
}

export default async function RecallPage({ params }: Props) {
  const { id } = await params;
  const r = await db.recall.findUnique({ where: { id } });
  if (!r) notFound();
  return (
    <MarketingShell>
      <article className="container-page max-w-3xl py-10">
        <Link href="/check" className="text-sm text-forest-700">← Back to recall check</Link>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <SourceBadge source={r.source} />
          <span className="text-sm text-gray-600">
            Recalled {r.recallDate.toISOString().slice(0, 10)} · {categoryLabel(r.category)}
            {r.recallNumber ? ` · Recall no. ${r.recallNumber}` : ""}
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">{r.title}</h1>
        {r.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.imageUrl} alt={`Photo from the official recall notice: ${r.title}`} className="mt-6 max-h-80 rounded-xl border border-line bg-white object-contain" />
        )}
        <Section title="Products" text={r.products} />
        <Section title="Description" text={r.description} />
        <Section title="Hazard" text={r.hazard} />
        <Section title="What to do (remedy)" text={r.remedy} />
        {r.firms && <Section title="Companies named in the notice" text={r.firms} />}
        <div className="mt-8 flex flex-wrap gap-3">
          {r.url && (
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="btn-primary no-underline">Read the official notice ↗</a>
          )}
          <Link href="/check" className="btn-secondary no-underline">Check another item</Link>
        </div>
        <div className="mt-8">
          <Disclaimer compact />
        </div>
      </article>
    </MarketingShell>
  );
}
