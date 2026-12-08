# Recallwise

**Recall checks for secondhand sellers.** Before you list a used stroller, car seat,
crib, toy or charger, Recallwise checks it against official US government recall
records. It keeps watching the items you saved, and it emails you if a new recall
matches one of them.

> Recallwise is a helpful second check. It is not legal advice and it can miss
> things. Every result links to the official recall notice so you can confirm it.

---

## What it does

| Feature | What the user sees |
|---|---|
| **Quick check** (no account needed) | Type a brand, product name, model number or barcode. The phone camera can scan barcodes in Chrome on Android, Chrome or Edge. Results are labelled *Strong match*, *Possible match* or *Same brand only*. |
| **Watch list** | Save items, one at a time or by uploading a CSV. They are checked again every day against new recalls. |
| **Alerts** | An email as soon as a new recall matches a saved item. |
| **Weekly digest** | One email a week, on the day the user picks: new recalls in their categories, plus anything still waiting for review. |
| **Dashboard and history** | Recent recalls in the user's categories, matches to review, and a log of every check, which can be downloaded as CSV. Useful as proof that you checked. |
| **Plans** | Free (20 checks a month, 10 watched items), Seller at $8/month, Shop at $29/month. Payments run through Stripe **in test mode**. |
| **Admin page** (`/admin`) | Real numbers from the database: sign-ups, daily, weekly and monthly active users, day 1/7/30 retention, weekly cohorts, email clicks, and data sync health. |
| **Guides** (`/guides`) | Four helpful articles for search engines. Each one cites CPSC, NHTSA or FDA. |
| **Legal** | Privacy policy and terms at `/privacy` and `/terms`. |

### Where the recall data comes from

Only free, official, public government data is used. Nothing is scraped.

- **CPSC** (US Consumer Product Safety Commission): consumer products, all years.
- **NHTSA** (US road safety agency): child car seat recalls, 2000 onwards.
- **FDA** (openFDA): food, drink and supplement recalls from the last 5 years.

A daily job, run by Vercel Cron, downloads new recalls and matches them against
everyone's watch lists. It then sends any alerts, and the weekly digests that are due that day.

### Personal data we keep (and why)

- **Email address:** needed for sign-in and alerts. There are no passwords.
- **The items you save and your check history:** these are the product itself.
- **Simple activity events** such as "visited" or "ran a check": these give the
  admin page its retention numbers. No advertising trackers and no third-party analytics.
- **Deleting an account** removes all of the above, including old sign-in links and
  the email log, and cancels any subscription.

---

## Keys and settings (environment variables)

Add these in **Vercel → your project → Settings → Environment Variables**.
Never put them in the code or paste them in a chat.

### Needed to run at all

| Name | What it is | Where to get it |
|---|---|---|
| `DATABASE_URL` | The Postgres connection string. | Neon. The Neon integration in Vercel fills this in for you (see below). |
| `DATABASE_URL_UNPOOLED` | The direct connection, used only for database updates during deploys. | Also filled in by the Neon integration. If you set up Neon by hand, use Neon's "direct" connection string. |
| `SESSION_SECRET` | A long random string that signs sign-in links and email links. | `openssl rand -base64 32`. Keep it secret. Never change it once you have users, or their old email links stop working. |
| `APP_URL` | Your site's address, with no `/` at the end, e.g. `https://recallwise.example`. | Your domain. |
| `CRON_SECRET` | A random string. Vercel sends it automatically with each daily job, so strangers can't trigger the job. | `openssl rand -base64 32`. |
| `ADMIN_EMAILS` | The email(s) allowed to open `/admin`, separated by commas. | Your own email. |

### Email

**Until both `RESEND_API_KEY` and `EMAIL_FROM` are set, no email is sent.** Each email,
including sign-in links, is written to the log instead: Vercel → project → **Logs**.
That lets you sign in yourself before Resend is ready. Real users can't sign in until it is.

| Name | What it is |
|---|---|
| `RESEND_API_KEY` | API key from https://resend.com (the free plan is 3,000 emails a month). |
| `EMAIL_FROM` | The sender, e.g. `Recallwise <alerts@yourdomain.com>`. **The domain must be verified in Resend first.** |
| `SUPPORT_EMAIL` | Shown on the legal pages and in emails, e.g. `help@yourdomain.com`. |

### Payments (Stripe, TEST MODE)

| Name | What it is |
|---|---|
| `STRIPE_SECRET_KEY` | Your **test** secret key. It starts with `sk_test_`. |
| `STRIPE_WEBHOOK_SECRET` | Starts with `whsec_`. You get it when you create the webhook (step 6 below). |
| `STRIPE_PRICE_SELLER` | The price ID (`price_...`) of the $8/month Seller plan. |
| `STRIPE_PRICE_SHOP` | The price ID of the $29/month Shop plan. |
| `ALLOW_LIVE_PAYMENTS` | **Leave this unset.** The app refuses live Stripe keys unless this is `true`. It's a safety lock so real cards can't be charged by mistake. |

### Legal pages

| Name | Example |
|---|---|
| `LEGAL_NAME` | Your business or full legal name. |
| `LEGAL_ADDRESS` | A postal address for legal notices. |
| `LEGAL_JURISDICTION` | e.g. `the State of Delaware, USA`. |

Until these are set, the privacy policy and terms show placeholders like
"[your business name]". Have someone qualified review both pages before launch.

---

## How to deploy (GitHub + Vercel + Neon)

1. **GitHub:** create an empty repository (no README), then push this folder to it.
2. **Vercel:** create a project linked to that repository, so every push to `main`
   deploys automatically. Vercel runs the `vercel-build` script:
   `prisma generate` → `prisma migrate deploy` (applies new database changes and never
   deletes data) → `next build`.
3. **Database:** Vercel → project → **Storage** → **Neon (Postgres)**, connected to the
   project. This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
4. **Settings:** add the variables from the tables above. Generate secrets with
   `openssl rand -base64 32`. They live only in Vercel, never in the code.
5. **Email (later):** in Resend, add your domain and its DNS records. Once it says "Verified",
   set `RESEND_API_KEY` and `EMAIL_FROM`.
6. **Stripe (test mode):** in the Stripe dashboard, with the **Test mode** toggle on:
   1. Products → add "Seller" with a $8/month recurring price, and "Shop" with a $29/month
      recurring price. Copy each `price_...` ID into the settings.
   2. Developers → Webhooks → Add endpoint: `https://YOUR-DOMAIN/api/stripe/webhook`.
      Pick these events: `checkout.session.completed`,
      `customer.subscription.created`, `customer.subscription.updated`,
      `customer.subscription.deleted`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
   3. Settings → Billing → Customer portal → turn it on.
   4. To test, pay with card `4242 4242 4242 4242`, any future date and any CVC.
7. **First data load:** the daily job runs at about 11:17 UTC and loads all recalls the first
   time. To load them right away, open `/admin` as an admin and click **Run daily job now**.

**Costs to know about:**
- Vercel's free "Hobby" plan is for **non-commercial use only**. Once you charge
  money, Vercel's terms require the Pro plan ($20/month at the time of writing).
- Vercel Hobby allows cron jobs only once a day, which is all this app needs.
- Neon, Resend and Stripe test mode are free at this size.

---

## Running it on a computer (for a developer)

Needs Node.js 20.9 or newer, and PostgreSQL 15 or newer.

```bash
npm install
```

Copy `.env.example` to `.env` (it is ignored by git) and fill it in.

```bash
npx prisma migrate deploy
```

```bash
npm run sync
```

```bash
npm run dev
```

Without Resend set up, emails are printed in the terminal instead of sent, so you can
copy the sign-in link from there.

| Command | What it does |
|---|---|
| `npm run sync` | Downloads recalls (first run: everything; later runs: what's new). Add `-- --full` to reload everything. |
| `npm run daily` | Runs the whole daily job: sync, then alerts, then digests. |
| `npm test` | Unit tests: matching, data sources, CSV, links. |
| `npm run test:db` | Database tests. Needs a `recallwise_test` database. |
| `npm run test:e2e` | Browser tests, on desktop and phone sizes. |
| `npm run lint` / `npm run typecheck` | Code checks. |

### Code map

- `src/lib/sources/` – reads data from CPSC, FDA and NHTSA.
- `src/lib/matching.ts` – decides Strong, Possible or Brand-only matches.
- `src/lib/jobs.ts` – the daily job (`/api/cron/daily`).
- `src/lib/metrics.ts` – the numbers on the admin page.
- `src/app/` – the pages. `(app)/` holds the signed-in pages.
- `prisma/schema.prisma` – the database tables.
