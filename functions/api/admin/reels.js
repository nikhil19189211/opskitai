/**
 * Cloudflare Pages Function: /api/admin/reels
 * POST   -> create or update showcase reel in D1
 * DELETE -> delete reel (or tombstone static seed) by `?id=...`
 */

import { deleteReelInDb, upsertReelInDb } from '../../../server/catalogStore.js';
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
    if (!body?.id || !body?.title) {
      return Response.json(
        { error: 'Reel id and title are required.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const mode = body?.mode === 'create' ? 'create' : 'upsert';
    const id = await upsertReelInDb(env, body, { mode });
    return Response.json({ ok: true, id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin reel save failed', error: String(error) }));
    const status = Number.isInteger(error?.status) ? error.status : 500;
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to save reel.' },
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
    const id = await deleteReelInDb(env, url.searchParams.get('id'));
    return Response.json({ ok: true, id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin reel delete failed', error: String(error) }));
    const status = Number.isInteger(error?.status) ? error.status : 500;
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to delete reel.' },
      { status, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
