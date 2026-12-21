/**
 * Cloudflare Pages Function: POST /api/webhooks/razorpay
 * Verifies Razorpay HMAC-SHA256 webhook signature (`X-Razorpay-Signature`),
 * builds an expiring R2 signed download link, and emails the buyer + Order ID.
 */

import { CATALOG_ITEMS } from '../../../src/data/catalog.js';
import {
  formatMajorCurrency,
  fulfillPaidOrder,
  verifyRazorpaySignature,
} from '../../../server/delivery.js';

const HANDLED_EVENTS = new Set(['payment.captured', 'order.paid', 'payment_link.paid']);

export function extractRazorpayOrder(eventPayload) {
  const payment = eventPayload?.payload?.payment?.entity;
  const order = eventPayload?.payload?.order?.entity;
  const paymentLink = eventPayload?.payload?.payment_link?.entity;

  const notes = {
    ...(paymentLink?.notes || {}),
    ...(order?.notes || {}),
    ...(payment?.notes || {}),
  };

  const orderId = payment?.id || order?.id || paymentLink?.id || '';
  const dedupeKey = payment?.id || orderId;
  const email = (
    payment?.email ||
    order?.notes?.email ||
    paymentLink?.customer?.email ||
    ''
  ).trim();

  const amountMinor = payment?.amount ?? order?.amount_paid ?? paymentLink?.amount_paid ?? 0;
  const currency = payment?.currency || order?.currency || paymentLink?.currency || 'INR';
  const amountLabel = amountMinor > 0 ? formatMajorCurrency(amountMinor / 100, currency) : '';

  return {
    dedupeKey,
    orderId,
    email,
    amountLabel,
    itemHints: {
      itemId: notes.itemId || notes.item_id || '',
      r2Key: notes.r2Key || notes.r2_key || '',
      title: notes.title || payment?.description || paymentLink?.description || '',
      archiveName: notes.archiveName || notes.archive_name || '',
    },
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      console.error(JSON.stringify({ message: 'missing RAZORPAY_WEBHOOK_SECRET' }));
      return Response.json({ error: 'Razorpay webhook secret not configured.' }, { status: 500 });
    }

    const signature = request.headers.get('X-Razorpay-Signature');
    const rawBody = await request.text();

    const verified = await verifyRazorpaySignature(rawBody, signature, env.RAZORPAY_WEBHOOK_SECRET);
    if (!verified) {
      console.error(JSON.stringify({ message: 'invalid razorpay signature' }));
      return Response.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    if (!HANDLED_EVENTS.has(event?.event)) {
      return Response.json({ ok: true, ignored: event?.event || 'unknown' }, { status: 200 });
    }

    const extracted = extractRazorpayOrder(event);
    const result = await fulfillPaidOrder({
      env,
      provider: 'razorpay',
      ...extracted,
      requestOrigin: new URL(request.url).origin,
      catalogItems: CATALOG_ITEMS,
    });

    if (!result.ok) {
      console.error(
        JSON.stringify({
          message: 'razorpay fulfillment incomplete',
          reason: result.reason,
          orderId: extracted.orderId,
        })
      );
      return Response.json({ error: result.reason }, { status: result.status || 400 });
    }

    console.log(
      JSON.stringify({
        message: 'razorpay order fulfilled',
        orderId: result.orderId,
        duplicate: result.duplicate,
      })
    );

    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error(
      JSON.stringify({
        message: 'razorpay webhook error',
        error: error instanceof Error ? error.message : String(error),
      })
    );
    return Response.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
