/**
 * Cloudflare Pages Function: GET /api/assets?key=public/...
 * Serves public admin-uploaded guide PDFs or reel media stored under `public/`
 * in R2. Strictly rejects `projects/` or any private key prefix.
 */

import { isSafeR2Key, sanitizeFilename } from '../../server/delivery.js';

export async function onRequestGet(context) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const key = (url.searchParams.get('key') || '').trim();

    if (!isSafeR2Key(key) || !key.startsWith('public/')) {
      return Response.json({ error: 'Forbidden asset key.' }, { status: 403 });
    }

    if (!env.PROJECTS_BUCKET) {
      return Response.json({ error: 'R2 bucket PROJECTS_BUCKET not bound.' }, { status: 503 });
    }

    const object = await env.PROJECTS_BUCKET.get(key);
    if (!object) {
      return Response.json({ error: 'Asset not found.' }, { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    const servedType = (headers.get('Content-Type') || 'application/octet-stream')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const safeInlineTypes = new Set([
      'image/png',
      'image/jpeg',
      'image/webp',
      'video/mp4',
      'video/webm',
      'application/pdf',
    ]);
    if (!safeInlineTypes.has(servedType)) {
      headers.set('Content-Type', 'application/octet-stream');
      const leaf = sanitizeFilename(key.split('/').pop(), 'download.bin');
      headers.set('Content-Disposition', `attachment; filename="${leaf}"`);
      headers.set('Content-Security-Policy', "sandbox; default-src 'none'; base-uri 'none'");
    } else {
      headers.set(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'none'; base-uri 'none'; frame-ancestors 'self'"
      );
    }
    headers.set('etag', object.httpEtag);
    headers.set('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cross-Origin-Resource-Policy', 'same-origin');

    return new Response(object.body, { status: 200, headers });
  } catch (error) {
    console.error(JSON.stringify({ message: 'assets handler failed', error: String(error) }));
    return Response.json({ error: 'Failed to serve asset.' }, { status: 500 });
  }
}
