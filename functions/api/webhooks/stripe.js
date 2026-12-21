/**
 * Cloudflare Pages Function: POST /api/webhooks/stripe
 * Verifies Stripe webhook signature (`Stripe-Signature`), confirms paid
 * `checkout.session.completed`, builds an expiring R2 signed download link,
 * and emails the buyer + Order ID.
 */

import { CATALOG_ITEMS } from '../../../src/data/catalog.js';
import {
  formatMajorCurrency,
  fulfillPaidOrder,
  verifyStripeSignature,
} from '../../../server/delivery.js';

export function extractStripeOrder(eventPayload) {
  const session = eventPayload?.data?.object;
  if (!session) return null;

  const orderId = String(session.payment_intent || session.id || '').trim();
  const dedupeKey = String(session.id || orderId).trim();
  const email = String(session.customer_details?.email || session.customer_email || '').trim();
  const metadata = session.metadata || {};

  const amountMinor = session.amount_total ?? 0;
  const currency = (session.currency || 'USD').toUpperCase();
  const amountLabel = amountMinor > 0 ? formatMajorCurrency(amountMinor / 100, currency) : '';

  return {
    paymentStatus: session.payment_status || '',
    dedupeKey,
    orderId,
    email,
    amountLabel,
    itemHints: {
      itemId: metadata.itemId || metadata.item_id || session.client_reference_id || '',
      r2Key: metadata.r2Key || metadata.r2_key || '',
      title: metadata.title || '',
      archiveName: metadata.archiveName || metadata.archive_name || '',
    },
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.STRIPE_WEBHOOK_SECRET) {
      console.error(JSON.stringify({ message: 'missing STRIPE_WEBHOOK_SECRET' }));
      return Response.json({ error: 'Stripe webhook secret not configured.' }, { status: 500 });
    }

    const signature = request.headers.get('Stripe-Signature');
    const rawBody = await request.text();

    const verified = await verifyStripeSignature(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    if (!verified) {
      console.error(JSON.stringify({ message: 'invalid stripe signature' }));
      return Response.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    if (event?.type !== 'checkout.session.completed') {
      return Response.json({ ok: true, ignored: event?.type || 'unknown' }, { status: 200 });
    }

    const extracted = extractStripeOrder(event);
    if (!extracted || extracted.paymentStatus !== 'paid') {
      return Response.json({ ok: true, skipped: 'unpaid_session' }, { status: 200 });
    }

    const result = await fulfillPaidOrder({
      env,
      provider: 'stripe',
      dedupeKey: extracted.dedupeKey,
      orderId: extracted.orderId,
      email: extracted.email,
      amountLabel: extracted.amountLabel,
      itemHints: extracted.itemHints,
      requestOrigin: new URL(request.url).origin,
      catalogItems: CATALOG_ITEMS,
    });

    if (!result.ok) {
      console.error(
        JSON.stringify({
          message: 'stripe fulfillment incomplete',
          reason: result.reason,
          orderId: extracted.orderId,
        })
      );
      return Response.json({ error: result.reason }, { status: result.status || 400 });
    }

    console.log(
      JSON.stringify({
        message: 'stripe order fulfilled',
        orderId: result.orderId,
        duplicate: result.duplicate,
      })
    );

    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error(
      JSON.stringify({
        message: 'stripe webhook error',
        error: error instanceof Error ? error.message : String(error),
      })
    );
    return Response.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
