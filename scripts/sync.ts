// Usage: npm run sync          (incremental, or full on first run)
//        npm run sync -- --full (re-import everything)
//        npm run daily          (sync + match + alerts + digests, same as the daily cron)
import "dotenv/config";
import { syncAll, syncSource, SOURCES } from "../src/lib/sync";
import { runDailyJob } from "../src/lib/jobs";

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--daily")) {
    console.log(JSON.stringify(await runDailyJob(), null, 2));
  } else if (args.includes("--full")) {
    for (const s of SOURCES) {
      const r = await syncSource(s, undefined, { forceFull: true });
      console.log(s, r.mode, "added", r.added.length, "updated", r.updated, r.error ?? "");
    }
  } else {
    for (const r of await syncAll()) console.log(r.source, r.mode, "added", r.added.length, "updated", r.updated, r.error ?? "");
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
