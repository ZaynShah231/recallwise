import Link from "next/link";
import type { Recall } from "@/generated/prisma/client";
import { categoryLabel } from "@/lib/categories";
import { truncate } from "@/lib/text";
import { MatchBadge, SourceBadge } from "./MatchBadge";

export function RecallCard({
  recall,
  level,
  reasons,
  children,
}: {
  recall: Recall;
  level?: string;
  reasons?: string[];
  children?: React.ReactNode;
}) {
  return (
    <article className="card space-y-3" data-testid="recall-card">
      <div className="flex flex-wrap items-center gap-2">
        {level && <MatchBadge level={level} />}
        <SourceBadge source={recall.source} />
        <span className="text-xs text-gray-500">
          Recalled {recall.recallDate.toISOString().slice(0, 10)} · {categoryLabel(recall.category)}
        </span>
      </div>
      <h3 className="text-base font-semibold leading-6">
        <Link href={`/recalls/${recall.id}`} className="no-underline hover:underline">
          {recall.title}
        </Link>
      </h3>
      {recall.hazard && <p className="text-sm text-gray-700"><strong>Hazard:</strong> {truncate(recall.hazard, 280)}</p>}
      {reasons && reasons.length > 0 && (
        <ul className="list-disc pl-5 text-sm text-gray-600">
          {reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link href={`/recalls/${recall.id}`} className="font-semibold text-forest-700">Details & remedy</Link>
        {recall.url && (
          <a href={recall.url} target="_blank" rel="noopener noreferrer" className="text-forest-700">
            Official notice ↗
          </a>
        )}
        {children}
      </div>
    </article>
  );
}
