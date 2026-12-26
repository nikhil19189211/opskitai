/**
 * Cloudflare Pages Function: POST /api/webhooks/razorpay
 * Verifies Razorpay HMAC-SHA256 webhook signature (`X-Razorpay-Signature`),
 * checks paid amount against server catalog, logs in D1, and emails R2 link.
 */

import { getPrivateProductById } from '../../../server/catalogStore.js';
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

  const notes = {};
  for (const src of [paymentLink?.notes, order?.notes, payment?.notes]) {
    if (src && typeof src === 'object' && !Array.isArray(src)) {
      Object.assign(notes, src);
    }
  }

  const orderId = payment?.id || order?.id || paymentLink?.id || '';
  const dedupeKey =
    order?.id || payment?.order_id || paymentLink?.order_id || payment?.id || paymentLink?.id || '';
  const email =
    [
      notes.email,
      paymentLink?.customer?.email,
      payment?.email,
      order?.email,
      order?.customer_details?.email,
    ]
      .map((value) => String(value || '').trim())
      .find((value) => value && value.includes('@') && value.toLowerCase() !== 'void@razorpay.com') || '';

  const amountMinor = Number(payment?.amount ?? order?.amount_paid ?? paymentLink?.amount_paid ?? 0);
  const currency = String(payment?.currency || order?.currency || paymentLink?.currency || 'INR').toUpperCase();
  const amountLabel = amountMinor > 0 ? formatMajorCurrency(amountMinor / 100, currency) : '';

  return {
    dedupeKey,
    orderId,
    email,
    currency,
    amountMinor,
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
    const webhookSecret = String(env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    if (!webhookSecret) {
      console.error(JSON.stringify({ message: 'missing RAZORPAY_WEBHOOK_SECRET' }));
      return Response.json({ error: 'Razorpay webhook secret not configured.' }, { status: 500 });
    }

    const signature = request.headers.get('X-Razorpay-Signature');
    const rawBody = await request.text();

    if (!(await verifyRazorpaySignature(rawBody, signature, webhookSecret))) {
      console.error(JSON.stringify({ message: 'invalid razorpay signature' }));
      return Response.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    if (!HANDLED_EVENTS.has(event?.event)) {
      return Response.json({ ok: true, ignored: event?.event || 'unknown' }, { status: 200 });
    }

    const extracted = extractRazorpayOrder(event);
    const resolvedProduct = await getPrivateProductById(
      env,
      extracted.itemHints.itemId,
      extracted.itemHints
    );

    const result = await fulfillPaidOrder({
      env,
      provider: 'razorpay',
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
