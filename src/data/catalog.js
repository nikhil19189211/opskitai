/**
 * ============================================================================
 * OPSKITAI CATALOG & CONTENT CONFIG
 * ============================================================================
 * Edit this single file (and `src/data/setupGuides.js`) to add your own:
 *   1. Project                 (category: "Project", pricingType: "free" | "paid")
 *   2. Github                  (category: "Github", pricingType: "free" | "paid")
 *   3. Guide                   (category: "Guide", pricingType: "free" | "paid", guide: { ... })
 *   4. Prompt                  (category: "Prompt", pricingType: "free" | "paid", guide: { ... })
 *   5. Resources               (category: "Resources", pricingType: "free" | "paid")
 *
 * Every entry automatically gets its own dedicated page at `#/item/<id>`
 * displaying `overview`, `deliverables`, `milestones`, `fileTree`, `guide`, and `faqs`.
 *
 * Payment & R2 email delivery:
 *   - Set `razorpayUrl` (INR visitors) and/or `stripeUrl` (USD/EUR/GBP visitors),
 *     or `checkoutUrl` as a single fallback.
 *   - Set `r2Key` (e.g. `"projects/smart-campus-kit.zip"`) on paid items stored in
 *     your private Cloudflare R2 `PROJECTS_BUCKET`. When Razorpay/Stripe webhooks
 *     fire, `/api/webhooks/razorpay` or `/api/webhooks/stripe` emails a signed
 *     expiring `/api/download?token=...` link + Order ID straight to the buyer.
 * ============================================================================
 */

import { PDF_SETUP_GUIDES } from './setupGuides.js';

export const SITE_CONFIG = {
  brandName: 'OpsKitAI',
  handle: '@opskitai',
  instagramUrl: 'https://instagram.com/opskitai',
  githubUrl: 'https://github.com/opskitai',
  email: 'hello@opskitai.dev',
  heroEyebrow: 'Curated by @opskitai',
  heroScriptWord: 'Ship faster,',
  heroHeadline: 'Real codebases, setup guides & college projects.',
  heroSubcopy:
    'Inspect complete project folder trees upfront, follow copy-paste setup playbooks, explore free projects & resources, and grab ready-to-submit college projects with instant access.',
};

export const CATEGORIES = [
  'Project',
  'Github',
  'Guide',
  'Prompt',
  'Resources',
];

/**
 * Top 9:16 showcase strip items — powered by real @opskitai Instagram Reels.
 * Video & poster files live in `public/reels/`.
 */
export const REEL_HIGHLIGHTS = [
  {
    id: 'reel-11',
    isLatest: true,
    tag: 'AI Prompt',
    title: 'Birth Year Life Analysis (5Y Past + 5Y Next)',
    metric: 'Copy prompt',
    gradient: 'from-[#1E293B] via-[#0F766E] to-[#1C1917]',
    videoUrl: '/reels/reel-11.mp4',
    posterUrl: '/reels/reel-11.jpg',
    href: 'https://www.instagram.com/reel/DhM8vrsu9rn/',
    guideId: 'birth-year-life-analysis-prompt',
  },
  {
    id: 'reel-10',
    isLatest: true,
    tag: 'Clinic SaaS',
    title: 'n8n Clinic & Hospital Appointment Bot',
    metric: '12 chapters',
    gradient: 'from-[#0F766E] via-[#115E59] to-[#134E4A]',
    videoUrl: '/reels/reel-10.mp4',
    posterUrl: '/reels/reel-10.jpg',
    href: 'https://www.instagram.com/reel/DhPkS9nu-fr/',
    guideId: 'n8n-clinic-appointment-guide',
  },
  {
    id: 'reel-3',
    isLatest: true,
    tag: 'Automation',
    title: 'Gym QR + WhatsApp UPI Renewal System',
    metric: 'Setup guide',
    gradient: 'from-[#0F766E] via-[#115E59] to-[#134E4A]',
    videoUrl: '/reels/reel-3.mp4',
    posterUrl: '/reels/reel-3.jpg',
    href: 'https://www.instagram.com/reel/DhKmwzeO4Ll/',
    guideId: 'n8n-gym-manager-guide',
  },
  {
    id: 'reel-1',
    tag: 'Local AI Agent',
    title: 'Stanford OpenJarvis (Ultron) — Offline PC AI',
    metric: '3.1k comments',
    gradient: 'from-[#C2410C] via-[#9A3412] to-[#431407]',
    videoUrl: '/reels/reel-1.mp4',
    posterUrl: '/reels/reel-1.jpg',
    href: 'https://www.instagram.com/reel/Dg4ZL28u0sQ/',
    guideId: 'open-ultron-guide',
  },
  {
    id: 'reel-2',
    tag: 'AI Game Kit',
    title: '3-Step Claude + CrazyGames HTML5 Kit',
    metric: 'Zero coding',
    gradient: 'from-[#292524] via-[#44403C] to-[#1C1917]',
    videoUrl: '/reels/reel-2.mp4',
    posterUrl: '/reels/reel-2.jpg',
    href: 'https://www.instagram.com/reel/DhIIW9sOlZL/',
    guideId: 'crazygames-ai-game-guide',
  },
  {
    id: 'reel-4',
    tag: 'Side Hustle',
    title: 'Animated Holiday Card Web Kit (Claude)',
    metric: 'No coding',
    gradient: 'from-[#B45309] via-[#92400E] to-[#451A03]',
    videoUrl: '/reels/reel-4.mp4',
    posterUrl: '/reels/reel-4.jpg',
    href: 'https://www.instagram.com/reel/DhNNzSWOIMl/',
    guideId: 'holiday-web-cards-guide',
  },
  {
    id: 'reel-5',
    tag: 'Voice Agent',
    title: 'Free Windows Skydive Hindi/English Agent',
    metric: 'Local + Cloud',
    gradient: 'from-[#9A3412] via-[#7C2D12] to-[#292524]',
    videoUrl: '/reels/reel-5.mp4',
    posterUrl: '/reels/reel-5.jpg',
    href: 'https://www.instagram.com/reel/DhFhNapuYXY/',
    guideId: 'opensky-windows-guide',
  },
  {
    id: 'reel-6',
    tag: 'Free API',
    title: 'Claim Meta 1 Billion Free Llama Tokens',
    metric: 'Zero card',
    gradient: 'from-[#1E293B] via-[#334155] to-[#0F172A]',
    videoUrl: '/reels/reel-6.mp4',
    posterUrl: '/reels/reel-6.jpg',
    href: 'https://www.instagram.com/reel/DhC2b4iOwwo/',
    guideId: 'meta-muse-1b-tokens-guide',
  },
  {
    id: 'reel-7',
    tag: 'Open Source',
    title: 'Free Open-Source Alternative to OpenAI Skydive',
    metric: '4.7k+ stars',
    gradient: 'from-[#C2410C] via-[#7C2D12] to-[#1C1917]',
    videoUrl: '/reels/reel-7.mp4',
    posterUrl: '/reels/reel-7.jpg',
    href: 'https://www.instagram.com/reel/DhAVG_AuQj7/',
    guideId: 'freefall-macos-guide',
  },
  {
    id: 'reel-8',
    tag: 'AI Workflow',
    title: 'Claude Day-Trader Skill + Time Machine',
    metric: '4-min scan',
    gradient: 'from-[#3F3F46] via-[#27272A] to-[#18181B]',
    videoUrl: '/reels/reel-8.mp4',
    posterUrl: '/reels/reel-8.jpg',
    href: 'https://www.instagram.com/reel/Dg9aF7POrZ_/',
    guideId: 'claude-day-trader-guide',
  },
  {
    id: 'reel-9',
    tag: 'Content Ops',
    title: 'ChatGPT + Metricool 7-Day Reels Scheduler',
    metric: 'MCP setup',
    gradient: 'from-[#0F766E] via-[#134E4A] to-[#1C1917]',
    videoUrl: '/reels/reel-9.mp4',
    posterUrl: '/reels/reel-9.jpg',
    href: 'https://www.instagram.com/reel/Dg7fNFvOshU/',
    guideId: 'chatgpt-metricool-guide',
  },
];

/**
 * Catalog entries — currently includes your verified Setup Guides.
 * Items flagged `isLatest: true` automatically appear first (newest drop at the top).
 */
const RAW_CATALOG_ITEMS = [
  ...PDF_SETUP_GUIDES,
];

export const CATALOG_ITEMS = [
  ...RAW_CATALOG_ITEMS.filter((item) => item.isLatest).reverse(),
  ...RAW_CATALOG_ITEMS.filter((item) => !item.isLatest),
];
