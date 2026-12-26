/**
 * Cloudflare Pages Function: /api/admin/bootstrap
 * GET  -> loads products (with private r2Key/Razorpay/Dodo IDs), reels, D1 orders & stats
 * POST -> seeds static catalog + reels into D1 (`action: 'seed'`)
 */

import { getCatalogData, seedDefaultsIntoDb } from '../../../server/catalogStore.js';
import { getAnalyticsDashboard } from '../../../server/analyticsStore.js';
import { parseEmailSender, verifyAdminRequest, verifySameOriginRequest } from '../../../server/delivery.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const catalog = await getCatalogData(env, { includePrivate: true, includeUnpublished: true });
    let orders = [];
    let stats = {
      totalOrders: 0,
      inrRevenue: 0,
      usdRevenue: 0,
      otherRevenueByCurrency: {},
      failedEmails: 0,
    };

    if (env.DB) {
      const ordersRes = await env.DB.prepare(
        'SELECT * FROM orders ORDER BY created_at DESC LIMIT 200'
      ).all();
      orders = ordersRes?.results || [];

      const [agg, curRes] = await Promise.all([
        env.DB.prepare(
          `SELECT
            COUNT(*) AS totalOrders,
            COALESCE(SUM(CASE WHEN currency = 'INR' THEN amount_minor ELSE 0 END), 0) AS inrMinor,
            COALESCE(SUM(CASE WHEN currency = 'USD' THEN amount_minor ELSE 0 END), 0) AS usdMinor,
            COALESCE(SUM(CASE WHEN email_sent = 0 THEN 1 ELSE 0 END), 0) AS failedEmails
          FROM orders`
        ).first(),
        env.DB.prepare(
          `SELECT currency, COALESCE(SUM(amount_minor), 0) AS totalMinor
           FROM orders WHERE currency NOT IN ('INR', 'USD') GROUP BY currency`
        ).all(),
      ]);

      const otherRevenueByCurrency = {};
      for (const row of curRes?.results || []) {
        if (row?.currency) {
          otherRevenueByCurrency[row.currency] = Number((Number(row.totalMinor || 0) / 100).toFixed(2));
        }
      }

      if (agg) {
        stats = {
          totalOrders: Number(agg.totalOrders || 0),
          inrRevenue: Math.round(Number(agg.inrMinor || 0) / 100),
          usdRevenue: Number((Number(agg.usdMinor || 0) / 100).toFixed(2)),
          otherRevenueByCurrency,
          failedEmails: Number(agg.failedEmails || 0),
        };
      }
    }

    const health = {
      d1Database: Boolean(env.DB),
      r2Bucket: Boolean(env.PROJECTS_BUCKET),
      ordersKv: Boolean(env.ORDERS_KV),
      downloadSigner: Boolean(env.DOWNLOAD_SIGNING_SECRET),
      dedicatedAdminSecret: Boolean(env.ADMIN_SECRET),
      cfAccessConfigured: Boolean(
        env.ENABLE_CF_ACCESS_ADMIN === 'true' &&
          env.CF_ACCESS_TEAM_DOMAIN &&
          env.CF_ACCESS_AUD &&
          env.ADMIN_ALLOWED_EMAILS
      ),
      emailProvider: Boolean(
        (String(env.BREVO_API_KEY || '').trim() || String(env.RESEND_API_KEY || '').trim()) &&
          parseEmailSender(env.EMAIL_FROM, env.SUPPORT_EMAIL)
      ),
      razorpay: Boolean(env.RAZORPAY_WEBHOOK_SECRET),
      razorpayApi: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
      dodoPayments: Boolean(env.DODO_PAYMENTS_WEBHOOK_KEY),
      dodoApi: Boolean(env.DODO_PAYMENTS_API_KEY),
    };

    const analytics = await getAnalyticsDashboard(env, { range: '30d' });

    return Response.json(
      {
        actor: auth.actor,
        source: catalog.source,
        products: catalog.items,
        reels: catalog.reels,
        orders,
        stats,
        analytics,
        health,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin bootstrap failed', error: String(error) }));
    return Response.json(
      { error: 'Failed to load admin workspace.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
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
    if (body?.action === 'seed') {
      const seeded = await seedDefaultsIntoDb(env);
      return Response.json({ ok: true, ...seeded }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return Response.json(
      { error: 'Unsupported action.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin seed failed', error: String(error) }));
    return Response.json(
      { error: error instanceof Error ? error.message : 'Seed failed.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
