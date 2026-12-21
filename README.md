# OpsKitAI (`@opskitai`) Web Showcase & Resource Store

A studio-crafted creator storefront and portfolio built with **React + Vite + Tailwind CSS**, tuned for **Cloudflare Pages + R2 + Functions** deployment:

- **Palette:** Soft Sand (`#F8F5F0`) & Burnt Terracotta (`#C2410C`)
- **Typography:** `Space Grotesk` (headings), `DM Sans` (body), `Instrument Serif` (editorial hero accent), and `Fira Code` (folder trees & terminal commands)
- **Dedicated Page per Item:** Every Paid Project, Free Project, Free Resource, and Setup Guide card has its own shareable detail page (`#/item/<id>`) with full overview, deliverables, complete folder tree, step-by-step setup playbook, FAQs, and related items.
- **Auto-Location Currency (Edge + Locale):** Uses Cloudflare's edge `request.cf.country` (`functions/api/currency.js`) on Cloudflare Pages and falls back to browser timezone/locale detection locally, with a manual switcher in the header.
- **Direct Free Downloads & Email Delivery for Paid Projects:** Free items download immediately on click. Paid items route INR visitors to Razorpay and international visitors to Stripe, and webhooks deliver an expiring signed R2 download link + Order ID straight to the buyer's email.

## Adding Your Own Projects, Resources & Guides

Open [`src/data/catalog.js`](./src/data/catalog.js) and edit `SITE_CONFIG`, `REEL_HIGHLIGHTS`, or `CATALOG_ITEMS`.

Each item in `CATALOG_ITEMS` supports:

- `id`: URL slug used for `#/item/<id>`
- `category`: `"Paid Project"` | `"Free Project"` | `"Free Resources"` | `"Setup Guides"`
- `pricingType`: `"paid"` | `"free"` (`priceInr` and `priceUsd`)
- `razorpayUrl`: Payment URL shown when visitor currency is `INR`
- `stripeUrl`: Payment URL shown when visitor currency is `USD` / `EUR` / `GBP`
- `checkoutUrl`: Single fallback payment URL
- `downloadUrl`: Optional direct URL for free resources
- `r2Key`: Private Cloudflare R2 object key (e.g., `"projects/smart-campus-kit.zip"`) for paid archives
- `overview`, `deliverables`, `milestones`, `fileTree`, `guide`, `faqs`

## Private R2 + Email Delivery Setup (Cloudflare Pages)

1. Create a private R2 bucket and upload paid `.zip` files (never store paid `.zip` files inside `public/`):
   ```bash
   npx wrangler r2 bucket create opskitai-projects
   npx wrangler r2 object put opskitai-projects/projects/my-project.zip --file=./my-project.zip
   ```
2. Uncomment `[[r2_buckets]]` (and optionally `[[kv_namespaces]]` for webhook idempotency) in [`wrangler.toml`](./wrangler.toml), or bind `PROJECTS_BUCKET` / `ORDERS_KV` in Cloudflare Pages → **Settings → Bindings**.
3. Add Pages secrets in Cloudflare Dashboard (or `npx wrangler pages secret put <NAME>`):
   - `DOWNLOAD_SIGNING_SECRET` — long random string (`openssl rand -hex 32`)
   - `RESEND_API_KEY` — Resend API key for transactional email delivery
   - `RAZORPAY_WEBHOOK_SECRET` — webhook secret from Razorpay Dashboard → Webhooks (`POST /api/webhooks/razorpay`)
   - `STRIPE_WEBHOOK_SECRET` — signing secret from Stripe Dashboard → Webhooks (`POST /api/webhooks/stripe`)
4. Configure Payment Link redirect URL back to `https://<your-domain>/?payment=success` and pass `itemId` in Razorpay `notes` or Stripe `metadata` / `client_reference_id`.

## Local Development & Testing

```bash
npm install
npm test
npm run dev
```

## Deploy to Cloudflare Pages

```bash
npm run deploy:cf
```
