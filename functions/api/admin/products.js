/**
 * Cloudflare Pages Function: /api/admin/products
 * POST   -> create or update product in D1
 * DELETE -> delete product by `?id=...`
 */

import { upsertProductInDb } from '../../../server/catalogStore.js';
import { verifyAdminRequest } from '../../../server/delivery.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    if (!body?.title || !body?.id) {
      return Response.json({ error: 'Product id and title are required.' }, { status: 400 });
    }
    const id = await upsertProductInDb(env, body);
    return Response.json({ ok: true, id });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin product save failed', error: String(error) }));
    const status = Number.isInteger(error?.status) ? error.status : 500;
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to save product.' },
      { status }
    );
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    if (!env.DB) return Response.json({ error: 'D1 DB binding missing.' }, { status: 503 });
    const url = new URL(request.url);
    const id = String(url.searchParams.get('id') || '').trim();
    if (!id) return Response.json({ error: 'Missing id.' }, { status: 400 });

    await env.DB.prepare('DELETE FROM products WHERE id = ?1').bind(id).run();
    return Response.json({ ok: true, id });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin product delete failed', error: String(error) }));
    return Response.json({ error: 'Failed to delete product.' }, { status: 500 });
  }
}
