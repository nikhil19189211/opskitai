/**
 * Server catalog + D1 store for OpsKitAI.
 * Keeps `r2Key`, `razorpayUrl`, and `dodoProductId` strictly in backend APIs
 * when serving public catalog payloads (`/api/catalog`), while letting
 * checkout, webhooks, and the `/admin` panel manage products, reels & orders.
 */

import { CATALOG_ITEMS, REEL_HIGHLIGHTS } from '../src/data/catalog.js';
import { isSafeR2Key, sanitizeFilename } from './delivery.js';

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function rowToProduct(row, { includePrivate = false } = {}) {
  const item = {
    id: row.id,
    title: row.title,
    category: row.category,
    pricingType: row.pricing_type,
    priceInr: Number(row.price_inr || 0),
    priceUsd: Number(row.price_usd || 0),
    version: row.version || '',
    updatedAt: row.updated_at || '',
    license: row.license || 'Open Playbook (@opskitai)',
    archiveName: row.archive_name || '',
    fileSize: row.file_size || '',
    summary: row.summary || '',
    stack: safeJsonParse(row.stack_json, []),
    highlights: safeJsonParse(row.highlights_json, []),
    overview: safeJsonParse(row.overview_json, []),
    deliverables: safeJsonParse(row.deliverables_json, []),
    tables: safeJsonParse(row.tables_json, []),
    prompts: safeJsonParse(row.prompts_json, []),
    checklists: safeJsonParse(row.checklists_json, []),
    links: safeJsonParse(row.links_json, []),
    fileTree: safeJsonParse(row.file_tree_json, []),
    guide: safeJsonParse(row.guide_json, null),
    faqs: safeJsonParse(row.faqs_json, null),
    demoUrl: row.demo_url || '',
    downloadUrl: row.download_url || '',
    thumbnailUrl: row.thumbnail_url || '',
    statusBadge: row.status_badge || '',
    isLatest: Boolean(row.is_latest || row.status_badge === 'Latest'),
    published: row.published !== 0,
    sortOrder: Number(row.sort_order || 0),
  };

  if (includePrivate) {
    item.r2Key = row.r2_key || '';
    item.razorpayUrl = row.razorpay_url || '';
    item.dodoProductId = row.dodo_product_id || '';
  }

  return item;
}

export function rowToReel(row) {
  return {
    id: row.id,
    tag: row.tag,
    title: row.title,
    metric: row.metric || '',
    gradient: row.gradient || 'from-[#0F766E] via-[#115E59] to-[#134E4A]',
    videoUrl: row.video_url || '',
    posterUrl: row.poster_url || '',
    href: row.href || '',
    guideId: row.guide_id || '',
    isLatest: Boolean(row.is_latest),
    published: row.published !== 0,
    sortOrder: Number(row.sort_order || 0),
  };
}

export function stripPrivateFields(item) {
  if (!item) return null;
  const { r2Key, razorpayUrl, dodoProductId, stripeUrl, checkoutUrl, ...publicFields } = item;
  return publicFields;
}

function sortCatalogItems(items) {
  return [...items].sort((a, b) => {
    const latestDiff = Number(Boolean(b.isLatest)) - Number(Boolean(a.isLatest));
    if (latestDiff !== 0) return latestDiff;
    return Number(a.sortOrder || 0) - Number(b.sortOrder || 0);
  });
}

export async function getCatalogData(env, { includePrivate = false, includeUnpublished = false } = {}) {
  const staticItems = CATALOG_ITEMS.map((item, idx) => ({ ...item, sortOrder: idx, published: true }));
  const staticReels = REEL_HIGHLIGHTS.map((reel, idx) => ({ ...reel, sortOrder: idx, published: true }));

  if (!env?.DB) {
    return {
      source: 'static',
      items: includePrivate ? staticItems : staticItems.map(stripPrivateFields),
      reels: staticReels,
    };
  }

  try {
    const [prodRes, reelRes] = await Promise.all([
      env.DB.prepare('SELECT * FROM products').all(),
      env.DB.prepare('SELECT * FROM reels').all(),
    ]);

    const dbProducts = (prodRes?.results || []).map((r) => rowToProduct(r, { includePrivate }));
    const dbReels = (reelRes?.results || []).map(rowToReel);

    // Merge DB rows over static seed entries so newly added/edited D1 rows always win
    const productMap = new Map(
      (includePrivate ? staticItems : staticItems.map(stripPrivateFields)).map((item) => [item.id, item])
    );
    for (const p of dbProducts) {
      const staticMatch = productMap.get(p.id);
      productMap.set(p.id, {
        ...staticMatch,
        ...p,
        thumbnailUrl: p.thumbnailUrl || staticMatch?.thumbnailUrl || '',
        statusBadge: p.statusBadge || staticMatch?.statusBadge || '',
      });
    }

    const reelMap = new Map(staticReels.map((r) => [r.id, r]));
    for (const r of dbReels) {
      reelMap.set(r.id, r);
    }

    let items = Array.from(productMap.values());
    let reels = Array.from(reelMap.values());

    if (!includeUnpublished) {
      items = items.filter((i) => i.published !== false);
      reels = reels.filter((r) => r.published !== false);
    }

    return {
      source: dbProducts.length > 0 || dbReels.length > 0 ? 'd1+static' : 'static',
      items: sortCatalogItems(items),
      reels: sortCatalogItems(reels),
    };
  } catch (err) {
    console.error(JSON.stringify({ message: 'd1 catalog read fallback', error: String(err) }));
    return {
      source: 'static',
      items: includePrivate ? staticItems : staticItems.map(stripPrivateFields),
      reels: staticReels,
    };
  }
}

export async function getPrivateProductById(env, itemId, hints = {}) {
  const cleanId = String(itemId || '').trim();
  const { items } = await getCatalogData(env, { includePrivate: true, includeUnpublished: true });
  const matched = cleanId ? items.find((i) => i.id === cleanId) : null;

  const r2Key = String(matched?.r2Key || hints.r2Key || '').trim();
  if (!matched && !isSafeR2Key(r2Key)) return null;

  return {
    id: matched?.id || cleanId || 'opskitai-project',
    title: matched?.title || String(hints.title || 'OpsKitAI Digital Product').trim(),
    pricingType: matched?.pricingType || 'paid',
    priceInr: Number(matched?.priceInr || 0),
    priceUsd: Number(matched?.priceUsd || 0),
    archiveName: sanitizeFilename(
      matched?.archiveName || hints.archiveName || r2Key.split('/').pop(),
      'opskitai-project.zip'
    ),
    r2Key,
    razorpayUrl: matched?.razorpayUrl || '',
    dodoProductId: matched?.dodoProductId || '',
    checkoutUrl: matched?.checkoutUrl || '',
  };
}

export async function upsertProductInDb(env, data) {
  if (!env?.DB) throw new Error('D1 database binding DB is not configured.');
  await ensureD1Schema(env.DB);
  const nowIso = new Date().toISOString();
  const cleanId = String(data.id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-');
  if (!cleanId) throw new Error('Product id is required.');

  const r2Key = String(data.r2Key || '').trim();
  if (r2Key && !isSafeR2Key(r2Key)) {
    const err = new Error('Invalid r2Key format.');
    err.status = 400;
    throw err;
  }

  const downloadUrl = String(data.downloadUrl || '').trim();
  if (downloadUrl) {
    const dup = await env.DB.prepare(
      'SELECT id, title, category FROM products WHERE download_url = ?1 AND id != ?2 LIMIT 1'
    )
      .bind(downloadUrl, cleanId)
      .first();
    if (dup) {
      const err = new Error(
        `PDF "${downloadUrl}" already belongs to "${dup.title}" (${dup.category}). One PDF can only be in one section.`
      );
      err.status = 409;
      throw err;
    }
  }

  const statusBadge = String(data.statusBadge || '').trim();
  const isLatestFlag = Boolean(data.isLatest || statusBadge === 'Latest');

  await env.DB.prepare(
    `INSERT INTO products (
      id, title, category, pricing_type, price_inr, price_usd, version, updated_at,
      license, archive_name, file_size, summary, stack_json, highlights_json, overview_json,
      deliverables_json, tables_json, prompts_json, checklists_json, links_json, file_tree_json,
      guide_json, faqs_json, demo_url, download_url, r2_key, razorpay_url, dodo_product_id,
      is_latest, published, sort_order, created_at, modified_at, thumbnail_url, status_badge
    ) VALUES (
      ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
      ?9, ?10, ?11, ?12, ?13, ?14, ?15,
      ?16, ?17, ?18, ?19, ?20, ?21,
      ?22, ?23, ?24, ?25, ?26, ?27, ?28,
      ?29, ?30, ?31, ?32, ?32, ?33, ?34
    )
    ON CONFLICT(id) DO UPDATE SET
      title=?2, category=?3, pricing_type=?4, price_inr=?5, price_usd=?6, version=?7, updated_at=?8,
      license=?9, archive_name=?10, file_size=?11, summary=?12, stack_json=?13, highlights_json=?14,
      overview_json=?15, deliverables_json=?16, tables_json=?17, prompts_json=?18, checklists_json=?19,
      links_json=?20, file_tree_json=?21, guide_json=?22, faqs_json=?23, demo_url=?24, download_url=?25,
      r2_key=?26, razorpay_url=?27, dodo_product_id=?28, is_latest=?29, published=?30,
      sort_order=?31, modified_at=?32, thumbnail_url=?33, status_badge=?34`
  )
    .bind(
      cleanId,
      String(data.title || '').trim(),
      String(data.category || 'Project').trim(),
      data.pricingType === 'paid' ? 'paid' : 'free',
      Math.max(0, Number(data.priceInr || 0)),
      Math.max(0, Number(data.priceUsd || 0)),
      String(data.version || ''),
      String(data.updatedAt || nowIso.slice(0, 10)),
      String(data.license || 'Standard (@opskitai)'),
      String(data.archiveName || ''),
      String(data.fileSize || ''),
      String(data.summary || ''),
      JSON.stringify(Array.isArray(data.stack) ? data.stack : []),
      JSON.stringify(Array.isArray(data.highlights) ? data.highlights : []),
      JSON.stringify(Array.isArray(data.overview) ? data.overview : []),
      JSON.stringify(Array.isArray(data.deliverables) ? data.deliverables : []),
      JSON.stringify(Array.isArray(data.tables) ? data.tables : []),
      JSON.stringify(Array.isArray(data.prompts) ? data.prompts : []),
      JSON.stringify(Array.isArray(data.checklists) ? data.checklists : []),
      JSON.stringify(Array.isArray(data.links) ? data.links : []),
      JSON.stringify(Array.isArray(data.fileTree) ? data.fileTree : []),
      data.guide ? JSON.stringify(data.guide) : null,
      data.faqs ? JSON.stringify(data.faqs) : null,
      String(data.demoUrl || ''),
      String(data.downloadUrl || ''),
      r2Key,
      String(data.razorpayUrl || ''),
      String(data.dodoProductId || ''),
      isLatestFlag ? 1 : 0,
      data.published === false ? 0 : 1,
      Number(data.sortOrder || 0),
      nowIso,
      String(data.thumbnailUrl || '').trim(),
      statusBadge
    )
    .run();

  return cleanId;
}

export async function upsertReelInDb(env, data) {
  if (!env?.DB) throw new Error('D1 database binding DB is not configured.');
  await ensureD1Schema(env.DB);
  const nowIso = new Date().toISOString();
  const cleanId = String(data.id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-');
  if (!cleanId) throw new Error('Reel id is required.');

  await env.DB.prepare(
    `INSERT INTO reels (
      id, tag, title, metric, gradient, video_url, poster_url, href, guide_id,
      is_latest, published, sort_order, created_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)
    ON CONFLICT(id) DO UPDATE SET
      tag=?2, title=?3, metric=?4, gradient=?5, video_url=?6, poster_url=?7,
      href=?8, guide_id=?9, is_latest=?10, published=?11, sort_order=?12`
  )
    .bind(
      cleanId,
      String(data.tag || 'Showcase').trim(),
      String(data.title || '').trim(),
      String(data.metric || ''),
      String(data.gradient || 'from-[#0F766E] via-[#115E59] to-[#134E4A]'),
      String(data.videoUrl || ''),
      String(data.posterUrl || ''),
      String(data.href || ''),
      String(data.guideId || ''),
      data.isLatest ? 1 : 0,
      data.published === false ? 0 : 1,
      Number(data.sortOrder || 0),
      nowIso
    )
    .run();

  return cleanId;
}

async function ensureD1Schema(db) {
  if (!db) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL,
      pricing_type TEXT NOT NULL DEFAULT 'free', price_inr INTEGER NOT NULL DEFAULT 0,
      price_usd INTEGER NOT NULL DEFAULT 0, version TEXT DEFAULT '', updated_at TEXT DEFAULT '',
      license TEXT DEFAULT 'Open Playbook (@opskitai)', archive_name TEXT DEFAULT '',
      file_size TEXT DEFAULT '', summary TEXT NOT NULL DEFAULT '',
      stack_json TEXT NOT NULL DEFAULT '[]', highlights_json TEXT NOT NULL DEFAULT '[]',
      overview_json TEXT NOT NULL DEFAULT '[]', deliverables_json TEXT NOT NULL DEFAULT '[]',
      tables_json TEXT NOT NULL DEFAULT '[]', prompts_json TEXT NOT NULL DEFAULT '[]',
      checklists_json TEXT NOT NULL DEFAULT '[]', links_json TEXT NOT NULL DEFAULT '[]',
      file_tree_json TEXT NOT NULL DEFAULT '[]', guide_json TEXT DEFAULT NULL,
      faqs_json TEXT DEFAULT NULL, demo_url TEXT DEFAULT '', download_url TEXT DEFAULT '',
      thumbnail_url TEXT DEFAULT '', status_badge TEXT DEFAULT '',
      r2_key TEXT DEFAULT '', razorpay_url TEXT DEFAULT '', dodo_product_id TEXT DEFAULT '',
      is_latest INTEGER NOT NULL DEFAULT 0, published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, modified_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS reels (
      id TEXT PRIMARY KEY, tag TEXT NOT NULL, title TEXT NOT NULL, metric TEXT DEFAULT '',
      gradient TEXT NOT NULL DEFAULT 'from-[#0F766E] via-[#115E59] to-[#134E4A]',
      video_url TEXT DEFAULT '', poster_url TEXT DEFAULT '', href TEXT DEFAULT '',
      guide_id TEXT DEFAULT '', is_latest INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT, dedupe_key TEXT UNIQUE NOT NULL,
      order_id TEXT NOT NULL, provider TEXT NOT NULL, item_id TEXT NOT NULL,
      item_title TEXT NOT NULL, r2_key TEXT NOT NULL, email TEXT NOT NULL,
      currency TEXT NOT NULL, amount_minor INTEGER NOT NULL DEFAULT 0,
      amount_label TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'paid',
      email_sent INTEGER NOT NULL DEFAULT 0, resend_count INTEGER NOT NULL DEFAULT 0,
      last_sent_at TEXT DEFAULT NULL, created_at TEXT NOT NULL
    )`),
  ]);

  for (const colDef of [
    "ALTER TABLE products ADD COLUMN thumbnail_url TEXT DEFAULT ''",
    "ALTER TABLE products ADD COLUMN status_badge TEXT DEFAULT ''",
  ]) {
    try {
      await db.prepare(colDef).run();
    } catch {
      // Column already exists
    }
  }
}

export async function seedDefaultsIntoDb(env) {
  if (!env?.DB) throw new Error('D1 database binding DB is not configured.');
  await ensureD1Schema(env.DB);
  for (let i = 0; i < CATALOG_ITEMS.length; i += 1) {
    await upsertProductInDb(env, { ...CATALOG_ITEMS[i], sortOrder: i, published: true });
  }
  for (let i = 0; i < REEL_HIGHLIGHTS.length; i += 1) {
    await upsertReelInDb(env, { ...REEL_HIGHLIGHTS[i], sortOrder: i, published: true });
  }
  return { productsSeeded: CATALOG_ITEMS.length, reelsSeeded: REEL_HIGHLIGHTS.length };
}
