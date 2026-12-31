import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSignedDownloadToken,
  verifySignedDownloadToken,
  verifyRazorpaySignature,
  verifyDodoWebhookSignature,
  validatePaidAmount,
  parseEmailSender,
  fulfillPaidOrder,
  resendOrderDownload,
  createAdminSessionToken,
  verifyAdminSessionToken,
  verifyAdminRequest,
  issueAdminSessionForLogin,
  revokeAdminSession,
  resolveAdminSigningSecret,
  verifySameOriginRequest,
  checkAdminLoginRateLimit,
  recordAdminLoginFailure,
  clearAdminLoginFailures,
  isSafeR2Key,
} from '../server/delivery.js';
import {
  stripPrivateFields,
  sortCatalogItems,
  upsertProductInDb,
  deleteProductInDb,
  getCatalogData,
} from '../server/catalogStore.js';
import {
  validateUploadTarget,
  verifyUploadMagicBytes,
  readBoundedBody,
} from '../server/uploadValidation.js';
import { getSafeExternalUrl } from '../src/utils/url.js';
import {
  buildCatalogUrl,
  getShareableFilterUrl,
  getShareableItemUrl,
  parseCatalogRoute,
} from '../src/utils/catalogUrl.js';
import { renderItemHtml } from '../functions/item/[id].js';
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

  const capturedEv = extractRazorpayOrder({
    event: 'payment.captured',
    payload: {
      payment: { entity: { id: 'pay_ABC', order_id: 'order_ABC', amount: 49900, currency: 'INR', email: 'a@b.com' } },
    },
  });
  const orderPaidEv = extractRazorpayOrder({
    event: 'order.paid',
    payload: {
      order: { entity: { id: 'order_ABC', amount_paid: 49900, currency: 'INR' } },
      payment: { entity: { id: 'pay_ABC', order_id: 'order_ABC', amount: 49900, currency: 'INR', email: 'a@b.com' } },
    },
  });
  const plinkPaidEv = extractRazorpayOrder({
    event: 'payment_link.paid',
    payload: {
      payment_link: { entity: { id: 'plink_ABC', amount_paid: 49900, currency: 'INR', customer: { email: 'a@b.com' } } },
      order: { entity: { id: 'order_ABC', amount_paid: 49900, currency: 'INR' } },
    },
  });
  assert.equal(capturedEv.dedupeKey, 'order_ABC');
  assert.equal(orderPaidEv.dedupeKey, 'order_ABC');
  assert.equal(plinkPaidEv.dedupeKey, 'order_ABC');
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

test('verifyAdminRequest rejects unsigned Cf-Access-Authenticated-User-Email header spoofing', async () => {
  const spoofReq = new Request('https://opskitai.pages.dev/api/admin/bootstrap', {
    headers: {
      'Cf-Access-Authenticated-User-Email': 'attacker@evil.example',
    },
  });
  const res = await verifyAdminRequest(spoofReq, {
    ADMIN_PASSWORD: 'strong-owner-password',
    DOWNLOAD_SIGNING_SECRET: 'download-secret-test',
  });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'unauthorized');
});

test('admin login token binds to password version, domain-separates secret, and revokes on logout', async () => {
  const revocations = new Map();
  const mockDb = {
    async batch(stmts) {
      for (const s of stmts) await s.run();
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
          if (sql.includes('FROM admin_revocations WHERE jti = ?1')) {
            return revocations.has(args[0]) ? { exp: revocations.get(args[0]) } : null;
          }
          return null;
        },
        async run() {
          if (sql.startsWith('INSERT INTO admin_revocations')) {
            revocations.set(args[0], args[1]);
          } else if (sql.startsWith('DELETE FROM admin_revocations')) {
            for (const [k, exp] of revocations.entries()) {
              if (exp <= args[0]) revocations.delete(k);
            }
          }
          return { success: true };
        },
      };
    },
  };

  const env = {
    DB: mockDb,
    ADMIN_PASSWORD: 'initial-password',
    DOWNLOAD_SIGNING_SECRET: 'shared-download-secret',
  };

  const derivedKey = await resolveAdminSigningSecret(env);
  assert.notEqual(derivedKey, env.DOWNLOAD_SIGNING_SECRET);

  const token = await issueAdminSessionForLogin(env);
  const authedReq = new Request('https://opskitai.pages.dev/api/admin/bootstrap', {
    headers: { Cookie: `opskitai_admin=${encodeURIComponent(token)}` },
  });
  assert.equal((await verifyAdminRequest(authedReq, env)).ok, true);

  // Rotating ADMIN_PASSWORD immediately invalidates previously issued tokens
  const rotatedEnv = { ...env, ADMIN_PASSWORD: 'new-rotated-password' };
  assert.equal((await verifyAdminRequest(authedReq, rotatedEnv)).ok, false);

  // Logout revocation blocks token reuse
  await revokeAdminSession(env, token);
  const afterLogout = await verifyAdminRequest(authedReq, env);
  assert.equal(afterLogout.ok, false);
  assert.equal(afterLogout.reason, 'revoked');
});

test('verifySameOriginRequest and login rate limiter enforce CSRF and brute-force limits', async () => {
  const sameOriginReq = new Request('https://opskitai.pages.dev/api/admin/products', {
    method: 'POST',
    headers: { Origin: 'https://opskitai.pages.dev' },
  });
  assert.equal(verifySameOriginRequest(sameOriginReq, {}), true);

  const siblingOriginReq = new Request('https://opskitai.pages.dev/api/admin/products', {
    method: 'POST',
    headers: { Origin: 'https://evil-sub.pages.dev' },
  });
  assert.equal(verifySameOriginRequest(siblingOriginReq, {}), false);

  const noOriginReq = new Request('https://opskitai.pages.dev/api/admin/products', {
    method: 'POST',
  });
  assert.equal(verifySameOriginRequest(noOriginReq, {}), false);

  const kvStore = new Map();
  const mockKv = {
    async get(k) {
      return kvStore.get(k) || null;
    },
    async put(k, v) {
      kvStore.set(k, v);
    },
    async delete(k) {
      kvStore.delete(k);
    },
  };

  const env = { ORDERS_KV: mockKv, ADMIN_SECRET: 'admin-rate-limit-secret' };
  const loginReq = new Request('https://opskitai.pages.dev/api/admin/auth', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '203.0.113.5' },
  });

  const now = 1700000000;
  for (let i = 0; i < 5; i += 1) {
    const check = await checkAdminLoginRateLimit(loginReq, env, now);
    assert.equal(check.allowed, true);
    await recordAdminLoginFailure(env, check.ipHash, now);
  }
  const locked = await checkAdminLoginRateLimit(loginReq, env, now + 10);
  assert.equal(locked.allowed, false);
  assert.ok(locked.retryAfterSec > 0);

  await clearAdminLoginFailures(env, locked.ipHash);
  assert.equal((await checkAdminLoginRateLimit(loginReq, env, now + 10)).allowed, true);
});

test('upload validation blocks SVG/HTML, verifies magic bytes, enforces bounded body, and namespaces public assets', async () => {
  const svgCheck = validateUploadTarget({
    scope: 'public',
    folder: 'thumbnails',
    itemId: 'rag-kit',
    rawName: 'evil.svg',
  });
  assert.equal(svgCheck.ok, false);

  const pngTarget = validateUploadTarget({
    scope: 'public',
    folder: 'thumbnails',
    itemId: 'rag-kit',
    rawName: 'cover photo.png',
  });
  assert.equal(pngTarget.ok, true);
  assert.equal(pngTarget.key, 'public/thumbnails/rag-kit/cover-photo.png');

  const validPngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  assert.equal(verifyUploadMagicBytes(validPngBytes, pngTarget.rule), true);

  const spoofedSvgBytes = encoder.encode('<svg onload="alert(1)"></svg>');
  assert.equal(verifyUploadMagicBytes(spoofedSvgBytes, pngTarget.rule), false);

  const privatePdfTarget = validateUploadTarget({
    scope: 'private',
    itemId: 'paid-guide',
    rawName: 'playbook guide.pdf',
  });
  assert.equal(privatePdfTarget.ok, true);
  assert.equal(privatePdfTarget.key, 'projects/paid-guide/playbook-guide.pdf');
  assert.equal(verifyUploadMagicBytes(encoder.encode('%PDF-1.7\n'), privatePdfTarget.rule), true);
  assert.equal(verifyUploadMagicBytes(encoder.encode('not-a-pdf'), privatePdfTarget.rule), false);

  const oversizedReq = new Request('https://opskitai.pages.dev/api/admin/upload?size=10', {
    method: 'POST',
    body: new Uint8Array(64),
  });
  await assert.rejects(readBoundedBody(oversizedReq, 32), (err) => err.status === 413);
});

test('URL sanitization blocks protocol-relative URLs and catalogStore rejects unsafe URLs / NaN and hides deleted static items', async () => {
  assert.equal(getSafeExternalUrl('//evil.example.com/phish.pdf'), null);
  assert.equal(getSafeExternalUrl('/\\evil.example.com'), null);
  assert.equal(getSafeExternalUrl('/guides/safe.pdf'), '/guides/safe.pdf');

  const dbProducts = new Map();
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
          if (sql.includes('SELECT id, deleted FROM products WHERE id = ?1')) {
            return dbProducts.get(args[0]) || null;
          }
          if (sql.includes('WHERE download_url = ?1')) {
            return null;
          }
          return null;
        },
        async all() {
          if (sql.includes('FROM products')) {
            return { results: Array.from(dbProducts.values()) };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes('deleted, created_at, modified_at')) {
            dbProducts.set(args[0], {
              id: args[0],
              title: args[1],
              category: args[2],
              pricing_type: args[3],
              published: 0,
              deleted: 1,
            });
          } else if (sql.startsWith('INSERT INTO products')) {
            dbProducts.set(args[0], {
              id: args[0],
              title: args[1],
              category: args[2],
              pricing_type: args[3],
              price_inr: args[4],
              price_usd: args[5],
              published: args[29],
              deleted: 0,
              download_url: args[24],
            });
          } else if (sql.startsWith('DELETE FROM products')) {
            dbProducts.delete(args[0]);
          }
          return { success: true };
        },
      };
    },
  };

  await assert.rejects(
    upsertProductInDb({ DB: mockDb }, { id: 'bad-url', title: 'Bad', downloadUrl: 'javascript:alert(1)' }),
    (err) => err.status === 400
  );

  await assert.rejects(
    upsertProductInDb({ DB: mockDb }, { id: 'bad-num', title: 'Bad Num', priceInr: 'not-a-number' }),
    (err) => err.status === 400
  );

  await upsertProductInDb({ DB: mockDb }, { id: 'custom-kit', title: 'Custom Kit' }, { mode: 'create' });
  await assert.rejects(
    upsertProductInDb({ DB: mockDb }, { id: 'custom-kit', title: 'Overwrite Attempt' }, { mode: 'create' }),
    (err) => err.status === 409
  );

  // Deleting a static catalog item creates a tombstone that hides it from getCatalogData
  await deleteProductInDb({ DB: mockDb }, 'open-ultron-guide');
  const catalogAfterDelete = await getCatalogData({ DB: mockDb });
  assert.equal(catalogAfterDelete.items.some((i) => i.id === 'open-ultron-guide'), false);
});

test('Razorpay webhook extraction skips void@razorpay.com, parseEmailSender validates @, and failed email keeps D1 order for retry/resend', async () => {
  const rzp = extractRazorpayOrder({
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_upi_1',
          amount: 49900,
          currency: 'INR',
          email: 'void@razorpay.com',
          notes: { itemId: 'college-rag-kit', email: 'Student@College.edu' },
        },
      },
      order: {
        entity: {
          id: 'order_1',
          notes: [],
        },
      },
    },
  });
  assert.equal(rzp.email, 'Student@College.edu');
  assert.equal(rzp.itemHints.itemId, 'college-rag-kit');

  assert.equal(parseEmailSender('', '@opskitai'), null);
  assert.deepEqual(parseEmailSender('OpsKitAI <sender@opskitai.dev>', '@opskitai'), {
    name: 'OpsKitAI',
    email: 'sender@opskitai.dev',
  });

  const rows = [];
  const db = {
    prepare(sql) {
      let args = [];
      return {
        bind(...vals) {
          args = vals;
          return this;
        },
        async first() {
          if (sql.includes('WHERE dedupe_key')) {
            return rows.find((r) => r.dedupe_key === args[0]) || null;
          }
          if (sql.includes('WHERE order_id = ?1')) {
            return rows.find((r) => r.order_id === args[0]) || null;
          }
          return null;
        },
        async run() {
          if (sql.startsWith('INSERT INTO orders')) {
            const existing = rows.find((r) => r.dedupe_key === args[0]);
            if (existing) return { success: true, meta: { changes: 0 } };
            rows.push({
              id: rows.length + 1,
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
              email_sent: 0,
              resend_count: 0,
              last_sent_at: null,
              created_at: args[10],
            });
            return { success: true, meta: { changes: 1 } };
          }
          if (sql.startsWith('UPDATE orders SET email_sent = 1')) {
            const row = rows.find((r) => r.dedupe_key === args[1]);
            if (row) {
              row.email_sent = 1;
              row.last_sent_at = args[0];
            }
          } else if (sql.startsWith('UPDATE orders SET resend_count')) {
            const row = rows.find((r) => r.id === args[1]);
            if (row) {
              row.resend_count += 1;
              row.email_sent = 1;
              row.last_sent_at = args[0];
            }
          }
          return { success: true, meta: { changes: 1 } };
        },
      };
    },
  };

  const product = {
    id: 'college-rag-kit',
    title: 'College RAG Kit',
    pricingType: 'paid',
    priceInr: 499,
    archiveName: 'college-rag-kit.zip',
    r2Key: 'projects/college-rag-kit.zip',
  };

  const env = {
    DB: db,
    DOWNLOAD_SIGNING_SECRET: 'signing-secret-test',
    BREVO_API_KEY: 'xkeysib-test',
    EMAIL_FROM: 'OpsKitAI <sender@opskitai.dev>',
  };

  await assert.rejects(
    fulfillPaidOrder({
      env,
      provider: 'razorpay',
      dedupeKey: 'pay_upi_1',
      orderId: 'pay_upi_1',
      email: rzp.email,
      currency: 'INR',
      amountMinor: 49900,
      amountLabel: '₹499',
      resolvedProduct: product,
      requestOrigin: 'https://opskitai.pages.dev',
      fetchImpl: async () => new Response('sender rejected', { status: 400 }),
    }),
    /Brevo API error \(400\)/
  );

  // Paid order is persisted in D1 with email_sent = 0 so Admin Orders & Resend work
  assert.equal(rows.length, 1);
  assert.equal(rows[0].email_sent, 0);
  assert.equal(rows[0].email, 'student@college.edu');

  // Resend succeeds and flips email_sent to 1
  const resent = await resendOrderDownload({
    env,
    orderId: 'pay_upi_1',
    requireEmailMatch: false,
    requestOrigin: 'https://opskitai.pages.dev',
    fetchImpl: async () => new Response(JSON.stringify({ messageId: 'ok' }), { status: 201 }),
  });
  assert.equal(resent.ok, true);
  assert.equal(rows[0].email_sent, 1);
  assert.equal(rows[0].resend_count, 1);
});

test('shareable catalog filter URLs, /item/<slug> parsing, and dynamic Open Graph HTML rendering work', () => {
  const parsedHomepage = parseCatalogRoute({ pathname: '/', search: '', hash: '' });
  assert.equal(parsedHomepage.category, 'Guide');
  assert.equal(parsedHomepage.onlyLatest, true);
  assert.equal(parsedHomepage.priceFilter, 'all');

  const parsedLatestOff = parseCatalogRoute({ pathname: '/', search: '?latest=0', hash: '' });
  assert.equal(parsedLatestOff.category, 'Guide');
  assert.equal(parsedLatestOff.onlyLatest, false);

  const parsedCategoryShare = parseCatalogRoute({ pathname: '/', search: '?category=Github', hash: '' });
  assert.equal(parsedCategoryShare.category, 'Github');
  assert.equal(parsedCategoryShare.onlyLatest, false);

  const parsedFilter = parseCatalogRoute({
    pathname: '/',
    search: '?category=github&price=free&latest=1&q=ultron',
    hash: '',
  });
  assert.equal(parsedFilter.category, 'Github');
  assert.equal(parsedFilter.priceFilter, 'free');
  assert.equal(parsedFilter.onlyLatest, true);
  assert.equal(parsedFilter.searchQuery, 'ultron');
  assert.equal(parsedFilter.itemId, '');

  const parsedItemPath = parseCatalogRoute({ pathname: '/item/open-ultron-guide/', search: '', hash: '' });
  assert.equal(parsedItemPath.itemId, 'open-ultron-guide');

  const parsedItemQuery = parseCatalogRoute({ pathname: '/', search: '?item=open-ultron-guide', hash: '' });
  assert.equal(parsedItemQuery.itemId, 'open-ultron-guide');

  const parsedItemHash = parseCatalogRoute({ pathname: '/', search: '', hash: '#/item/open-ultron-guide' });
  assert.equal(parsedItemHash.itemId, 'open-ultron-guide');

  assert.equal(buildCatalogUrl({ category: 'Guide', priceFilter: 'all', onlyLatest: true, searchQuery: '' }), '/');
  assert.equal(buildCatalogUrl({ category: 'Guide', priceFilter: 'all', onlyLatest: false, searchQuery: '' }), '/?latest=0');
  assert.equal(
    getShareableFilterUrl({ category: 'Github', priceFilter: 'all', onlyLatest: false, searchQuery: '' }, 'Guide', 'https://opskitai.pages.dev'),
    'https://opskitai.pages.dev/?category=Github'
  );
  assert.equal(
    getShareableFilterUrl({ category: 'Project', priceFilter: 'paid', onlyLatest: true, searchQuery: 'rag' }, 'Guide', 'https://opskitai.pages.dev'),
    'https://opskitai.pages.dev/?category=Project&price=paid&latest=1&q=rag'
  );
  assert.equal(
    getShareableItemUrl('open-ultron-guide', 'https://opskitai.pages.dev'),
    'https://opskitai.pages.dev/item/open-ultron-guide'
  );

  // Verify recently uploaded items sort to the top ahead of older & static entries
  const sorted = sortCatalogItems([
    { id: 'old-static', sortOrder: 0, isLatest: true },
    { id: 'older-upload', sortOrder: 0, isLatest: true, createdAt: '2026-12-26T10:00:00.000Z' },
    { id: 'newest-upload', sortOrder: 0, isLatest: false, createdAt: '2026-12-31T10:00:00.000Z' },
    { id: 'second-bucket', sortOrder: 1, isLatest: true, createdAt: '2026-12-31T12:00:00.000Z' },
  ]);
  assert.deepEqual(
    sorted.map((x) => x.id),
    ['newest-upload', 'older-upload', 'old-static', 'second-bucket']
  );

  const sampleShell = `<!doctype html><html><head>
    <title>OpsKitAI — Resources, Setup Guides &amp; Projects</title>
    <meta
      name="description"
      content="Default desc"
    />
    <link rel="canonical" href="https://opskitai.pages.dev/" />
    <meta property="og:url" content="https://opskitai.pages.dev/" />
    <meta property="og:title" content="Default OG" />
    <meta
      property="og:description"
      content="Default OG Desc"
    />
    <meta property="og:image" content="https://opskitai.pages.dev/opskitai-avatar.jpg" />
    <meta name="twitter:title" content="Default TW" />
    <meta
      name="twitter:description"
      content="Default TW Desc"
    />
    <meta name="twitter:image" content="https://opskitai.pages.dev/opskitai-avatar.jpg" />
  </head><body><noscript>Home</noscript></body></html>`;

  const rendered = renderItemHtml(
    sampleShell,
    {
      id: 'smart-campus-rag',
      title: 'Smart Campus RAG Bot',
      category: 'Project',
      summary: 'Complete RAG bot with folder tree & deployment kit.',
      thumbnailUrl: '/api/assets?key=public%2Fthumbnails%2Fsmart-campus-rag%2Fcover.png',
    },
    'https://opskitai.pages.dev'
  );

  assert.match(rendered, /<title>Smart Campus RAG Bot — OpsKitAI<\/title>/);
  assert.match(rendered, /<link rel="canonical" href="https:\/\/opskitai\.pages\.dev\/item\/smart-campus-rag" \/>/);
  assert.match(rendered, /property="og:image" content="https:\/\/opskitai\.pages\.dev\/api\/assets\?key=public%2Fthumbnails%2Fsmart-campus-rag%2Fcover\.png"/);
  assert.match(rendered, /Complete RAG bot with folder tree &amp; deployment kit\./);
});
