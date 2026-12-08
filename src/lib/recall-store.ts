import { db } from "./db";
import { compact, normalize } from "./text";
import type { RecallInput } from "./sources/types";
import type { RecallSource } from "@/generated/prisma/enums";

export function searchFields(r: Pick<RecallInput, "title" | "products" | "firms" | "description" | "upcs">) {
  const text = [r.title, r.products, r.firms, r.description].join(" ");
  return {
    searchText: ` ${normalize(text)} `,
    searchCompact: compact(text) + " " + r.upcs.map((u) => u.replace(/\D/g, "")).join(" "),
  };
}

/**
 * Save recalls. New ones are inserted; existing ones are updated only if their text changed.
 * Returns the ids of recalls that were newly added.
 */
export async function saveRecalls(source: RecallSource, recalls: RecallInput[]): Promise<{ added: string[]; updated: number }> {
  // De-duplicate by sourceId (APIs sometimes repeat a record).
  const unique = Array.from(new Map(recalls.map((r) => [r.sourceId, r])).values());
  const added: string[] = [];
  let updated = 0;
  const CHUNK = 500;
  for (let i = 0; i < unique.length; i += CHUNK) {
    const chunk = unique.slice(i, i + CHUNK);
    const existing = await db.recall.findMany({
      where: { source, sourceId: { in: chunk.map((r) => r.sourceId) } },
      select: { id: true, sourceId: true, title: true, description: true, remedy: true, products: true },
    });
    const bySourceId = new Map(existing.map((e) => [e.sourceId, e]));
    const toCreate = chunk.filter((r) => !bySourceId.has(r.sourceId));
    if (toCreate.length) {
      await db.recall.createMany({
        data: toCreate.map((r) => ({ ...r, ...searchFields(r) })),
        skipDuplicates: true,
      });
      const created = await db.recall.findMany({
        where: { source, sourceId: { in: toCreate.map((r) => r.sourceId) } },
        select: { id: true },
      });
      added.push(...created.map((c) => c.id));
    }
    for (const r of chunk) {
      const e = bySourceId.get(r.sourceId);
      if (!e) continue;
      if (e.title !== r.title || e.description !== r.description || e.remedy !== r.remedy || e.products !== r.products) {
        await db.recall.update({ where: { id: e.id }, data: { ...r, ...searchFields(r) } });
        updated++;
      }
    }
  }
  return { added, updated };
}
