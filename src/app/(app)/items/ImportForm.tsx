"use client";
import { useActionState } from "react";
import { importCsvAction, type ImportState } from "@/actions/items";
import { SubmitButton } from "@/components/SubmitButton";

export function ImportForm({ allowed }: { allowed: boolean }) {
  const [state, action] = useActionState<ImportState, FormData>(importCsvAction, { status: "idle" });
  return (
    <form action={action} className="space-y-3">
      <p className="muted leading-6">
        Upload a .csv file with a header row. Columns we understand: <code>name</code>, <code>brand</code>, <code>model</code>,{" "}
        <code>upc</code>, <code>notes</code>. Most listing tools can export this.
      </p>
      <input type="file" name="file" accept=".csv,text/csv" className="block text-sm" disabled={!allowed} />
      {state.status !== "idle" && (
        <p className={`text-sm ${state.status === "error" ? "text-red-ink" : "text-forest-700"}`} role="status">{state.message}</p>
      )}
      <SubmitButton pendingText="Importing and checking…" className="btn-secondary">Import items</SubmitButton>
      {!allowed && <p className="text-xs text-gray-500">Spreadsheet import is included in the Seller and Shop plans.</p>}
    </form>
  );
}
