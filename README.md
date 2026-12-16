# OpsKitAI (`@opskitai`) Web Showcase & Resource Store

A studio-crafted creator storefront and portfolio built with **React + Vite + Tailwind CSS**, tuned for **Cloudflare Pages** deployment:

- **Palette:** Soft Sand (`#F8F5F0`) & Burnt Terracotta (`#C2410C`)
- **Typography:** `Space Grotesk` (headings), `DM Sans` (body), `Instrument Serif` (editorial hero accent), and `Fira Code` (folder trees & terminal commands)
- **Dedicated Page per Item:** Every Paid College Project, Free Resource, and Setup Guide card has its own shareable detail page (`#/item/<id>`) with full overview, deliverables, build milestones, complete folder tree, step-by-step setup playbook, FAQs, and related items.
- **Auto-Location Currency (Edge + Locale):** Uses Cloudflare's edge `request.cf.country` (`functions/api/currency.js`) when deployed to Cloudflare Pages and falls back to instant browser timezone/locale detection locally, with a manual switcher in the header.
- **Dual Checkout Links (`razorpayUrl` & `stripeUrl`):** Route Indian `INR` visitors to Razorpay and international visitors to Stripe automatically.

## Adding Your Own Projects, Resources & Guides

Open [`src/data/catalog.js`](./src/data/catalog.js) and edit `SITE_CONFIG`, `REEL_HIGHLIGHTS`, or `CATALOG_ITEMS`.

Each item in `CATALOG_ITEMS` supports:

- `id`: URL slug used for `#/item/<id>`
- `category`: `"Paid College Projects"` | `"Free Resources"` | `"Setup Guides"`
- `status`: `"completed"` | `"ongoing"` (with optional `progress: 0..100` for ongoing projects)
- `pricingType`: `"paid"` | `"free"` (`priceInr` and `priceUsd`)
- `razorpayUrl`: Payment URL shown when visitor currency is `INR`
- `stripeUrl`: Payment URL shown when visitor currency is `USD` / `EUR` / `GBP`
- `checkoutUrl`: Single fallback payment URL
- `downloadUrl`: Optional direct `.zip` download URL for the Vault drawer
- `overview`, `deliverables`, `milestones`, `fileTree`, `guide`, `faqs`

## Adding Real 9:16 Instagram Reels

Place `.mp4` videos inside `public/reels/` and set `videoUrl: '/reels/reel-1.mp4'` on entries in `REEL_HIGHLIGHTS`.

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Cloudflare Pages

### Option 1 — Direct CLI Deploy (Wrangler)
1. Authenticate once:
   ```bash
   npx wrangler login
   ```
2. Build and publish `dist/` + `functions/`:
   ```bash
   npm run deploy:cf
   ```

### Option 2 — Git Auto-Deploy (Cloudflare Dashboard)
1. Push this folder (`web-page`) to GitHub / GitLab.
2. In Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Cloudflare automatically picks up `wrangler.toml`, `public/_headers`, `public/_redirects`, and `functions/api/currency.js`.
