-- OpsKitAI Cloudflare D1 Schema (Hybrid Razorpay + Dodo Payments + Admin CMS)

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  pricing_type TEXT NOT NULL DEFAULT 'free',
  price_inr INTEGER NOT NULL DEFAULT 0,
  price_usd INTEGER NOT NULL DEFAULT 0,
  version TEXT DEFAULT '',
  updated_at TEXT DEFAULT '',
  license TEXT DEFAULT 'Open Playbook (@opskitai)',
  archive_name TEXT DEFAULT '',
  file_size TEXT DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  stack_json TEXT NOT NULL DEFAULT '[]',
  highlights_json TEXT NOT NULL DEFAULT '[]',
  overview_json TEXT NOT NULL DEFAULT '[]',
  deliverables_json TEXT NOT NULL DEFAULT '[]',
  tables_json TEXT NOT NULL DEFAULT '[]',
  prompts_json TEXT NOT NULL DEFAULT '[]',
  checklists_json TEXT NOT NULL DEFAULT '[]',
  links_json TEXT NOT NULL DEFAULT '[]',
  file_tree_json TEXT NOT NULL DEFAULT '[]',
  guide_json TEXT DEFAULT NULL,
  faqs_json TEXT DEFAULT NULL,
  demo_url TEXT DEFAULT '',
  download_url TEXT DEFAULT '',
  r2_key TEXT DEFAULT '',
  razorpay_url TEXT DEFAULT '',
  dodo_product_id TEXT DEFAULT '',
  is_latest INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  modified_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reels (
  id TEXT PRIMARY KEY,
  tag TEXT NOT NULL,
  title TEXT NOT NULL,
  metric TEXT DEFAULT '',
  gradient TEXT NOT NULL DEFAULT 'from-[#0F766E] via-[#115E59] to-[#134E4A]',
  video_url TEXT DEFAULT '',
  poster_url TEXT DEFAULT '',
  href TEXT DEFAULT '',
  guide_id TEXT DEFAULT '',
  is_latest INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dedupe_key TEXT UNIQUE NOT NULL,
  order_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  item_id TEXT NOT NULL,
  item_title TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  email TEXT NOT NULL,
  currency TEXT NOT NULL,
  amount_minor INTEGER NOT NULL DEFAULT 0,
  amount_label TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'paid',
  email_sent INTEGER NOT NULL DEFAULT 0,
  resend_count INTEGER NOT NULL DEFAULT 0,
  last_sent_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_email_order ON orders(email, order_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_published ON products(published, is_latest, sort_order);
