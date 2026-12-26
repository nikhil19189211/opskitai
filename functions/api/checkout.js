/**
 * Cloudflare Pages Function: POST /api/checkout
 * Server-authoritative hybrid checkout session creator:
 *   - INR visitors  -> Razorpay Payment Links API (`RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET`)
 *   - Global visitors -> Dodo Payments Checkout Sessions (`DODO_PAYMENTS_API_KEY` + `dodoProductId`)
 * Falls back cleanly to preview mode when gateway keys are not configured yet.
 */

import { getPrivateProductById } from '../../server/catalogStore.js';
import { isSafeR2Key } from '../../server/delivery.js';

function randomPreviewOrderId() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `ORD-PREVIEW-${hex}`;
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();
    const itemId = String(body?.itemId || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const currencyCode = String(body?.currencyCode || 'USD').trim().toUpperCase();

    if (!itemId || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: 'Valid itemId and delivery email are required.' }, { status: 400 });
    }

    const product = await getPrivateProductById(env, itemId);
    if (!product || product.pricingType !== 'paid') {
      return Response.json({ error: 'Paid product not found.' }, { status: 404 });
    }

    const origin = (String(env?.PUBLIC_SITE_URL || '').trim() || new URL(request.url).origin).replace(/\/+$/g, '');
    const returnUrl = `${origin}/?payment=success&item=${encodeURIComponent(product.title)}`;
    const isIndia = currencyCode === 'INR';
    const razorpayKeyId = String(env.RAZORPAY_KEY_ID || '').trim();
    const razorpayKeySecret = String(env.RAZORPAY_KEY_SECRET || '').trim();

    if (isIndia) {
      if (razorpayKeyId && razorpayKeySecret && product.priceInr > 0) {
        if (!isSafeR2Key(product.r2Key)) {
          return Response.json(
            { error: 'Download file not configured for this product yet. Upload the private .pdf or .zip in /admin.' },
            { status: 400 }
          );
        }
        const auth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
        const res = await fetch('https://api.razorpay.com/v1/payment_links', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: Math.round(Number(product.priceInr) * 100),
            currency: 'INR',
            description: product.title,
            customer: { email },
            notify: { email: false },
            notes: {
              itemId: product.id,
              r2Key: product.r2Key || '',
              email,
            },
            callback_url: returnUrl,
            callback_method: 'get',
          }),
        });

        const data = await res.json();
        if (!res.ok || !data?.short_url) {
          console.error(JSON.stringify({ message: 'razorpay payment link error', status: res.status, data }));
          return Response.json({ error: 'Could not initialize Razorpay checkout.' }, { status: 502 });
        }

        return Response.json({
          mode: 'live',
          provider: 'razorpay',
          checkoutUrl: data.short_url,
          sessionId: data.id,
        });
      }

      if (product.razorpayUrl) {
        try {
          const url = new URL(product.razorpayUrl);
          if (url.protocol === 'https:' || url.protocol === 'http:') {
            url.searchParams.set('email', email);
            url.searchParams.set('item_id', product.id);
            return Response.json({
              mode: 'link',
              provider: 'razorpay',
              checkoutUrl: url.toString(),
            });
          }
        } catch {
          // Ignore malformed fallback URL
        }
      }
    } else {
      if (env.DODO_PAYMENTS_API_KEY && product.dodoProductId) {
        if (!isSafeR2Key(product.r2Key)) {
          return Response.json(
            { error: 'Download file not configured for this product yet. Upload the private .pdf or .zip in /admin.' },
            { status: 400 }
          );
        }
        const base =
          env.DODO_PAYMENTS_ENV === 'live_mode'
            ? 'https://live.dodopayments.com'
            : 'https://test.dodopayments.com';

        const res = await fetch(`${base}/checkouts`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            product_cart: [{ product_id: product.dodoProductId, quantity: 1 }],
            customer: { email },
            return_url: returnUrl,
            metadata: {
              itemId: product.id,
              r2Key: product.r2Key || '',
              email,
            },
          }),
        });

        const data = await res.json();
        if (!res.ok || !data?.checkout_url) {
          console.error(JSON.stringify({ message: 'dodo checkout error', status: res.status, data }));
          return Response.json({ error: 'Could not initialize Dodo Payments checkout.' }, { status: 502 });
        }

        return Response.json({
          mode: 'live',
          provider: 'dodo',
          checkoutUrl: data.checkout_url,
          sessionId: data.session_id,
        });
      }

      if (product.checkoutUrl) {
        return Response.json({
          mode: 'link',
          provider: 'dodo',
          checkoutUrl: product.checkoutUrl,
        });
      }
    }

    return Response.json({
      mode: 'preview',
      provider: isIndia ? 'razorpay' : 'dodo',
      orderId: randomPreviewOrderId(),
    });
  } catch (error) {
    console.error(JSON.stringify({ message: 'checkout handler error', error: String(error) }));
    return Response.json({ error: 'Checkout request failed.' }, { status: 500 });
  }
}
