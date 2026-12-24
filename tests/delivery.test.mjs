import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSignedDownloadToken,
  verifySignedDownloadToken,
  verifyRazorpaySignature,
  verifyDodoWebhookSignature,
  validatePaidAmount,
  fulfillPaidOrder,
  resendOrderDownload,
  createAdminSessionToken,
  verifyAdminSessionToken,
  isSafeR2Key,
} from '../server/delivery.js';
import { stripPrivateFields, upsertProductInDb } from '../server/catalogStore.js';
import { recordAnalyticsEvent, getAnalyticsDashboard } from '../server/analyticsStore.js';
import { extractRazorpayOrder } from '../functions/api/webhooks/razorpay.js';
import { extractDodoOrder } from '../functions/api/webhooks/dodo.js';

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

async function signDodoBase64(rawBytes, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    rawBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  let bin = '';
  for (const b of new Uint8Array(sig)) bin += String.fromCharCode(b);
  return btoa(bin);
}

test('rejects unsafe R2 keys and strips private catalog fields', () => {
  assert.equal(isSafeR2Key('projects/campus-ai.zip'), true);
  assert.equal(isSafeR2Key('../secret.zip'), false);
  assert.equal(isSafeR2Key('/root/secret.zip'), false);
  assert.equal(isSafeR2Key('projects\\secret.zip'), false);
  assert.equal(isSafeR2Key(''), false);

  const pub = stripPrivateFields({
    id: 'paid-kit',
    title: 'Paid Kit',
    r2Key: 'projects/paid-kit.zip',
    dodoProductId: 'pdt_123',
    razorpayUrl: 'https://rzp.io/l/test',
  });
  assert.equal('r2Key' in pub, false);
  assert.equal('dodoProductId' in pub, false);
  assert.equal('razorpayUrl' in pub, false);
  assert.equal(pub.title, 'Paid Kit');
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
  assert.equal(extracted.amountMinor, 49900);
  assert.equal(extracted.itemHints.itemId, 'college-rag-kit');
});

test('Dodo Payments Standard Webhooks whsec_ verification, replay protection & extraction', async () => {
  const rawKeyBytes = encoder.encode('super-secret-dodo-32byte-key-test');
  let keyBin = '';
  for (const b of rawKeyBytes) keyBin += String.fromCharCode(b);
  const webhookSecret = `whsec_${btoa(keyBin)}`;

  const nowSec = 1700000000;
  const webhookId = 'msg_2abc123';
  const event = {
    type: 'payment.succeeded',
    data: {
      payment_id: 'pay_dodo_001',
      total_amount: 1500,
      currency: 'USD',
      customer: { email: 'intl@uni.edu' },
      product_cart: [{ product_id: 'pdt_rag_01', quantity: 1 }],
      metadata: { itemId: 'college-rag-kit' },
    },
  };
  const rawBody = JSON.stringify(event);
  const sigB64 = await signDodoBase64(rawKeyBytes, `${webhookId}.${nowSec}.${rawBody}`);
  const headers = {
    'webhook-id': webhookId,
    'webhook-timestamp': String(nowSec),
    'webhook-signature': `v1,${sigB64}`,
  };

  assert.equal(await verifyDodoWebhookSignature(rawBody, headers, webhookSecret, { nowSec: nowSec + 30 }), true);
  assert.equal(await verifyDodoWebhookSignature(rawBody, headers, webhookSecret, { nowSec: nowSec + 400 }), false);
  assert.equal(
    await verifyDodoWebhookSignature(
      rawBody,
      { ...headers, 'webhook-signature': 'v1,tampered==' },
      webhookSecret,
      { nowSec }
    ),
    false
  );

  const extracted = extractDodoOrder(event);
  assert.equal(extracted.orderId, 'pay_dodo_001');
  assert.equal(extracted.email, 'intl@uni.edu');
  assert.equal(extracted.dodoProductId, 'pdt_rag_01');
  assert.equal(extracted.amountMinor, 1500);
});

test('authoritative price check blocks underpayment and D1 fulfillPaidOrder + resend work end to end', async () => {
  const product = {
    id: 'college-rag-kit',
    title: 'College RAG Chatbot Kit',
    pricingType: 'paid',
    priceInr: 499,
    priceUsd: 15,
    archiveName: 'college-rag-kit.zip',
    r2Key: 'projects/college-rag-kit.zip',
  };

  assert.equal(validatePaidAmount({ paidMinor: 100, currency: 'USD', product }), false);
  assert.equal(validatePaidAmount({ paidMinor: 1500, currency: 'USD', product }), true);
  assert.equal(validatePaidAmount({ paidMinor: 49900, currency: 'INR', product }), true);

  // Minimal mock D1 database for orders table
  const ordersRows = [];
  const mockDb = {
    prepare(sql) {
      let args = [];
      return {
        bind(...vals) {
          args = vals;
          return this;
        },
        async first() {
          if (sql.includes('WHERE dedupe_key')) {
            return ordersRows.find((r) => r.dedupe_key === args[0]) || null;
          }
          if (sql.includes('WHERE order_id = ?1 AND lower(email)')) {
            return ordersRows.find((r) => r.order_id === args[0] && r.email === args[1]) || null;
          }
          return null;
        },
        async run() {
          if (sql.startsWith('INSERT INTO orders')) {
            const existing = ordersRows.find((r) => r.dedupe_key === args[0]);
            if (existing) {
              existing.email_sent = 1;
              existing.last_sent_at = args[10];
            } else {
              ordersRows.push({
                id: ordersRows.length + 1,
                dedupe_key: args[0],
                order_id: args[1],
                provider: args[2],
                item_id: args[3],
                item_title: args[4],
                r2_key: args[5],
                email: args[6],
                currency: args[7],
                amount_minor: args[8],
                amount_label: args[9],
                email_sent: 1,
                resend_count: 0,
                last_sent_at: args[10],
              });
            }
          } else if (sql.startsWith('UPDATE orders SET resend_count')) {
            const row = ordersRows.find((r) => r.id === args[1]);
            if (row) {
              row.resend_count += 1;
              row.last_sent_at = args[0];
            }
          }
          return { success: true };
        },
      };
    },
  };

  const sentEmails = [];
  const env = {
    DB: mockDb,
    DOWNLOAD_SIGNING_SECRET: 'signing-secret-test',
    BREVO_API_KEY: 'xkeysib-test-key',
    EMAIL_FROM: 'OpsKitAI <contact.nikhilnegi@gmail.com>',
    DOWNLOAD_TTL_HOURS: '72',
  };
  const sentHeaders = [];
  const mockFetch = async (_url, init) => {
    sentHeaders.push(init.headers);
    sentEmails.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ messageId: 'brevo_123' }), { status: 201 });
  };

  const first = await fulfillPaidOrder({
    env,
    provider: 'dodo',
    dedupeKey: 'pay_dodo_1',
    orderId: 'pay_dodo_1',
    email: 'Buyer@Example.com',
    currency: 'USD',
    amountMinor: 1500,
    amountLabel: '$15',
    resolvedProduct: product,
    requestOrigin: 'https://opskitai.pages.dev',
    fetchImpl: mockFetch,
  });

  assert.equal(first.ok, true);
  assert.equal(first.duplicate, false);
  assert.equal(sentEmails.length, 1);
  assert.equal(sentHeaders[0]['api-key'], 'xkeysib-test-key');
  assert.equal(sentEmails[0].sender.email, 'contact.nikhilnegi@gmail.com');
  assert.equal(sentEmails[0].to[0].email, 'buyer@example.com');
  assert.match(sentEmails[0].textContent, /https:\/\/opskitai\.pages\.dev\/api\/download\?token=/);
  assert.equal(ordersRows[0].email, 'buyer@example.com');

  const duplicate = await fulfillPaidOrder({
    env,
    provider: 'dodo',
    dedupeKey: 'pay_dodo_1',
    orderId: 'pay_dodo_1',
    email: 'buyer@example.com',
    currency: 'USD',
    amountMinor: 1500,
    amountLabel: '$15',
    resolvedProduct: product,
    requestOrigin: 'https://opskitai.pages.dev',
    fetchImpl: mockFetch,
  });
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.duplicate, true);
  assert.equal(sentEmails.length, 1);

  const resent = await resendOrderDownload({
    env,
    orderId: 'pay_dodo_1',
    email: 'buyer@example.com',
    requestOrigin: 'https://opskitai.pages.dev',
    requireEmailMatch: true,
    fetchImpl: mockFetch,
  });
  assert.equal(resent.ok, true);
  assert.equal(sentEmails.length, 2);
  assert.equal(ordersRows[0].resend_count, 1);
});

test('admin session token signs & verifies cleanly', async () => {
  const secret = 'admin-signing-secret';
  const token = await createAdminSessionToken(secret, { nowSec: 1700000000, ttlHours: 12 });
  assert.equal(await verifyAdminSessionToken(token, secret, 1700000100), true);
  assert.equal(await verifyAdminSessionToken(token, secret, 1700000000 + 13 * 3600), false);
  assert.equal(await verifyAdminSessionToken(`${token}tamper`, secret, 1700000100), false);
});

test('upsertProductInDb blocks assigning the same PDF to a second product/section', async () => {
  const rows = [
    { id: 'item-a', title: 'Item A', category: 'Guide', download_url: '/guides/shared.pdf' },
  ];
  const mockDb = {
    async batch() {
      return [];
    },
    prepare(sql) {
      let args = [];
      return {
        bind(...vals) {
          args = vals;
          return this;
        },
        async first() {
          if (sql.includes('WHERE download_url = ?1 AND id != ?2')) {
            return rows.find((r) => r.download_url === args[0] && r.id !== args[1]) || null;
          }
          return null;
        },
        async run() {
          rows.push({
            id: args[0],
            title: args[1],
            category: args[2],
            download_url: args[24],
          });
          return { success: true };
        },
      };
    },
  };

  await assert.rejects(
    upsertProductInDb(
      { DB: mockDb },
      { id: 'item-b', title: 'Item B', category: 'Prompt', downloadUrl: '/guides/shared.pdf' }
    ),
    (err) => err.status === 409 && /One PDF can only be in one section/.test(err.message)
  );

  // Updating the same item with its own PDF must succeed
  const savedId = await upsertProductInDb(
    { DB: mockDb },
    { id: 'item-a', title: 'Item A Updated', category: 'Prompt', downloadUrl: '/guides/shared.pdf' }
  );
  assert.equal(savedId, 'item-a');
});

test('analyticsStore filters bots, deduplicates daily visitors, and aggregates item views/downloads', async () => {
  const dailyMap = new Map();
  const itemMap = new Map();
  const countryMap = new Map();
  const seenSet = new Set();

  const mockDb = {
    async batch(stmts) {
      const results = [];
      for (const s of stmts) results.push(await s.run());
      return results;
    },
    prepare(sql) {
      let args = [];
      return {
        bind(...vals) {
          args = vals;
          return this;
        },
        async first() {
          if (sql.includes('FROM analytics_daily WHERE day = ?1')) {
            return dailyMap.get(args[0]) || null;
          }
          return null;
        },
        async all() {
          if (sql.includes('FROM analytics_daily')) {
            return { results: Array.from(dailyMap.values()) };
          }
          if (sql.includes('FROM analytics_items')) {
            const agg = new Map();
            for (const row of itemMap.values()) {
              const cur = agg.get(row.item_id) || { item_id: row.item_id, views: 0, downloads: 0, checkouts: 0 };
              cur.views += row.views;
              cur.downloads += row.downloads;
              cur.checkouts += row.checkouts;
              agg.set(row.item_id, cur);
            }
            return { results: Array.from(agg.values()) };
          }
          if (sql.includes('FROM analytics_countries')) {
            return { results: Array.from(countryMap.values()) };
          }
          return { results: [] };
        },
        async run() {
          if (sql.startsWith('INSERT INTO analytics_seen')) {
            const k = `${args[0]}|${args[1]}`;
            if (seenSet.has(k)) return { meta: { changes: 0 } };
            seenSet.add(k);
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('INSERT INTO analytics_daily')) {
            const day = args[0];
            const row = dailyMap.get(day) || {
              day,
              page_views: 0,
              unique_visitors: 0,
              item_views: 0,
              item_downloads: 0,
              checkout_opens: 0,
              reel_clicks: 0,
            };
            if (sql.includes('page_views')) {
              row.page_views += 1;
              row.unique_visitors += Number(args[1] || 0);
            } else if (sql.includes('item_views')) {
              row.item_views += 1;
            } else if (sql.includes('item_downloads')) {
              row.item_downloads += 1;
            }
            dailyMap.set(day, row);
          } else if (sql.startsWith('INSERT INTO analytics_countries')) {
            const k = `${args[0]}|${args[1]}`;
            const cur = countryMap.get(k) || { country: args[1], visits: 0 };
            cur.visits += 1;
            countryMap.set(k, cur);
          } else if (sql.startsWith('INSERT INTO analytics_items')) {
            const k = `${args[0]}|${args[1]}`;
            const cur = itemMap.get(k) || { item_id: args[1], views: 0, downloads: 0, checkouts: 0 };
            if (sql.includes('views')) cur.views += 1;
            if (sql.includes('downloads')) cur.downloads += 1;
            itemMap.set(k, cur);
          }
          return { meta: { changes: 1 } };
        },
      };
    },
  };

  const env = { DB: mockDb, DOWNLOAD_SIGNING_SECRET: 'test-secret' };
  const botReq = new Request('https://opskitai.pages.dev/api/track', {
    headers: { 'User-Agent': 'Googlebot/2.1' },
  });
  const botRes = await recordAnalyticsEvent(env, botReq, { event: 'page_view' });
  assert.equal(botRes.skipped, 'bot');

  const userReq = {
    headers: new Headers({ 'User-Agent': 'Mozilla/5.0', 'CF-Connecting-IP': '1.2.3.4' }),
    cf: { country: 'IN' },
  };
  await recordAnalyticsEvent(env, userReq, { event: 'page_view' });
  await recordAnalyticsEvent(env, userReq, { event: 'page_view' });
  await recordAnalyticsEvent(env, userReq, { event: 'item_view', itemId: 'open-ultron-guide' });
  await recordAnalyticsEvent(env, userReq, { event: 'item_download', itemId: 'open-ultron-guide' });

  const dash = await getAnalyticsDashboard(env, { range: '30d' });
  assert.equal(dash.summary.uniqueVisitors, 1);
  assert.equal(dash.summary.pageViews, 2);
  assert.equal(dash.summary.itemViews, 1);
  assert.equal(dash.summary.itemDownloads, 1);
  assert.equal(dash.byItem['open-ultron-guide'].views, 1);
  assert.equal(dash.byItem['open-ultron-guide'].downloads, 1);
  assert.equal(dash.topCountries[0].country, 'IN');
});
