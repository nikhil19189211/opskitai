/**
 * Cloudflare Pages Function: POST /api/admin/upload
 * Uploads files directly into R2 (`PROJECTS_BUCKET`):
 *   - scope=private -> `projects/<itemId>/<filename>` (paid .zip, downloaded only via signed token)
 *   - scope=public  -> `public/<folder>/<filename>` (free PDF guides or reel MP4/JPG via `/api/assets`)
 */

import { isSafeR2Key, sanitizeFilename, verifyAdminRequest } from '../../../server/delivery.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    if (!env.PROJECTS_BUCKET) {
      return Response.json({ error: 'PROJECTS_BUCKET R2 binding not configured.' }, { status: 503 });
    }

    const url = new URL(request.url);
    const scope = url.searchParams.get('scope') === 'public' ? 'public' : 'private';
    const itemId = String(url.searchParams.get('itemId') || 'general')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-');
    const folder = String(url.searchParams.get('folder') || 'guides')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-');
    const rawName = url.searchParams.get('filename') || 'upload.bin';
    const safeName = sanitizeFilename(rawName, 'upload.bin').replace(/\s+/g, '-');
    if (scope === 'public' && /\.(html?|xhtml|js|mjs|cjs|php)$/i.test(safeName)) {
      return Response.json({ error: 'Executable web files cannot be uploaded as public assets.' }, { status: 400 });
    }

    const key = scope === 'public' ? `public/${folder}/${safeName}` : `projects/${itemId}/${safeName}`;
    if (!isSafeR2Key(key)) {
      return Response.json({ error: 'Invalid upload key.' }, { status: 400 });
    }

    const rawContentType = (request.headers.get('Content-Type') || 'application/octet-stream')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const contentType = /html|javascript|ecmascript|xml/.test(rawContentType) && rawContentType !== 'image/svg+xml'
      ? 'application/octet-stream'
      : rawContentType || 'application/octet-stream';
    const declaredSize = Number(url.searchParams.get('size') || request.headers.get('Content-Length') || 0);
    if (!request.body) {
      return Response.json({ error: 'Missing file body.' }, { status: 400 });
    }
    if (declaredSize > 100 * 1024 * 1024) {
      return Response.json({ error: 'File exceeds 100 MB Cloudflare upload cap.' }, { status: 413 });
    }

    await env.PROJECTS_BUCKET.put(key, request.body, {
      httpMetadata: { contentType },
    });

    const sizeLabel =
      declaredSize > 1024 * 1024
        ? `${(declaredSize / (1024 * 1024)).toFixed(1)} MB`
        : declaredSize > 0
          ? `${Math.max(1, Math.round(declaredSize / 1024))} KB`
          : '';

    return Response.json({
      ok: true,
      r2Key: scope === 'private' ? key : '',
      publicUrl: scope === 'public' ? `/api/assets?key=${encodeURIComponent(key)}` : '',
      filename: safeName,
      sizeLabel,
    });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin upload failed', error: String(error) }));
    return Response.json({ error: 'File upload failed.' }, { status: 500 });
  }
}
