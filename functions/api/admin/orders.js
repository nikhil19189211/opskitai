/**
 * Cloudflare Pages Function: /api/admin/orders
 * GET  -> list/search orders in D1
 * POST -> 1-click resend download link to buyer email by orderId
 */

import { resendOrderDownload, verifyAdminRequest, verifySameOriginRequest } from '../../../server/delivery.js';

function escapeLikePattern(str) {
  return str.replace(/[\\%_]/g, '\\$&');
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  if (!env.DB) {
    return Response.json({ orders: [] }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }

  const url = new URL(request.url);
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();

  const res = q
    ? await env.DB.prepare(
        `SELECT * FROM orders
         WHERE lower(email) LIKE ?1 ESCAPE '\\' OR lower(order_id) LIKE ?1 ESCAPE '\\' OR lower(item_id) LIKE ?1 ESCAPE '\\'
         ORDER BY created_at DESC LIMIT 200`
      )
        .bind(`%${escapeLikePattern(q)}%`)
        .all()
    : await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200').all();

  return Response.json({ orders: res?.results || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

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
    const body = await request.json();
    const orderId = String(body?.orderId || '').trim();
    const result = await resendOrderDownload({
      env,
      orderId,
      email: '',
      requestOrigin: new URL(request.url).origin,
      requireEmailMatch: false,
    });

    if (!result.ok) {
      return Response.json(
        { error: result.reason },
        { status: result.status || 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return Response.json(
      { ok: true, orderId: result.orderId, email: result.email },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin order resend failed', error: String(error) }));
    return Response.json(
      { error: 'Failed to resend link.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
