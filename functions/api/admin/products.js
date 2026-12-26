/**
 * Cloudflare Pages Function: /api/admin/products
 * POST   -> create or update product in D1
 * DELETE -> delete product (or tombstone static seed) by `?id=...`
 */

import { deleteProductInDb, upsertProductInDb } from '../../../server/catalogStore.js';
import { verifyAdminRequest, verifySameOriginRequest } from '../../../server/delivery.js';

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
    if (!body?.title || !body?.id) {
      return Response.json(
        { error: 'Product id and title are required.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const mode = body?.mode === 'create' ? 'create' : 'upsert';
    const id = await upsertProductInDb(env, body, { mode });
    return Response.json({ ok: true, id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin product save failed', error: String(error) }));
    const status = Number.isInteger(error?.status) ? error.status : 500;
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to save product.' },
      { status, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function onRequestDelete(context) {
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
    if (!env.DB) {
      return Response.json({ error: 'D1 DB binding missing.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
    const url = new URL(request.url);
    const id = await deleteProductInDb(env, url.searchParams.get('id'));
    return Response.json({ ok: true, id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin product delete failed', error: String(error) }));
    const status = Number.isInteger(error?.status) ? error.status : 500;
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to delete product.' },
      { status, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
