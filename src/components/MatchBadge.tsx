export function MatchBadge({ level }: { level: "STRONG" | "POSSIBLE" | "BRAND_ONLY" | string }) {
  if (level === "STRONG")
    return <span className="rounded-full bg-red-soft px-2.5 py-0.5 text-xs font-semibold text-red-ink">Strong match</span>;
  if (level === "POSSIBLE")
    return <span className="rounded-full bg-amber-soft px-2.5 py-0.5 text-xs font-semibold text-amber-ink">Possible match</span>;
  return <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">Same brand</span>;
}

export function SourceBadge({ source }: { source: string }) {
  const label = source === "CPSC" ? "CPSC · consumer products" : source === "NHTSA" ? "NHTSA · car seats" : "FDA · food";
  return <span className="rounded-full border border-line px-2 py-0.5 text-xs text-gray-600">{label}</span>;
}
