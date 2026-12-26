/**
 * Cloudflare Pages Function: POST /api/admin/upload
 * Uploads verified files directly into R2 (`PROJECTS_BUCKET`):
 *   - scope=private -> `projects/<itemId>/<filename>` (paid .zip, downloaded only via signed token)
 *   - scope=public  -> `public/<folder>/<itemId>/<filename>` (images/videos/PDFs via `/api/assets`)
 */

import { verifyAdminRequest, verifySameOriginRequest } from '../../../server/delivery.js';
import {
  formatByteSize,
  MAX_UPLOAD_BYTES,
  readBoundedBody,
  validateUploadTarget,
  verifyUploadMagicBytes,
} from '../../../server/uploadValidation.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!verifySameOriginRequest(request, env)) {
    return Response.json(
      { error: 'Cross-origin upload rejected.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    if (!env.PROJECTS_BUCKET) {
      return Response.json(
        { error: 'PROJECTS_BUCKET R2 binding not configured.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const url = new URL(request.url);
    const target = validateUploadTarget({
      scope: url.searchParams.get('scope'),
      folder: url.searchParams.get('folder'),
      itemId: url.searchParams.get('itemId'),
      rawName: url.searchParams.get('filename') || 'upload.bin',
    });

    if (!target.ok) {
      return Response.json(
        { error: target.error },
        { status: target.status || 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const bytes = await readBoundedBody(request, MAX_UPLOAD_BYTES);
    if (!verifyUploadMagicBytes(bytes, target.rule)) {
      return Response.json(
        { error: `File contents do not match expected .${target.ext} format.` },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    await env.PROJECTS_BUCKET.put(target.key, bytes, {
      httpMetadata: { contentType: target.rule.contentType },
    });

    return Response.json(
      {
        ok: true,
        r2Key: target.scope === 'private' ? target.key : '',
        publicUrl: target.scope === 'public' ? `/api/assets?key=${encodeURIComponent(target.key)}` : '',
        filename: target.safeName,
        sizeLabel: formatByteSize(bytes.byteLength),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin upload failed', error: String(error) }));
    const status = Number.isInteger(error?.status) ? error.status : 500;
    return Response.json(
      { error: status < 500 && error?.message ? error.message : 'File upload failed.' },
      { status, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
