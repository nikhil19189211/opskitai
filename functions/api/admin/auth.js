/**
 * Cloudflare Pages Function: /api/admin/auth
 * GET    -> checks admin session status + backend binding readiness
 * POST   -> verifies ADMIN_PASSWORD via constant-time compare (rate-limited) & sets HttpOnly cookie
 * DELETE -> revokes admin session server-side & clears session cookie
 */

import {
  buildAdminCookieHeader,
  checkAdminLoginRateLimit,
  clearAdminLoginFailures,
  constantTimeEqual,
  getAdminSigningSecret,
  issueAdminSessionForLogin,
  recordAdminLoginFailure,
  revokeAdminSession,
  verifyAdminRequest,
  verifySameOriginRequest,
} from '../../../server/delivery.js';

function readCookieValue(cookieHeader, name) {
  if (!cookieHeader) return '';
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    if (pair.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return '';
      }
    }
  }
  return '';
}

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

  if (!verifySameOriginRequest(request, env)) {
    return Response.json(
      { error: 'Cross-origin admin authentication request rejected.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    if (!env.ADMIN_PASSWORD) {
      return Response.json(
        { error: 'ADMIN_PASSWORD secret is not configured.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const secret = getAdminSigningSecret(env);
    if (!secret) {
      return Response.json(
        { error: 'ADMIN_SECRET or DOWNLOAD_SIGNING_SECRET is not configured.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const limit = await checkAdminLoginRateLimit(request, env);
    if (!limit.allowed) {
      return Response.json(
        { error: `Too many failed attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} min.` },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': String(limit.retryAfterSec),
          },
        }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: 'Invalid JSON request body.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const password = String(body?.password || '');
    if (!password || !(await constantTimeEqual(password, env.ADMIN_PASSWORD))) {
      await recordAdminLoginFailure(env, limit.ipHash);
      return Response.json(
        { error: 'Invalid admin password.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    await clearAdminLoginFailures(env, limit.ipHash);
    const token = await issueAdminSessionForLogin(env);
    const isHttps = new URL(request.url).protocol === 'https:';

    return Response.json(
      { ok: true },
      {
        status: 200,
        headers: {
          'Set-Cookie': buildAdminCookieHeader(token, 43200, isHttps, '/api/admin'),
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin login error', error: String(error) }));
    return Response.json(
      { error: 'Login failed.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;

  if (!verifySameOriginRequest(request, env)) {
    return Response.json(
      { error: 'Cross-origin logout request rejected.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const token = readCookieValue(request.headers.get('Cookie') || '', 'opskitai_admin');
  await revokeAdminSession(env, token).catch(() => {});

  const isHttps = new URL(request.url).protocol === 'https:';
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', buildAdminCookieHeader('', 0, isHttps, '/api/admin'));
  headers.append('Set-Cookie', buildAdminCookieHeader('', 0, isHttps, '/'));

  return Response.json({ ok: true }, { status: 200, headers });
}
