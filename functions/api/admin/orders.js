/**
 * Cloudflare Pages Function: /api/admin/orders
 * GET  -> list/search orders in D1
 * POST -> 1-click resend download link to buyer email by orderId
 */

import { resendOrderDownload, verifyAdminRequest } from '../../../server/delivery.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  if (!env.DB) return Response.json({ orders: [] }, { status: 200 });

  const url = new URL(request.url);
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();

  const res = q
    ? await env.DB.prepare(
        `SELECT * FROM orders
         WHERE lower(email) LIKE ?1 OR lower(order_id) LIKE ?1 OR lower(item_id) LIKE ?1
         ORDER BY created_at DESC LIMIT 100`
      )
        .bind(`%${q}%`)
        .all()
    : await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100').all();

  return Response.json({ orders: res?.results || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });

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
      return Response.json({ error: result.reason }, { status: result.status || 400 });
    }
    return Response.json({ ok: true, orderId: result.orderId, email: result.email });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin order resend failed', error: String(error) }));
    return Response.json({ error: 'Failed to resend link.' }, { status: 500 });
  }
}
