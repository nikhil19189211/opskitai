/**
 * Cloudflare Pages Function: GET /api/download?token=...
 * Validates HMAC-SHA256 expiring download tokens and streams private archives
 * directly from Cloudflare R2 (`PROJECTS_BUCKET`), keeping paid files private.
 */

import { sanitizeFilename, verifySignedDownloadToken } from '../../server/delivery.js';

export async function onRequestGet(context) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const token = url.searchParams.get('token');

    if (!token) {
      return Response.json({ error: 'Missing download token.' }, { status: 400 });
    }

    const signingSecret = String(env.DOWNLOAD_SIGNING_SECRET || '').trim();
    if (!signingSecret) {
      console.error(JSON.stringify({ message: 'missing DOWNLOAD_SIGNING_SECRET', path: url.pathname }));
      return Response.json({ error: 'Download signer is not configured.' }, { status: 500 });
    }

    const verification = await verifySignedDownloadToken(token, signingSecret);
    if (!verification.valid) {
      const expired = verification.reason === 'expired';
      return Response.json(
        {
          error: expired
            ? 'Download link expired. Contact @opskitai with your Order ID for a fresh link.'
            : 'Invalid download link.',
          reason: verification.reason,
        },
        { status: expired ? 410 : 403 }
      );
    }

    if (!env.PROJECTS_BUCKET) {
      console.error(JSON.stringify({ message: 'missing PROJECTS_BUCKET binding', path: url.pathname }));
      return Response.json({ error: 'Private R2 storage bucket is not bound.' }, { status: 503 });
    }

    const { payload } = verification;
    const object = await env.PROJECTS_BUCKET.get(payload.r2Key);
    if (!object) {
      console.error(
        JSON.stringify({
          message: 'r2 object missing',
          r2Key: payload.r2Key,
          orderId: payload.orderId,
        })
      );
      return Response.json({ error: 'Project archive not found in storage.' }, { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    const defaultType = String(payload.r2Key || payload.archiveName || '').toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : 'application/zip';
    headers.set('Content-Type', headers.get('Content-Type') || defaultType);
    headers.set(
      'Content-Disposition',
      `attachment; filename="${sanitizeFilename(payload.archiveName)}"`
    );
    headers.set('Cache-Control', 'private, no-store');
    headers.set('X-Content-Type-Options', 'nosniff');

    console.log(
      JSON.stringify({
        message: 'r2 download served',
        itemId: payload.itemId,
        orderId: payload.orderId,
      })
    );

    return new Response(object.body, { status: 200, headers });
  } catch (error) {
    console.error(
      JSON.stringify({
        message: 'download handler failed',
        error: error instanceof Error ? error.message : String(error),
      })
    );
    return Response.json({ error: 'Failed to serve project archive.' }, { status: 500 });
  }
}
