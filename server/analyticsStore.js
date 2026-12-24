/**
 * Privacy-safe Cloudflare D1 analytics store for OpsKitAI.
 * Stores aggregated daily rollups, per-item view/download counters, and
 * country breakdowns with daily-salted non-PII SHA-256 visitor hashes.
 */

const VALID_EVENTS = new Set([
  'page_view',
  'item_view',
  'item_download',
  'checkout_open',
  'reel_click',
]);

const BOT_UA_RE = /bot|crawl|spider|slurp|bingpreview|lighthouse|pagespeed|headless|curl|wget|python-requests/i;

function getUtcDay(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function getCutoffDay(days) {
  if (!days || days <= 0) return '';
  const d = new Date(Date.now() - (days - 1) * 86400 * 1000);
  return getUtcDay(d);
}

export function sanitizeAnalyticsId(raw) {
  const clean = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '');
  return clean.slice(0, 80);
}

async function computeDailyVisitorHash(day, request, secret) {
  const ip =
    request?.headers?.get('CF-Connecting-IP') ||
    request?.headers?.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  const ua = (request?.headers?.get('User-Agent') || '').slice(0, 160);
  const data = new TextEncoder().encode(`${day}|${ip}|${ua}|${secret || 'opskitai-analytics-salt'}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function ensureAnalyticsSchema(db) {
  if (!db) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS analytics_daily (
      day TEXT PRIMARY KEY,
      page_views INTEGER NOT NULL DEFAULT 0,
      unique_visitors INTEGER NOT NULL DEFAULT 0,
      item_views INTEGER NOT NULL DEFAULT 0,
      item_downloads INTEGER NOT NULL DEFAULT 0,
      checkout_opens INTEGER NOT NULL DEFAULT 0,
      reel_clicks INTEGER NOT NULL DEFAULT 0
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS analytics_items (
      day TEXT NOT NULL,
      item_id TEXT NOT NULL,
      views INTEGER NOT NULL DEFAULT 0,
      downloads INTEGER NOT NULL DEFAULT 0,
      checkouts INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day, item_id)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS analytics_countries (
      day TEXT NOT NULL,
      country TEXT NOT NULL,
      visits INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day, country)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS analytics_seen (
      day TEXT NOT NULL,
      visitor_hash TEXT NOT NULL,
      PRIMARY KEY (day, visitor_hash)
    )`),
  ]);
}

export async function recordAnalyticsEvent(env, request, payload) {
  if (!env?.DB) return { skipped: 'no-db' };

  const ua = request?.headers?.get('User-Agent') || '';
  if (BOT_UA_RE.test(ua)) return { skipped: 'bot' };

  const event = String(payload?.event || '').trim();
  if (!VALID_EVENTS.has(event)) return { skipped: 'invalid-event' };

  const day = getUtcDay();
  const itemId = sanitizeAnalyticsId(payload?.itemId);
  const rawCountry = String(request?.cf?.country || payload?.country || 'XX')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  const country = rawCountry.length === 2 ? rawCountry : 'XX';

  await ensureAnalyticsSchema(env.DB);

  if (event === 'page_view') {
    const visitorHash = await computeDailyVisitorHash(
      day,
      request,
      env.DOWNLOAD_SIGNING_SECRET
    );
    const seenRes = await env.DB.prepare(
      `INSERT INTO analytics_seen (day, visitor_hash) VALUES (?1, ?2)
       ON CONFLICT(day, visitor_hash) DO NOTHING`
    )
      .bind(day, visitorHash)
      .run();

    const isUnique = Number(seenRes?.meta?.changes || 0) > 0 ? 1 : 0;

    await env.DB.prepare(
      `INSERT INTO analytics_daily (day, page_views, unique_visitors)
       VALUES (?1, 1, ?2)
       ON CONFLICT(day) DO UPDATE SET
         page_views = page_views + 1,
         unique_visitors = unique_visitors + ?2`
    )
      .bind(day, isUnique)
      .run();

    if (isUnique) {
      await env.DB.prepare(
        `INSERT INTO analytics_countries (day, country, visits)
         VALUES (?1, ?2, 1)
         ON CONFLICT(day, country) DO UPDATE SET visits = visits + 1`
      )
        .bind(day, country)
        .run();
    }

    // Prune seen hashes older than 30 days to keep table compact
    const pruneBefore = getCutoffDay(30);
    if (pruneBefore) {
      await env.DB.prepare('DELETE FROM analytics_seen WHERE day < ?1').bind(pruneBefore).run();
    }

    return { ok: true, unique: Boolean(isUnique) };
  }

  if (event === 'reel_click') {
    await env.DB.prepare(
      `INSERT INTO analytics_daily (day, reel_clicks)
       VALUES (?1, 1)
       ON CONFLICT(day) DO UPDATE SET reel_clicks = reel_clicks + 1`
    )
      .bind(day)
      .run();
    return { ok: true };
  }

  if (!itemId) return { skipped: 'missing-item' };

  const colDaily =
    event === 'item_download'
      ? 'item_downloads'
      : event === 'checkout_open'
        ? 'checkout_opens'
        : 'item_views';

  const colItem =
    event === 'item_download'
      ? 'downloads'
      : event === 'checkout_open'
        ? 'checkouts'
        : 'views';

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO analytics_daily (day, ${colDaily})
       VALUES (?1, 1)
       ON CONFLICT(day) DO UPDATE SET ${colDaily} = ${colDaily} + 1`
    ).bind(day),
    env.DB.prepare(
      `INSERT INTO analytics_items (day, item_id, ${colItem})
       VALUES (?1, ?2, 1)
       ON CONFLICT(day, item_id) DO UPDATE SET ${colItem} = ${colItem} + 1`
    ).bind(day, itemId),
  ]);

  return { ok: true };
}

export async function getAnalyticsDashboard(env, { range = '30d' } = {}) {
  const days = range === '7d' ? 7 : range === 'all' ? 0 : 30;
  const empty = {
    range: days === 7 ? '7d' : days === 0 ? 'all' : '30d',
    summary: {
      todayVisitors: 0,
      todayPageViews: 0,
      uniqueVisitors: 0,
      pageViews: 0,
      itemViews: 0,
      itemDownloads: 0,
      checkoutOpens: 0,
      reelClicks: 0,
    },
    dailySeries: [],
    byItem: {},
    topCountries: [],
  };

  if (!env?.DB) return empty;
  await ensureAnalyticsSchema(env.DB);

  const today = getUtcDay();
  const cutoff = getCutoffDay(days);

  const todayRow = await env.DB.prepare(
    'SELECT page_views, unique_visitors FROM analytics_daily WHERE day = ?1'
  )
    .bind(today)
    .first();

  const dailyQuery = cutoff
    ? env.DB.prepare(
        `SELECT day, page_views, unique_visitors, item_views, item_downloads, checkout_opens, reel_clicks
         FROM analytics_daily WHERE day >= ?1 ORDER BY day ASC`
      ).bind(cutoff)
    : env.DB.prepare(
        `SELECT day, page_views, unique_visitors, item_views, item_downloads, checkout_opens, reel_clicks
         FROM analytics_daily ORDER BY day ASC`
      );

  const itemsQuery = cutoff
    ? env.DB.prepare(
        `SELECT item_id, SUM(views) AS views, SUM(downloads) AS downloads, SUM(checkouts) AS checkouts
         FROM analytics_items WHERE day >= ?1 GROUP BY item_id`
      ).bind(cutoff)
    : env.DB.prepare(
        `SELECT item_id, SUM(views) AS views, SUM(downloads) AS downloads, SUM(checkouts) AS checkouts
         FROM analytics_items GROUP BY item_id`
      );

  const countriesQuery = cutoff
    ? env.DB.prepare(
        `SELECT country, SUM(visits) AS visits
         FROM analytics_countries WHERE day >= ?1 GROUP BY country ORDER BY visits DESC LIMIT 8`
      ).bind(cutoff)
    : env.DB.prepare(
        `SELECT country, SUM(visits) AS visits
         FROM analytics_countries GROUP BY country ORDER BY visits DESC LIMIT 8`
      );

  const [dailyRes, itemsRes, countriesRes] = await Promise.all([
    dailyQuery.all(),
    itemsQuery.all(),
    countriesQuery.all(),
  ]);

  const dailyRows = dailyRes?.results || [];
  let pageViews = 0;
  let uniqueVisitors = 0;
  let itemViews = 0;
  let itemDownloads = 0;
  let checkoutOpens = 0;
  let reelClicks = 0;

  for (const r of dailyRows) {
    pageViews += Number(r.page_views || 0);
    uniqueVisitors += Number(r.unique_visitors || 0);
    itemViews += Number(r.item_views || 0);
    itemDownloads += Number(r.item_downloads || 0);
    checkoutOpens += Number(r.checkout_opens || 0);
    reelClicks += Number(r.reel_clicks || 0);
  }

  const byItem = {};
  for (const r of itemsRes?.results || []) {
    byItem[r.item_id] = {
      views: Number(r.views || 0),
      downloads: Number(r.downloads || 0),
      checkouts: Number(r.checkouts || 0),
    };
  }

  return {
    range: empty.range,
    summary: {
      todayVisitors: Number(todayRow?.unique_visitors || 0),
      todayPageViews: Number(todayRow?.page_views || 0),
      uniqueVisitors,
      pageViews,
      itemViews,
      itemDownloads,
      checkoutOpens,
      reelClicks,
    },
    dailySeries: dailyRows.slice(-14).map((r) => ({
      day: r.day,
      uniqueVisitors: Number(r.unique_visitors || 0),
      pageViews: Number(r.page_views || 0),
      itemViews: Number(r.item_views || 0),
      itemDownloads: Number(r.item_downloads || 0),
    })),
    byItem,
    topCountries: (countriesRes?.results || []).map((r) => ({
      country: r.country,
      visits: Number(r.visits || 0),
    })),
  };
}
