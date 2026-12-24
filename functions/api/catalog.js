/**
 * Cloudflare Pages Function: GET /api/catalog
 * Returns public catalog items & reels (D1 merged with static defaults),
 * stripping private fields (`r2Key`, `razorpayUrl`, `dodoProductId`).
 */

import { getCatalogData } from '../../server/catalogStore.js';

export async function onRequestGet(context) {
  try {
    const data = await getCatalogData(context.env, { includePrivate: false, includeUnpublished: false });
    return Response.json(data, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error(JSON.stringify({ message: 'catalog api failed', error: String(error) }));
    return Response.json({ error: 'Failed to load catalog.' }, { status: 500 });
  }
}
