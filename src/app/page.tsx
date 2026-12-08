import Link from "next/link";
import { MarketingShell } from "@/components/MarketingShell";
import { CheckForm } from "@/components/CheckForm";
import { APP_NAME } from "@/lib/config";

const faqs = [
  {
    q: "Is it really illegal to resell a recalled product?",
    a: (
      <>
        In the U.S., the Consumer Product Safety Commission says it is illegal to sell a recalled consumer product, and that this
        applies to resale stores and online resellers too (a recalled item can be sold once the official remedy has been applied).{" "}
        <a href="https://www.cpsc.gov/Business--Manufacturing/Business-Education/ResaleThrift-Stores-Information-Center/Resale-and-Thrift-Store-Frequently-Asked-Questions" target="_blank" rel="noopener noreferrer">
          Read the CPSC&apos;s resale FAQ
        </a>
        . {APP_NAME} is not legal advice.
      </>
    ),
  },
  {
    q: "Where does the recall data come from?",
    a: "Directly from official U.S. government data: the CPSC (toys, baby gear, electronics, furniture and other consumer products), NHTSA (child car seats and boosters) and the FDA (food and dietary supplements, last 5 years). It refreshes every day.",
  },
  {
    q: "If nothing is found, is my item safe?",
    a: "No tool can promise that. A clean result means we found no matching recall in official data for what you entered. Recall notices are sometimes vague, model numbers vary, and some products are never recalled despite problems. Check the item itself, too.",
  },
  {
    q: "What does \"watching\" an item do?",
    a: "We re-check every watched item against new recalls each day. If a new recall looks like it matches something you're selling, we email you so you can pause the listing and check.",
  },
  {
    q: "Do you connect to my eBay or Poshmark account?",
    a: "Not yet. You add items by typing, scanning a barcode, or uploading a spreadsheet. We never ask for marketplace passwords.",
  },
];

export default function Home() {
  return (
    <MarketingShell>
      <section className="border-b border-line bg-gradient-to-b from-forest-50 to-paper">
        <div className="container-page grid gap-10 py-14 sm:py-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="mb-3 inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold text-forest-700 ring-1 ring-line">
              For eBay, Poshmark, Mercari, Facebook Marketplace, thrift & consignment sellers
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Check for recalls before you list. <span className="text-forest-700">We keep watching after.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-gray-700">
              Look up any secondhand item in official CPSC, NHTSA car seat and FDA recall data in seconds. Save what you&apos;re selling, and
              we&apos;ll email you if a new recall matches it later.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/login?mode=signup" className="btn-primary px-5 py-3 text-base no-underline">Start free</Link>
              <Link href="/check" className="btn-secondary px-5 py-3 text-base no-underline">Try a check, no sign-up</Link>
            </div>
            <p className="mt-3 muted">Free plan: 20 checks a month and 10 watched items. No card needed.</p>
          </div>
          <div className="card shadow-sm">
            <h2 className="mb-4 text-lg font-bold">Quick recall check</h2>
            <CheckForm />
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="text-2xl font-bold">Why sellers check for recalls</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <div className="card">
            <h3 className="font-semibold">It&apos;s the law</h3>
            <p className="mt-2 muted leading-6">
              The CPSC says selling a recalled product is illegal, including for resellers and thrift stores. It asks sellers to check its recall list before listing.
            </p>
          </div>
          <div className="card">
            <h3 className="font-semibold">Checking by hand is slow</h3>
            <p className="mt-2 muted leading-6">
              Consumer products, car seats and food are recalled by three different agencies with three different websites. One search here covers all three.
            </p>
          </div>
          <div className="card">
            <h3 className="font-semibold">Recalls happen after you list</h3>
            <p className="mt-2 muted leading-6">
              An item that was fine when you listed it can be recalled next month. Watched items are re-checked every day, and you get an email if something changes.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="container-page py-14">
          <h2 className="text-2xl font-bold">How it works</h2>
          <ol className="mt-6 grid gap-5 sm:grid-cols-3">
            {[
              ["Check", "Enter the brand and model number, scan the barcode, or upload a spreadsheet of your inventory."],
              ["Review", "See possible matches with the hazard, the official remedy and a link to the government notice. Mark each one as confirmed or not a match."],
              ["Watch", "Save the item. We re-check it daily against new recalls and send a short weekly digest of new recalls in the categories you sell."],
            ].map(([title, body], i) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-800 font-bold text-white">{i + 1}</span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 muted leading-6">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8 muted">
            Every check is saved to your <strong>check log</strong> with the date and what was found, and you can download it as a spreadsheet.
          </p>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="text-2xl font-bold">Questions</h2>
        <div className="mt-6 space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="card group">
              <summary className="cursor-pointer list-none font-semibold">
                <span className="mr-2 inline-block text-forest-700 transition group-open:rotate-90">›</span>
                {f.q}
              </summary>
              <div className="mt-3 muted leading-7">{f.a}</div>
            </details>
          ))}
        </div>
        <div className="mt-10 rounded-2xl bg-forest-800 p-8 text-white">
          <h2 className="text-2xl font-bold">List with more confidence.</h2>
          <p className="mt-2 text-forest-100">Start free. Upgrade only if you need more checks or more watched items.</p>
          <Link href="/login?mode=signup" className="btn mt-5 bg-white px-5 py-3 text-base text-forest-800 no-underline hover:bg-forest-50">
            Create your free account
          </Link>
        </div>
      </section>
    </MarketingShell>
  );
}
