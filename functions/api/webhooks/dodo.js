/**
 * Cloudflare Pages Function: POST /api/webhooks/dodo
 * Verifies Dodo Payments Standard Webhooks (`webhook-id`, `webhook-timestamp`,
 * `webhook-signature`), validates amount against server catalog, logs order in
 * D1, and emails signed expiring R2 download link + Order ID.
 */

import { getCatalogData, getPrivateProductById } from '../../../server/catalogStore.js';
import {
  formatMajorCurrency,
  fulfillPaidOrder,
  verifyDodoWebhookSignature,
} from '../../../server/delivery.js';

export function extractDodoOrder(eventPayload) {
  const data = eventPayload?.data;
  if (!data) return null;

  const orderId = String(data.payment_id || data.checkout_session_id || data.id || '').trim();
  const dedupeKey = String(data.payment_id || orderId).trim();
  const email = String(data.customer?.email || data.metadata?.email || '').trim();
  const metadata = data.metadata || {};

  const firstProduct = Array.isArray(data.product_cart) ? data.product_cart[0] : null;
  const amountMinor = Number(data.total_amount ?? data.settlement_amount ?? data.amount ?? 0);
  const currency = String(data.currency || 'USD').toUpperCase();
  const amountLabel = amountMinor > 0 ? formatMajorCurrency(amountMinor / 100, currency) : '';

  return {
    status: String(data.status || '').toLowerCase(),
    dedupeKey,
    orderId,
    email,
    currency,
    amountMinor,
    amountLabel,
    dodoProductId: String(firstProduct?.product_id || data.product_id || '').trim(),
    itemHints: {
      itemId: metadata.itemId || metadata.item_id || '',
      r2Key: metadata.r2Key || metadata.r2_key || '',
      title: metadata.title || '',
      archiveName: metadata.archiveName || metadata.archive_name || '',
    },
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.DODO_PAYMENTS_WEBHOOK_KEY) {
      console.error(JSON.stringify({ message: 'missing DODO_PAYMENTS_WEBHOOK_KEY' }));
      return Response.json({ error: 'Dodo webhook key not configured.' }, { status: 500 });
    }

    const headers = {
      'webhook-id': request.headers.get('webhook-id') || '',
      'webhook-timestamp': request.headers.get('webhook-timestamp') || '',
      'webhook-signature': request.headers.get('webhook-signature') || '',
    };
    const rawBody = await request.text();

    if (!(await verifyDodoWebhookSignature(rawBody, headers, env.DODO_PAYMENTS_WEBHOOK_KEY))) {
      console.error(JSON.stringify({ message: 'invalid dodo webhook signature' }));
      return Response.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    if (event?.type !== 'payment.succeeded') {
      return Response.json({ ok: true, ignored: event?.type || 'unknown' }, { status: 200 });
    }

    const extracted = extractDodoOrder(event);
    if (!extracted) {
      return Response.json({ ok: true, skipped: 'empty_payload' }, { status: 200 });
    }

    let itemId = extracted.itemHints.itemId;
    if (!itemId && extracted.dodoProductId) {
      const { items } = await getCatalogData(env, { includePrivate: true, includeUnpublished: true });
      const byDodo = items.find((i) => i.dodoProductId === extracted.dodoProductId);
      if (byDodo) itemId = byDodo.id;
    }

    const resolvedProduct = await getPrivateProductById(env, itemId, extracted.itemHints);
    const result = await fulfillPaidOrder({
      env,
      provider: 'dodo',
      dedupeKey: extracted.dedupeKey,
      orderId: extracted.orderId,
      email: extracted.email,
      currency: extracted.currency,
      amountMinor: extracted.amountMinor,
      amountLabel: extracted.amountLabel,
      resolvedProduct,
      requestOrigin: new URL(request.url).origin,
    });

    if (!result.ok) {
      console.error(
        JSON.stringify({
          message: 'dodo fulfillment incomplete',
          reason: result.reason,
          orderId: extracted.orderId,
        })
      );
      return Response.json({ error: result.reason }, { status: result.status || 400 });
    }

    console.log(
      JSON.stringify({
        message: 'dodo order fulfilled',
        orderId: result.orderId,
        duplicate: result.duplicate,
      })
    );

    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error(
      JSON.stringify({
        message: 'dodo webhook error',
        error: error instanceof Error ? error.message : String(error),
      })
    );
    return Response.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
