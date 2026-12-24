# OpsKitAI (`@opskitai`) Storefront & Edge Delivery

React + Vite + Tailwind storefront deployed on **Cloudflare Pages + D1 + R2**, using **Razorpay (India INR)** + **Dodo Payments (Global MoR)** with an `/admin` workspace and email `.zip` delivery.

## Architecture Overview

- **Public Storefront (`/` & `/item/<id>`):** Free Setup Guides (`public/guides/*.pdf`), 9:16 Showcase Reels (`public/reels/`), pre-rendered SEO pages, `sitemap.xml`, `llms.txt`, and edge currency detection (`GET /api/currency`).
- **Private Fulfillment (`functions/api/` + `server/`):**
  - `POST /api/checkout`: Server-authoritative Razorpay Payment Link (`INR`) or Dodo Payments Checkout Session (`USD`/`EUR`/`GBP`).
  - `POST /api/webhooks/razorpay` & `POST /api/webhooks/dodo`: Cryptographic signature checks, price validation, D1 `orders` ledger, and Resend email delivery with expiring signed `/api/download?token=...` links.
  - `GET /api/download`: Validates HMAC-SHA256 tokens and streams private `.zip` files from R2 (`PROJECTS_BUCKET`).
  - `POST /api/orders/resend`: Buyer self-serve download link resend via Order ID + email.
- **Admin Panel (`/admin`):** Manage D1 products & reels, upload private `.zip` or public `.pdf`/`.mp4` files straight to R2, inspect orders, 1-click resend buyer links, and ping IndexNow.

## Cloudflare Production Setup

1. **Create D1 database & apply migration:**
   ```bash
   npx wrangler d1 create opskitai-db
   npx wrangler d1 migrations apply opskitai-db --remote
   ```
2. **Create R2 bucket (`opskitai-projects`)** and uncomment `[[d1_databases]]` / `[[r2_buckets]]` in [`wrangler.toml`](./wrangler.toml) (or bind `DB` and `PROJECTS_BUCKET` in Cloudflare Pages Settings).
3. **Add Secrets (`npx wrangler pages secret put <NAME>`):**
   - `DOWNLOAD_SIGNING_SECRET` — `openssl rand -hex 32`
   - `ADMIN_PASSWORD` — strong password for `/admin`
   - `BREVO_API_KEY` — Brevo API key (works with verified Gmail sender; optional fallback `RESEND_API_KEY`)
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `DODO_PAYMENTS_API_KEY`, `DODO_PAYMENTS_WEBHOOK_KEY`
4. **Seed D1 once:** Sign in at `/admin` and click **Seed D1**.

## Local Development & Verification

```bash
npm install
npm test
npm run build
npm run dev
```
