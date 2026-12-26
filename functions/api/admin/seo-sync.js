/**
 * Cloudflare Pages Function: POST /api/admin/seo-sync
 * Pings IndexNow with all live published URLs from D1/catalog.
 */

import { getCatalogData } from '../../../server/catalogStore.js';
import { verifyAdminRequest, verifySameOriginRequest } from '../../../server/delivery.js';

const INDEXNOW_KEY = '7f3e9a2c4b8d41e09a6c5d1e8b2f4a7c';

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!verifySameOriginRequest(request, env)) {
    return Response.json(
      { error: 'Cross-origin request rejected.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const siteOrigin = (env?.PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/+$/g, '');
    const host = new URL(siteOrigin).host;
    const { items } = await getCatalogData(env, { includePrivate: false, includeUnpublished: false });

    const urlList = [
      `${siteOrigin}/`,
      ...items
        .filter((item) => item.downloadUrl?.startsWith('/') && !item.downloadUrl.startsWith('//'))
        .map((item) => `${siteOrigin}${item.downloadUrl}`),
    ];

    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: `${siteOrigin}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
    });

    return Response.json(
      {
        ok: res.ok,
        status: res.status,
        submitted: urlList.length,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin seo-sync failed', error: String(error) }));
    return Response.json(
      { error: 'IndexNow sync failed.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
