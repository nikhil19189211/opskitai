/**
 * Server catalog + D1 store for OpsKitAI.
 * Keeps `r2Key`, `razorpayUrl`, and `dodoProductId` strictly in backend APIs
 * when serving public catalog payloads (`/api/catalog`), while letting
 * checkout, webhooks, and the `/admin` panel manage products, reels & orders.
 */

import { CATALOG_ITEMS, CATEGORIES, REEL_HIGHLIGHTS } from '../src/data/catalog.js';
import { isSafeR2Key, sanitizeFilename } from './delivery.js';

const DEFAULT_REEL_GRADIENT = 'from-[#0F766E] via-[#115E59] to-[#134E4A]';
const SAFE_GRADIENT_RE = /^[a-z0-9\s\-#\[\]\/:]+$/i;

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function normalizeCatalogSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function validateCatalogUrl(rawUrl, fieldLabel, { allowRelative = true } = {}) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) {
    const err = new Error(`${fieldLabel} contains invalid control characters.`);
    err.status = 400;
    throw err;
  }
  if (allowRelative && trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      const err = new Error(`${fieldLabel} cannot use protocol-relative paths.`);
      err.status = 400;
      throw err;
    }
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fall through to error
  }
  const err = new Error(`${fieldLabel} must be a valid https:// URL${allowRelative ? ' or /path' : ''}.`);
  err.status = 400;
  throw err;
}

function parseNonNegativeNumber(raw, fieldLabel, fallback = 0) {
  if (raw === '' || raw === null || raw === undefined) return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    const err = new Error(`${fieldLabel} must be a non-negative number.`);
    err.status = 400;
    throw err;
  }
  return num;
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
    deleted: Boolean(row.deleted),
    sortOrder: Number(row.sort_order || 0),
    createdAt: row.created_at || '',
    modifiedAt: row.modified_at || '',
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
    gradient: row.gradient || DEFAULT_REEL_GRADIENT,
    videoUrl: row.video_url || '',
    posterUrl: row.poster_url || '',
    href: row.href || '',
    guideId: row.guide_id || '',
    isLatest: Boolean(row.is_latest),
    published: row.published !== 0,
    deleted: Boolean(row.deleted),
    sortOrder: Number(row.sort_order || 0),
    createdAt: row.created_at || '',
  };
}

export function stripPrivateFields(item) {
  if (!item) return null;
  const { r2Key, razorpayUrl, dodoProductId, stripeUrl, checkoutUrl, ...publicFields } = item;
  return publicFields;
}

function parseTimestampMs(raw) {
  if (!raw || typeof raw !== 'string') return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

export function sortCatalogItems(items) {
  return [...items].sort((a, b) => {
    const orderDiff = Number(a.sortOrder || 0) - Number(b.sortOrder || 0);
    if (orderDiff !== 0) return orderDiff;
    const timeDiff =
      parseTimestampMs(b.createdAt || b.modifiedAt) - parseTimestampMs(a.createdAt || a.modifiedAt);
    if (timeDiff !== 0) return timeDiff;
    return Number(Boolean(b.isLatest)) - Number(Boolean(a.isLatest));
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
      if (p.deleted) {
        productMap.delete(p.id);
        continue;
      }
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
      if (r.deleted) {
        reelMap.delete(r.id);
        continue;
      }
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
  const cleanTitle = String(hints.title || '').trim().toLowerCase();
  const { items } = await getCatalogData(env, { includePrivate: true, includeUnpublished: true });
  let matched = cleanId ? items.find((i) => i.id === cleanId) : null;
  if (!matched && cleanTitle) {
    matched = items.find((i) => String(i.title || '').trim().toLowerCase() === cleanTitle) || null;
  }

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

export async function upsertProductInDb(env, data, { mode = 'upsert' } = {}) {
  if (!env?.DB) throw new Error('D1 database binding DB is not configured.');
  await ensureD1Schema(env.DB);
  const nowIso = new Date().toISOString();
  const cleanId = normalizeCatalogSlug(data.id);
  if (!cleanId) {
    const err = new Error('Product slug id is required (lowercase letters, numbers, hyphens).');
    err.status = 400;
    throw err;
  }

  const cleanTitle = String(data.title || '').trim();
  if (!cleanTitle) {
    const err = new Error('Product title is required.');
    err.status = 400;
    throw err;
  }

  const rawCategory = String(data.category || CATEGORIES[0] || 'Guide').trim();
  const category = CATEGORIES.includes(rawCategory) ? rawCategory : CATEGORIES[0] || 'Guide';

  if (mode === 'create') {
    const existingDb = await env.DB.prepare('SELECT id, deleted FROM products WHERE id = ?1 LIMIT 1')
      .bind(cleanId)
      .first();
    const existingStatic = CATALOG_ITEMS.some((i) => i.id === cleanId);
    if ((existingDb && !existingDb.deleted) || (!existingDb && existingStatic)) {
      const err = new Error(`Product "${cleanId}" already exists. Edit the existing item or choose a new slug.`);
      err.status = 409;
      throw err;
    }
  }

  const r2Key = String(data.r2Key || '').trim();
  if (r2Key && !isSafeR2Key(r2Key)) {
    const err = new Error('Invalid r2Key format.');
    err.status = 400;
    throw err;
  }

  const downloadUrl = validateCatalogUrl(data.downloadUrl, 'Download URL', { allowRelative: true });
  const demoUrl = validateCatalogUrl(data.demoUrl, 'Demo / Reel URL', { allowRelative: false });
  const thumbnailUrl = validateCatalogUrl(data.thumbnailUrl, 'Thumbnail URL', { allowRelative: true });
  const razorpayUrl = validateCatalogUrl(data.razorpayUrl, 'Razorpay URL', { allowRelative: false });

  const priceInr = Math.round(parseNonNegativeNumber(data.priceInr, 'India Price (INR)', 0));
  const priceUsd = parseNonNegativeNumber(data.priceUsd, 'Global Price (USD)', 0);
  const sortOrder = Math.round(parseNonNegativeNumber(data.sortOrder, 'Sort Order', 0));

  if (downloadUrl) {
    const dup = await env.DB.prepare(
      'SELECT id, title, category FROM products WHERE download_url = ?1 AND id != ?2 AND deleted = 0 LIMIT 1'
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

  const statusBadge = String(data.statusBadge || '').trim().slice(0, 40);
  const isLatestFlag = Boolean(data.isLatest || statusBadge === 'Latest');
  const createdAt = String(data.createdAt || '').trim() || nowIso;

  await env.DB.prepare(
    `INSERT INTO products (
      id, title, category, pricing_type, price_inr, price_usd, version, updated_at,
      license, archive_name, file_size, summary, stack_json, highlights_json, overview_json,
      deliverables_json, tables_json, prompts_json, checklists_json, links_json, file_tree_json,
      guide_json, faqs_json, demo_url, download_url, r2_key, razorpay_url, dodo_product_id,
      is_latest, published, deleted, sort_order, created_at, modified_at, thumbnail_url, status_badge
    ) VALUES (
      ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
      ?9, ?10, ?11, ?12, ?13, ?14, ?15,
      ?16, ?17, ?18, ?19, ?20, ?21,
      ?22, ?23, ?24, ?25, ?26, ?27, ?28,
      ?29, ?30, 0, ?31, ?35, ?32, ?33, ?34
    )
    ON CONFLICT(id) DO UPDATE SET
      title=?2, category=?3, pricing_type=?4, price_inr=?5, price_usd=?6, version=?7, updated_at=?8,
      license=?9, archive_name=?10, file_size=?11, summary=?12, stack_json=?13, highlights_json=?14,
      overview_json=?15, deliverables_json=?16, tables_json=?17, prompts_json=?18, checklists_json=?19,
      links_json=?20, file_tree_json=?21, guide_json=?22, faqs_json=?23, demo_url=?24, download_url=?25,
      r2_key=?26, razorpay_url=?27, dodo_product_id=?28, is_latest=?29, published=?30, deleted=0,
      sort_order=?31, modified_at=?32, thumbnail_url=?33, status_badge=?34`
  )
    .bind(
      cleanId,
      cleanTitle,
      category,
      data.pricingType === 'paid' ? 'paid' : 'free',
      priceInr,
      priceUsd,
      String(data.version || '').trim(),
      String(data.updatedAt || nowIso.slice(0, 10)),
      String(data.license || 'Open Playbook (@opskitai)').trim(),
      String(data.archiveName || '').trim(),
      String(data.fileSize || '').trim(),
      String(data.summary || '').trim(),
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
      demoUrl,
      downloadUrl,
      r2Key,
      razorpayUrl,
      String(data.dodoProductId || '').trim(),
      isLatestFlag ? 1 : 0,
      data.published === false ? 0 : 1,
      sortOrder,
      nowIso,
      thumbnailUrl,
      statusBadge,
      createdAt
    )
    .run();

  return cleanId;
}

export async function upsertReelInDb(env, data, { mode = 'upsert' } = {}) {
  if (!env?.DB) throw new Error('D1 database binding DB is not configured.');
  await ensureD1Schema(env.DB);
  const nowIso = new Date().toISOString();
  const cleanId = normalizeCatalogSlug(data.id);
  if (!cleanId) {
    const err = new Error('Reel id is required.');
    err.status = 400;
    throw err;
  }

  const cleanTitle = String(data.title || '').trim();
  if (!cleanTitle) {
    const err = new Error('Reel title is required.');
    err.status = 400;
    throw err;
  }

  if (mode === 'create') {
    const existingDb = await env.DB.prepare('SELECT id, deleted FROM reels WHERE id = ?1 LIMIT 1')
      .bind(cleanId)
      .first();
    const existingStatic = REEL_HIGHLIGHTS.some((r) => r.id === cleanId);
    if ((existingDb && !existingDb.deleted) || (!existingDb && existingStatic)) {
      const err = new Error(`Reel "${cleanId}" already exists. Edit the existing reel or choose a new ID.`);
      err.status = 409;
      throw err;
    }
  }

  const videoUrl = validateCatalogUrl(data.videoUrl, 'Video URL', { allowRelative: true });
  const posterUrl = validateCatalogUrl(data.posterUrl, 'Poster URL', { allowRelative: true });
  const href = validateCatalogUrl(data.href, 'Instagram Reel Link', { allowRelative: false });
  const rawGradient = String(data.gradient || '').trim();
  const gradient = rawGradient && SAFE_GRADIENT_RE.test(rawGradient) ? rawGradient : DEFAULT_REEL_GRADIENT;
  const sortOrder = Math.round(parseNonNegativeNumber(data.sortOrder, 'Sort Order', 0));
  const createdAt = String(data.createdAt || '').trim() || nowIso;

  await env.DB.prepare(
    `INSERT INTO reels (
      id, tag, title, metric, gradient, video_url, poster_url, href, guide_id,
      is_latest, published, deleted, sort_order, created_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 0, ?12, ?13)
    ON CONFLICT(id) DO UPDATE SET
      tag=?2, title=?3, metric=?4, gradient=?5, video_url=?6, poster_url=?7,
      href=?8, guide_id=?9, is_latest=?10, published=?11, deleted=0, sort_order=?12`
  )
    .bind(
      cleanId,
      String(data.tag || 'Showcase').trim(),
      cleanTitle,
      String(data.metric || '').trim(),
      gradient,
      videoUrl,
      posterUrl,
      href,
      String(data.guideId || '').trim(),
      data.isLatest ? 1 : 0,
      data.published === false ? 0 : 1,
      sortOrder,
      createdAt
    )
    .run();

  return cleanId;
}

export async function deleteProductInDb(env, rawId) {
  if (!env?.DB) throw new Error('D1 database binding DB is not configured.');
  await ensureD1Schema(env.DB);
  const id = String(rawId || '').trim();
  if (!id) {
    const err = new Error('Missing id.');
    err.status = 400;
    throw err;
  }

  const staticItem = CATALOG_ITEMS.find((i) => i.id === id);
  if (staticItem) {
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO products (
        id, title, category, pricing_type, published, deleted, created_at, modified_at
      ) VALUES (?1, ?2, ?3, ?4, 0, 1, ?5, ?5)
      ON CONFLICT(id) DO UPDATE SET deleted = 1, published = 0, modified_at = ?5`
    )
      .bind(id, staticItem.title, staticItem.category, staticItem.pricingType || 'free', nowIso)
      .run();
  } else {
    await env.DB.prepare('DELETE FROM products WHERE id = ?1').bind(id).run();
  }
  return id;
}

export async function deleteReelInDb(env, rawId) {
  if (!env?.DB) throw new Error('D1 database binding DB is not configured.');
  await ensureD1Schema(env.DB);
  const id = String(rawId || '').trim();
  if (!id) {
    const err = new Error('Missing id.');
    err.status = 400;
    throw err;
  }

  const staticReel = REEL_HIGHLIGHTS.find((r) => r.id === id);
  if (staticReel) {
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO reels (
        id, tag, title, published, deleted, created_at
      ) VALUES (?1, ?2, ?3, 0, 1, ?4)
      ON CONFLICT(id) DO UPDATE SET deleted = 1, published = 0`
    )
      .bind(id, staticReel.tag || 'Showcase', staticReel.title, nowIso)
      .run();
  } else {
    await env.DB.prepare('DELETE FROM reels WHERE id = ?1').bind(id).run();
  }
  return id;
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
      deleted INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, modified_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS reels (
      id TEXT PRIMARY KEY, tag TEXT NOT NULL, title TEXT NOT NULL, metric TEXT DEFAULT '',
      gradient TEXT NOT NULL DEFAULT 'from-[#0F766E] via-[#115E59] to-[#134E4A]',
      video_url TEXT DEFAULT '', poster_url TEXT DEFAULT '', href TEXT DEFAULT '',
      guide_id TEXT DEFAULT '', is_latest INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1, deleted INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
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
    'ALTER TABLE products ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE reels ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0',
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
  const seedBaseMs = Date.UTC(2025, 0, 1);
  for (let i = 0; i < CATALOG_ITEMS.length; i += 1) {
    const seedCreatedAt = new Date(seedBaseMs + (CATALOG_ITEMS.length - i) * 1000).toISOString();
    await upsertProductInDb(env, {
      ...CATALOG_ITEMS[i],
      sortOrder: i,
      published: true,
      createdAt: seedCreatedAt,
    });
  }
  for (let i = 0; i < REEL_HIGHLIGHTS.length; i += 1) {
    const seedCreatedAt = new Date(seedBaseMs + (REEL_HIGHLIGHTS.length - i) * 1000).toISOString();
    await upsertReelInDb(env, {
      ...REEL_HIGHLIGHTS[i],
      sortOrder: i,
      published: true,
      createdAt: seedCreatedAt,
    });
  }
  return { productsSeeded: CATALOG_ITEMS.length, reelsSeeded: REEL_HIGHLIGHTS.length };
}
