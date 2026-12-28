/**
 * Cloudflare Pages Dynamic Route: GET /item/:id
 * Serves the SPA HTML shell with item-specific title, description, canonical URL,
 * and Open Graph / Twitter preview tags so shared `/item/<slug>` links work with
 * HTTP 200 and rich social previews for both static and D1-added items.
 */

import { getCatalogData } from '../../server/catalogStore.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function replaceTag(html, regex, replacement) {
  return regex.test(html) ? html.replace(regex, replacement) : html;
}

function resolveOgImageUrl(item, siteOrigin) {
  const thumb = String(item?.thumbnailUrl || '').trim();
  if (thumb && !thumb.toLowerCase().endsWith('.svg')) {
    if (thumb.startsWith('/') && !thumb.startsWith('//')) {
      return `${siteOrigin}${thumb}`;
    }
    if (/^https?:\/\//i.test(thumb)) {
      return thumb;
    }
  }
  return `${siteOrigin}/opskitai-avatar.jpg`;
}

export function renderItemHtml(baseHtml, item, siteOrigin = 'https://opskitai.pages.dev') {
  const cleanOrigin = String(siteOrigin || 'https://opskitai.pages.dev').replace(/\/+$/g, '');
  const itemUrl = `${cleanOrigin}/item/${encodeURIComponent(item.id)}`;
  const rawDesc =
    String(item.summary || '').trim() ||
    `${item.category} on OpsKitAI (@opskitai) — inspect folder tree, setup details & instant access.`;
  const pageTitle = `${item.title} — OpsKitAI`;
  const ogImage = resolveOgImageUrl(item, cleanOrigin);

  let html = String(baseHtml || '');
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(pageTitle)}</title>`);
  html = replaceTag(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(rawDesc)}" />`
  );
  html = replaceTag(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${escapeHtml(itemUrl)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${escapeHtml(itemUrl)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(rawDesc)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtml(rawDesc)}" />`
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`
  );

  const noscriptBody = `
    <main style="max-width:760px;margin:0 auto;padding:2rem 1rem;font-family:system-ui,sans-serif;color:#1C1917;">
      <p><a href="/">Back to OpsKitAI Catalog</a></p>
      <h1>${escapeHtml(item.title)}</h1>
      <p>${escapeHtml(rawDesc)}</p>
      <p>Category: ${escapeHtml(item.category)}</p>
    </main>
  `.trim();

  html = replaceTag(html, /<noscript>[\s\S]*?<\/noscript>/, `<noscript>${noscriptBody}</noscript>`);
  return html;
}

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const itemId = decodeURIComponent(String(rawId || '')).trim();
  const origin = (String(env?.PUBLIC_SITE_URL || '').trim() || new URL(request.url).origin).replace(/\/+$/g, '');

  const { items } = await getCatalogData(env, { includePrivate: false, includeUnpublished: false });
  const matched = itemId ? items.find((i) => i.id === itemId) : null;

  if (!env?.ASSETS || typeof env.ASSETS.fetch !== 'function') {
    if (!matched) {
      return new Response('Item not found', { status: 404 });
    }
    return Response.json({ item: matched }, { status: 200 });
  }

  if (!matched) {
    const notFoundAsset = await env.ASSETS.fetch(new Request(new URL('/404.html', request.url)));
    return new Response(notFoundAsset.body, {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  const baseAsset = await env.ASSETS.fetch(new Request(new URL('/', request.url)));
  const baseHtml = await baseAsset.text();
  const html = renderItemHtml(baseHtml, matched, origin);

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=120',
    },
  });
}
