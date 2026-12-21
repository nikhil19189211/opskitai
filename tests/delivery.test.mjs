import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSignedDownloadToken,
  verifySignedDownloadToken,
  verifyRazorpaySignature,
  verifyStripeSignature,
  fulfillPaidOrder,
  isSafeR2Key,
} from '../server/delivery.js';
import { extractRazorpayOrder } from '../functions/api/webhooks/razorpay.js';
import { extractStripeOrder } from '../functions/api/webhooks/stripe.js';

const encoder = new TextEncoder();

async function signHex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

test('rejects unsafe R2 keys', () => {
  assert.equal(isSafeR2Key('projects/campus-ai.zip'), true);
  assert.equal(isSafeR2Key('../secret.zip'), false);
  assert.equal(isSafeR2Key('/root/secret.zip'), false);
  assert.equal(isSafeR2Key('projects\\secret.zip'), false);
  assert.equal(isSafeR2Key(''), false);
});

test('signed download token validates, rejects tampering, and rejects expiry', async () => {
  const secret = 'test-signing-secret-32-bytes-minimum';
  const token = await createSignedDownloadToken(
    {
      itemId: 'campus-ai',
      r2Key: 'projects/campus-ai.zip',
      archiveName: 'campus-ai.zip',
      orderId: 'pay_12345',
      email: 'student@college.edu',
      ttlHours: 72,
      nowSec: 1700000000,
    },
    secret
  );

  const valid = await verifySignedDownloadToken(token, secret, 1700000100);
  assert.equal(valid.valid, true);
  assert.equal(valid.payload.r2Key, 'projects/campus-ai.zip');
  assert.equal(valid.payload.orderId, 'pay_12345');

  const tampered = `${token.slice(0, -1)}X`;
  const badSig = await verifySignedDownloadToken(tampered, secret, 1700000100);
  assert.equal(badSig.valid, false);
  assert.equal(badSig.reason, 'invalid_signature');

  const expired = await verifySignedDownloadToken(token, secret, 1700000000 + 72 * 3600 + 5);
  assert.equal(expired.valid, false);
  assert.equal(expired.reason, 'expired');
});

test('Razorpay HMAC-SHA256 webhook verification & payload extraction', async () => {
  const secret = 'rzp_webhook_secret_test';
  const payload = {
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_Rzp999',
          amount: 49900,
          currency: 'INR',
          email: 'buyer@india.edu',
          notes: { itemId: 'college-rag-kit' },
        },
      },
    },
  };
  const rawBody = JSON.stringify(payload);
  const sig = await signHex(secret, rawBody);

  assert.equal(await verifyRazorpaySignature(rawBody, sig, secret), true);
  assert.equal(await verifyRazorpaySignature(rawBody, 'deadbeef', secret), false);

  const extracted = extractRazorpayOrder(payload);
  assert.equal(extracted.orderId, 'pay_Rzp999');
  assert.equal(extracted.email, 'buyer@india.edu');
  assert.equal(extracted.itemHints.itemId, 'college-rag-kit');
  assert.match(extracted.amountLabel, /499/);
});

test('Stripe webhook verification checks timestamp window + v1 signature', async () => {
  const secret = 'whsec_test_stripe';
  const nowSec = 1700000000;
  const event = {
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_001',
        payment_intent: 'pi_test_001',
        payment_status: 'paid',
        amount_total: 1500,
        currency: 'usd',
        client_reference_id: 'college-rag-kit',
        customer_details: { email: 'intl@uni.edu' },
        metadata: {},
      },
    },
  };
  const rawBody = JSON.stringify(event);
  const v1 = await signHex(secret, `${nowSec}.${rawBody}`);
  const header = `t=${nowSec},v1=${v1}`;

  assert.equal(await verifyStripeSignature(rawBody, header, secret, { nowSec: nowSec + 20 }), true);
  assert.equal(await verifyStripeSignature(rawBody, header, secret, { nowSec: nowSec + 400 }), false);
  assert.equal(
    await verifyStripeSignature(rawBody, `t=${nowSec},v1=wrong`, secret, { nowSec }),
    false
  );

  const extracted = extractStripeOrder(event);
  assert.equal(extracted.orderId, 'pi_test_001');
  assert.equal(extracted.email, 'intl@uni.edu');
  assert.equal(extracted.itemHints.itemId, 'college-rag-kit');
});

test('fulfillPaidOrder deduplicates via KV and sends Resend delivery email with signed download link', async () => {
  const store = new Map();
  const sentEmails = [];

  const env = {
    DOWNLOAD_SIGNING_SECRET: 'signing-secret-test',
    RESEND_API_KEY: 're_test_key',
    EMAIL_FROM: 'OpsKitAI <orders@opskitai.dev>',
    DOWNLOAD_TTL_HOURS: '48',
    ORDERS_KV: {
      get: async (k) => store.get(k) ?? null,
      put: async (k, v) => {
        store.set(k, v);
      },
    },
  };

  const mockFetch = async (_url, init) => {
    sentEmails.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
  };

  const catalog = [
    {
      id: 'college-rag-kit',
      title: 'College RAG Chatbot Kit',
      archiveName: 'college-rag-kit.zip',
      r2Key: 'projects/college-rag-kit.zip',
    },
  ];

  const first = await fulfillPaidOrder({
    env,
    provider: 'stripe',
    dedupeKey: 'cs_1',
    orderId: 'pi_1',
    email: 'buyer@example.com',
    amountLabel: '$15',
    itemHints: { itemId: 'college-rag-kit' },
    requestOrigin: 'https://opskitai.pages.dev',
    catalogItems: catalog,
    fetchImpl: mockFetch,
  });

  assert.equal(first.ok, true);
  assert.equal(first.duplicate, false);
  assert.equal(sentEmails.length, 1);
  assert.equal(sentEmails[0].to[0], 'buyer@example.com');
  assert.match(sentEmails[0].subject, /pi_1/);
  assert.match(sentEmails[0].text, /https:\/\/opskitai\.pages\.dev\/api\/download\?token=/);

  const second = await fulfillPaidOrder({
    env,
    provider: 'stripe',
    dedupeKey: 'cs_1',
    orderId: 'pi_1',
    email: 'buyer@example.com',
    amountLabel: '$15',
    itemHints: { itemId: 'college-rag-kit' },
    requestOrigin: 'https://opskitai.pages.dev',
    catalogItems: catalog,
    fetchImpl: mockFetch,
  });

  assert.equal(second.ok, true);
  assert.equal(second.duplicate, true);
  assert.equal(sentEmails.length, 1);
});
