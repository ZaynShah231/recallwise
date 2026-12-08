export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`rounded-lg bg-forest-50 text-gray-700 ${compact ? "p-3 text-xs" : "p-4 text-sm"} leading-6`}>
      <strong>Please read:</strong> results are <em>possible matches</em> found by comparing your item to official recall notices from the CPSC, NHTSA and FDA. No result does not mean an item is safe: recall data can be incomplete, and a match may not apply to your exact unit. Always confirm with the official notice. This is not legal advice.
    </p>
  );
}
