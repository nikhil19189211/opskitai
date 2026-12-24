/**
 * Cloudflare Pages Function: /api/admin/auth
 * GET    -> checks admin session status + backend binding readiness
 * POST   -> verifies ADMIN_PASSWORD via constant-time compare & sets HttpOnly cookie
 * DELETE -> clears admin session cookie
 */

import {
  buildAdminCookieHeader,
  constantTimeEqual,
  createAdminSessionToken,
  getAdminSigningSecret,
  verifyAdminRequest,
} from '../../../server/delivery.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  return Response.json(
    {
      authenticated: auth.ok,
      actor: auth.ok ? auth.actor : null,
      authConfigured: Boolean(env.ADMIN_PASSWORD && getAdminSigningSecret(env)),
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.ADMIN_PASSWORD) {
      return Response.json({ error: 'ADMIN_PASSWORD secret is not configured.' }, { status: 503 });
    }
    const secret = getAdminSigningSecret(env);
    if (!secret) {
      return Response.json(
        { error: 'ADMIN_SECRET or DOWNLOAD_SIGNING_SECRET is not configured.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const password = String(body?.password || '');

    if (!(await constantTimeEqual(password, env.ADMIN_PASSWORD))) {
      return Response.json({ error: 'Invalid admin password.' }, { status: 401 });
    }

    const token = await createAdminSessionToken(secret);
    const isHttps = new URL(request.url).protocol === 'https:';

    return Response.json(
      { ok: true },
      {
        status: 200,
        headers: {
          'Set-Cookie': buildAdminCookieHeader(token, 43200, isHttps),
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin login error', error: String(error) }));
    return Response.json({ error: 'Login failed.' }, { status: 500 });
  }
}

export async function onRequestDelete(context) {
  const isHttps = new URL(context.request.url).protocol === 'https:';
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        'Set-Cookie': buildAdminCookieHeader('', 0, isHttps),
        'Cache-Control': 'no-store',
      },
    }
  );
}
