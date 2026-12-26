/**
 * Cloudflare Pages Function: POST /api/track
 * Lightweight privacy-safe visitor & item view/download telemetry endpoint.
 */

import { recordAnalyticsEvent } from '../../server/analyticsStore.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const referer = request.headers.get('Referer') || '';
    if (referer.includes('/admin')) {
      return Response.json({ ok: true, skipped: 'admin' }, { headers: { 'Cache-Control': 'no-store' } });
    }

    const raw = await request.text();
    if (!raw || raw.length > 1024) {
      return Response.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const body = JSON.parse(raw);
    if (body?.isAdmin) {
      return Response.json({ ok: true, skipped: 'admin' }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const result = await recordAnalyticsEvent(env, request, body);
    return Response.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error(JSON.stringify({ message: 'track event failed', error: String(error) }));
    return Response.json({ ok: false }, { status: 200 });
  }
}
