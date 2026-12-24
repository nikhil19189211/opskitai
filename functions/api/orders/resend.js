/**
 * Cloudflare Pages Function: POST /api/orders/resend
 * Lets buyers request a fresh 72h R2 download link using their Order ID + email.
 */

import { resendOrderDownload } from '../../../server/delivery.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();
    const orderId = String(body?.orderId || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();

    const result = await resendOrderDownload({
      env,
      orderId,
      email,
      requestOrigin: new URL(request.url).origin,
      requireEmailMatch: true,
    });

    if (!result.ok) {
      return Response.json(
        {
          error:
            result.reason === 'orders_db_not_bound'
              ? 'Order resend requires Cloudflare D1 DB binding.'
              : 'Order not found for that email and Order ID.',
        },
        { status: result.status || 404 }
      );
    }

    return Response.json({ ok: true, message: `Fresh download link emailed to ${result.email}.` });
  } catch (error) {
    console.error(JSON.stringify({ message: 'order resend failed', error: String(error) }));
    return Response.json({ error: 'Failed to resend order email.' }, { status: 500 });
  }
}
