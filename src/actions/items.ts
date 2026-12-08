"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/auth";
import { itemsFromCsv } from "@/lib/csv";
import { track } from "@/lib/events";
import { activeItemCount, addItem, saveMatches } from "@/lib/items";
import { planInfo } from "@/lib/plans";
import { searchRecalls } from "@/lib/search";

const field = (fd: FormData, k: string) => String(fd.get(k) || "");

export async function addItemAction(formData: FormData) {
  const user = await requireOnboardedUser("/items");
  const res = await addItem(
    user,
    { name: field(formData, "name"), brand: field(formData, "brand"), model: field(formData, "model"), upc: field(formData, "upc"), notes: field(formData, "notes") },
    { skipCheckLog: formData.get("fromCheck") === "1" },
  );
  if (!res.ok) redirect(`/items?error=${encodeURIComponent(res.error)}`);
  revalidatePath("/items");
  redirect(`/items/${res.itemId}?added=1`);
}

export type ImportState = { status: "idle" | "done" | "error"; message?: string };

export async function importCsvAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const user = await requireOnboardedUser("/items");
  const plan = planInfo(user.plan);
  if (!plan.csvImport) return { status: "error", message: "Spreadsheet import is part of the Seller and Shop plans." };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { status: "error", message: "Choose a .csv file first." };
  if (file.size > 2_000_000) return { status: "error", message: "That file is over 2 MB. Split it into smaller files." };
  const { items, errors } = itemsFromCsv(await file.text());
  if (!items.length) return { status: "error", message: errors[0] || "No items found in the file." };
  const room = plan.watchedItems - (await activeItemCount(user.id));
  if (room <= 0) return { status: "error", message: `Your plan can watch ${plan.watchedItems} items and it's full.` };
  const toAdd = items.slice(0, room);
  let matched = 0;
  for (const it of toAdd) {
    const created = await db.item.create({
      data: { userId: user.id, name: it.name.slice(0, 200), brand: it.brand.slice(0, 100), model: it.model.slice(0, 100), upc: it.upc.slice(0, 20), notes: it.notes.slice(0, 500), lastCheckedAt: new Date() },
    });
    const results = await searchRecalls(it);
    if ((await saveMatches(created.id, results, { notified: true })) > 0) matched++;
  }
  await track("items_imported", user.id, { count: toAdd.length, matched });
  revalidatePath("/items");
  const skipped = items.length - toAdd.length;
  return {
    status: "done",
    message: `Imported ${toAdd.length} item${toAdd.length === 1 ? "" : "s"}. ${matched} ha${matched === 1 ? "s" : "ve"} possible recall matches to review.${skipped ? ` ${skipped} skipped: plan limit reached.` : ""}${errors.length ? ` ${errors.length} row(s) skipped.` : ""}`,
  };
}

async function ownedItem(itemId: string) {
  const user = await requireOnboardedUser("/items");
  const item = await db.item.findFirst({ where: { id: itemId, userId: user.id } });
  if (!item) redirect("/items");
  return { user, item };
}

export async function setItemStatusAction(itemId: string, formData: FormData) {
  const { item } = await ownedItem(itemId);
  const status = field(formData, "status");
  if (!["ACTIVE", "SOLD", "ARCHIVED"].includes(status)) return;
  await db.item.update({ where: { id: item.id }, data: { status: status as "ACTIVE" | "SOLD" | "ARCHIVED" } });
  revalidatePath(`/items/${item.id}`);
  revalidatePath("/items");
}

export async function deleteItemAction(itemId: string) {
  const { item } = await ownedItem(itemId);
  await db.item.delete({ where: { id: item.id } });
  revalidatePath("/items");
  redirect("/items");
}

export async function reviewMatchAction(matchId: string, formData: FormData) {
  const user = await requireOnboardedUser("/items");
  const match = await db.match.findFirst({ where: { id: matchId, item: { userId: user.id } } });
  if (!match) return;
  const decision = field(formData, "decision");
  if (!["CONFIRMED", "DISMISSED", "NEW"].includes(decision)) return;
  await db.match.update({
    where: { id: match.id },
    data: { status: decision as "CONFIRMED" | "DISMISSED" | "NEW", reviewedAt: decision === "NEW" ? null : new Date() },
  });
  await track("match_reviewed", user.id, { decision });
  revalidatePath(`/items/${match.itemId}`);
  revalidatePath("/dashboard");
}
