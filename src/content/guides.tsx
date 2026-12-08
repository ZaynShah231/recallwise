import type { ReactNode } from "react";

export type Guide = {
  slug: string;
  title: string;
  description: string;
  updated: string;
  body: ReactNode;
};

const ext = (href: string, label: string) => (
  <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
);

const CPSC_FAQ = "https://www.cpsc.gov/Business--Manufacturing/Business-Education/ResaleThrift-Stores-Information-Center/Resale-and-Thrift-Store-Frequently-Asked-Questions";
const CPSC_GUIDE = "https://www.cpsc.gov/s3fs-public/254_ResellersGuide_2-5-25.pdf";
const CPSC_ONLINE = "https://www.cpsc.gov/Business--Manufacturing/Business-Education/ResaleThrift-Stores-Information-Center/Stop-Online-Sale-of-Recalled-Products";

export const GUIDES: Guide[] = [
  {
    slug: "can-you-sell-a-recalled-item",
    title: "Can you sell a recalled item? A plain-English guide for resellers",
    description: "What U.S. product-safety rules say about reselling recalled products online, at thrift stores and at consignment sales, and how to check before you list.",
    updated: "2026-12-08",
    body: (
      <>
        <p>
          If you resell secondhand goods in the U.S. on eBay, Poshmark, Mercari, Facebook Marketplace, at a thrift shop or at a kids&apos;
          consignment sale, recalls are part of your job. Here&apos;s what the rules say, in plain English. This is general information,
          not legal advice.
        </p>
        <h2>The short answer</h2>
        <p>
          The U.S. Consumer Product Safety Commission (CPSC) says it is illegal to sell a recalled consumer product. Its guidance for
          resale and thrift stores says this applies to resellers too, including people selling on auction websites ({ext(CPSC_FAQ, "CPSC resale FAQ")}).
        </p>
        <h2>The exception: the remedy has been applied</h2>
        <p>
          Many recalls come with a fix: a repair kit, a replacement part, new instructions. According to the CPSC, you can sell a recalled
          product if the recall remedy has been applied, and your listing should make clear that the remedy is included ({ext(CPSC_FAQ, "CPSC resale FAQ")}).
        </p>
        <h2>What the CPSC asks resellers to do</h2>
        <ul>
          <li>Check the recall list <strong>before</strong> you take an item into inventory or list it for sale ({ext(CPSC_GUIDE, "CPSC Resellers Guide")}).</li>
          <li>Pay extra attention to children&apos;s products, which have their own safety requirements.</li>
          <li>Report a dangerous product at {ext("https://www.saferproducts.gov", "SaferProducts.gov")}.</li>
        </ul>
        <p>
          The CPSC also notes that resellers aren&apos;t required to lab-test used products, but they must not knowingly sell products
          that don&apos;t meet the law&apos;s requirements ({ext(CPSC_FAQ, "CPSC resale FAQ")}). Many marketplaces also ban recalled items in their own rules.
        </p>
        <h2>Three agencies, three lists</h2>
        <p>Recalls for things resellers handle are spread across agencies:</p>
        <ul>
          <li><strong>CPSC</strong>: most consumer products, including toys, baby gear, furniture, electronics, clothing and tools.</li>
          <li><strong>NHTSA</strong>: child car seats and boosters (and vehicles).</li>
          <li><strong>FDA</strong>: food, drugs, cosmetics and dietary supplements.</li>
        </ul>
        <h2>A simple routine</h2>
        <ol>
          <li>Find the brand and <strong>model number</strong>. It&apos;s usually on a label underneath, inside a door, or on the back. Photograph it.</li>
          <li>Search all the relevant recall lists. {ext(CPSC_ONLINE, "CPSC's page on online sales")} links to its database.</li>
          <li>If something looks similar, compare photos, model numbers and date ranges in the official notice.</li>
          <li>Keep a dated record that you checked.</li>
          <li>Re-check items that sit in inventory for a while: new recalls are announced every week.</li>
        </ol>
        <p>
          Recallwise does steps 2, 4 and 5 for you: one search covers CPSC, NHTSA car seat and FDA food recalls, every check is logged,
          and watched items are re-checked daily. It shows <em>possible matches</em>; you always confirm with the official notice.
        </p>
      </>
    ),
  },
  {
    slug: "check-car-seat-recalls-before-reselling",
    title: "How to check a car seat for recalls before you resell it",
    description: "Car seat recalls are run by NHTSA, not the CPSC. Where to find the model number and date of manufacture, and how to check.",
    updated: "2026-12-08",
    body: (
      <>
        <p>
          Car seats are one of the most important items to check, and they&apos;re easy to miss: their recalls are handled by the National
          Highway Traffic Safety Administration (NHTSA), not the CPSC. A search on the CPSC site alone won&apos;t catch them.
        </p>
        <h2>1. Find the label</h2>
        <p>
          Car seats carry a label with the manufacturer, <strong>model number</strong> and <strong>date of manufacture</strong>, often on
          the side, back or underside of the seat or base. Recalls usually list specific model numbers and production date ranges, so you
          need both.
        </p>
        <h2>2. Search NHTSA</h2>
        <p>
          Search {ext("https://www.nhtsa.gov/recalls", "nhtsa.gov/recalls")} for the brand and model. NHTSA car seat recall
          numbers contain a &quot;C&quot;, for example <code>24C001000</code>.
        </p>
        <h2>3. Read the remedy</h2>
        <p>
          Some car seat recalls are fixed with a new label, a replacement part or updated instructions. Read the remedy section of the
          notice carefully, and make sure it has actually been applied before you sell.
        </p>
        <h2>4. Check more than recalls</h2>
        <p>
          A clean recall search doesn&apos;t make a used car seat a good buy. Manufacturers print an expiration date or useful life on many
          seats, and safety organisations generally advise against using a seat that has been in a crash. Many consignment sales have their
          own car seat rules and waivers, so check yours.
        </p>
        <h2>Quick version</h2>
        <p>
          In Recallwise, type the brand and the model number from the label. The search covers NHTSA child seat recalls alongside CPSC and
          FDA data, and you can watch the seat while it&apos;s listed.
        </p>
      </>
    ),
  },
  {
    slug: "recall-checklist-for-consignment-and-thrift",
    title: "A recall checklist for consignment sales and thrift shops",
    description: "A practical intake routine for volunteers and staff: which items to check first, what to look for, and how to keep a record.",
    updated: "2026-12-08",
    body: (
      <>
        <p>
          Consignment events and thrift shops take in hundreds or thousands of items at once. You can&apos;t research every one in depth, so
          focus where the risk is highest and make checking a routine.
        </p>
        <h2>Check these first</h2>
        <ul>
          <li><strong>Sleep products for babies</strong>: cribs, bassinets, play yards, inclined sleepers. Federal crib safety rules changed in 2011, and the Safe Sleep for Babies Act banned inclined sleepers and padded crib bumpers in 2022.</li>
          <li><strong>Car seats and boosters</strong>: recalls come from NHTSA (see our car seat guide).</li>
          <li><strong>Strollers, high chairs, carriers, baby gates.</strong></li>
          <li><strong>Children&apos;s clothing with drawstrings</strong> at the hood or neck, and small-parts toys.</li>
          <li><strong>Anything with a lithium-ion battery</strong>: power banks, e-bikes, scooters, speakers.</li>
          <li><strong>Heavy furniture</strong> that can tip over, like dressers and chests.</li>
        </ul>
        <h2>An intake routine</h2>
        <ol>
          <li>Ask consignors to write the brand and model number on the intake form for high-risk categories.</li>
          <li>Check each high-risk item against recall lists before it reaches the sales floor.</li>
          <li>Pull anything that matches a recall unless proof that the remedy was applied is provided.</li>
          <li>Log the date, item and result of each check.</li>
          <li>Re-check unsold inventory regularly: recalls are announced every week.</li>
        </ol>
        <p>
          The CPSC publishes a {ext(CPSC_GUIDE, "Resellers Guide")} with more detail on which products need extra care, and a{" "}
          {ext(CPSC_FAQ, "resale and thrift store FAQ")}.
        </p>
        <p>
          On Recallwise&apos;s Shop plan you can upload your intake list as a spreadsheet, review possible matches in one place, and export
          the check log.
        </p>
      </>
    ),
  },
  {
    slug: "what-to-do-if-an-item-you-sold-is-recalled",
    title: "What to do if an item you sold or listed gets recalled",
    description: "Practical steps when a recall is announced for something in your inventory or something you already sold.",
    updated: "2026-12-08",
    body: (
      <>
        <p>
          Recalls are announced all the time, often months or years after a product was made. Sooner or later something you listed or sold
          will show up in one. Here&apos;s a calm, practical response. It&apos;s general information, not legal advice.
        </p>
        <h2>If the item is still listed</h2>
        <ol>
          <li><strong>Pause or end the listing</strong> while you check.</li>
          <li><strong>Confirm the match</strong>: compare the model number, date codes and photos in the official notice with your item.</li>
          <li><strong>Follow the remedy.</strong> Many notices explain how to get a repair, refund or replacement from the company. If the remedy is applied, CPSC guidance says the item can be sold with that made clear in the listing.</li>
          <li>If there is no remedy, <strong>don&apos;t sell it</strong>. Follow the disposal instructions in the notice (lithium-ion batteries, for example, need special disposal).</li>
        </ol>
        <h2>If you already sold it</h2>
        <ul>
          <li>If your marketplace lets you message past buyers, consider sending them a link to the official recall notice. It costs you nothing and it&apos;s the right thing to do.</li>
          <li>Keep a note of what you did and when.</li>
        </ul>
        <h2>Stay ahead of the next one</h2>
        <p>
          Watching your inventory means you hear about a recall the day it&apos;s published rather than from a buyer. Recallwise re-checks
          watched items against new CPSC, NHTSA and FDA recalls every day and emails you if something looks like a match.
        </p>
        <p>
          Official sources: {ext("https://www.cpsc.gov/Recalls", "CPSC recalls")}, {ext("https://www.nhtsa.gov/recalls", "NHTSA recalls")},{" "}
          {ext("https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts", "FDA recalls")}.
        </p>
      </>
    ),
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
