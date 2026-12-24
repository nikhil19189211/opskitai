/**
 * Cloudflare Pages Function: /api/admin/reels
 * POST   -> create or update showcase reel in D1
 * DELETE -> delete reel by `?id=...`
 */

import { upsertReelInDb } from '../../../server/catalogStore.js';
import { verifyAdminRequest } from '../../../server/delivery.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    if (!body?.id || !body?.title) {
      return Response.json({ error: 'Reel id and title are required.' }, { status: 400 });
    }
    const id = await upsertReelInDb(env, body);
    return Response.json({ ok: true, id });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin reel save failed', error: String(error) }));
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to save reel.' },
      { status: 500 }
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

    await env.DB.prepare('DELETE FROM reels WHERE id = ?1').bind(id).run();
    return Response.json({ ok: true, id });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin reel delete failed', error: String(error) }));
    return Response.json({ error: 'Failed to delete reel.' }, { status: 500 });
  }
}
