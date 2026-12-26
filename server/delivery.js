/**
 * Shared Cloudflare Pages / Web Crypto helpers for:
 *   - Razorpay HMAC-SHA256 webhook verification
 *   - Dodo Payments (Standard Webhooks: `whsec_` base64 + `v1,<base64>`) verification
 *   - Expiring signed R2 download tokens
 *   - Admin signed HttpOnly cookie + Cloudflare Access verification
 *   - Resend transactional delivery emails + D1/KV order persistence & resend
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function toBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function toBase64Url(bytes) {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64(str) {
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  return fromBase64(padded);
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSafeR2Key(r2Key) {
  if (!r2Key || typeof r2Key !== 'string') return false;
  const trimmed = r2Key.trim();
  if (!trimmed || trimmed.startsWith('/') || trimmed.includes('..') || trimmed.includes('\\')) {
    return false;
  }
  return /^[a-zA-Z0-9._/-]+$/.test(trimmed);
}

export function sanitizeFilename(filename, fallback = 'opskitai-project.zip') {
  const clean = String(filename || fallback)
    .replace(/["\\\r\n/]/g, '-')
    .trim();
  return clean || fallback;
}

export async function constantTimeEqual(a, b) {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', textEncoder.encode(String(a ?? ''))),
    crypto.subtle.digest('SHA-256', textEncoder.encode(String(b ?? ''))),
  ]);
  if (typeof crypto.subtle.timingSafeEqual === 'function') {
    return crypto.subtle.timingSafeEqual(hashA, hashB);
  }
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

async function hmacSha256Raw(keyBytes, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', key, textEncoder.encode(message));
}

async function hmacSha256(secret, message) {
  return hmacSha256Raw(textEncoder.encode(secret), message);
}

export async function verifyRazorpaySignature(rawBody, signatureHeader, secret) {
  if (!rawBody || !signatureHeader || !secret) return false;
  const computed = toHex(await hmacSha256(secret, rawBody));
  return constantTimeEqual(computed, signatureHeader.trim().toLowerCase());
}

/**
 * Verifies Dodo Payments Standard Webhooks signatures:
 *   Signed content = "{webhook-id}.{webhook-timestamp}.{rawBody}"
 *   Key = base64-decoded secret after stripping optional "whsec_" prefix
 *   Header = space-separated "v1,<base64>" entries
 */
export async function verifyDodoWebhookSignature(
  rawBody,
  headers,
  secret,
  { nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300 } = {}
) {
  if (!rawBody || !headers || !secret) return false;

  const webhookId = headers['webhook-id'] || headers['Webhook-Id'] || '';
  const webhookTimestamp = headers['webhook-timestamp'] || headers['Webhook-Timestamp'] || '';
  const webhookSignature = headers['webhook-signature'] || headers['Webhook-Signature'] || '';

  if (!webhookId || !webhookTimestamp || !webhookSignature) return false;

  const tsNum = Number(webhookTimestamp);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > toleranceSec) {
    return false;
  }

  let keyBytes;
  try {
    const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
    keyBytes = secret.startsWith('whsec_') ? fromBase64(cleanSecret) : textEncoder.encode(cleanSecret);
  } catch {
    return false;
  }

  const expectedB64 = toBase64(
    new Uint8Array(await hmacSha256Raw(keyBytes, `${webhookId}.${webhookTimestamp}.${rawBody}`))
  );

  const candidates = String(webhookSignature)
    .split(/\s+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

  for (const candidate of candidates) {
    const commaIdx = candidate.indexOf(',');
    if (commaIdx <= 0) continue;
    const version = candidate.slice(0, commaIdx);
    const sigValue = candidate.slice(commaIdx + 1);
    if (version === 'v1' && (await constantTimeEqual(expectedB64, sigValue))) {
      return true;
    }
  }
  return false;
}

export async function createSignedDownloadToken(
  {
    itemId,
    r2Key,
    archiveName,
    orderId,
    email = '',
    ttlHours = 72,
    nowSec = Math.floor(Date.now() / 1000),
  },
  secret
) {
  if (!secret) throw new Error('Missing DOWNLOAD_SIGNING_SECRET');
  if (!isSafeR2Key(r2Key)) throw new Error('Invalid R2 object key');

  const safeTtlHours = Math.max(1, Number(ttlHours) || 72);
  const payload = {
    itemId: String(itemId || ''),
    r2Key: r2Key.trim(),
    archiveName: sanitizeFilename(archiveName, r2Key.split('/').pop()),
    orderId: String(orderId || ''),
    email: String(email || ''),
    exp: Math.floor(nowSec) + Math.round(safeTtlHours * 3600),
  };

  const payloadB64 = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const sigBytes = new Uint8Array(await hmacSha256(secret, payloadB64));
  return `${payloadB64}.${toBase64Url(sigBytes)}`;
}

export async function verifySignedDownloadToken(
  token,
  secret,
  nowSec = Math.floor(Date.now() / 1000)
) {
  if (!token || typeof token !== 'string' || !secret) {
    return { valid: false, reason: 'missing_token_or_secret' };
  }

  const dotIndex = token.indexOf('.');
  if (dotIndex <= 0 || dotIndex === token.length - 1) {
    return { valid: false, reason: 'malformed_token' };
  }

  const payloadB64 = token.slice(0, dotIndex);
  const providedSigB64 = token.slice(dotIndex + 1);
  const expectedSigB64 = toBase64Url(new Uint8Array(await hmacSha256(secret, payloadB64)));

  if (!(await constantTimeEqual(expectedSigB64, providedSigB64))) {
    return { valid: false, reason: 'invalid_signature' };
  }

  let payload;
  try {
    payload = JSON.parse(textDecoder.decode(fromBase64Url(payloadB64)));
  } catch {
    return { valid: false, reason: 'invalid_payload' };
  }

  if (!payload || typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return { valid: false, reason: 'expired' };
  }

  if (!isSafeR2Key(payload.r2Key)) {
    return { valid: false, reason: 'invalid_r2_key' };
  }

  return { valid: true, payload };
}

export function validatePaidAmount({ paidMinor, currency, product }) {
  if (!product || product.pricingType !== 'paid') return true;
  const code = String(currency || 'INR').toUpperCase();
  const expectedMajor = code === 'INR' ? Number(product.priceInr || 0) : Number(product.priceUsd || 0);
  if (!expectedMajor || expectedMajor <= 0) return true;
  const expectedMinor = Math.round(expectedMajor * 100);
  // Allow slight FX variance for EUR/GBP checkouts, strict floor for INR/USD
  const floorMinor = code === 'INR' || code === 'USD' ? expectedMinor : Math.round(expectedMinor * 0.7);
  return Number(paidMinor || 0) >= floorMinor;
}

export function formatMajorCurrency(amountMajor, currency = 'INR') {
  const code = String(currency || 'INR').toUpperCase();
  const amount = Number(amountMajor) || 0;
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${code} ${amount}`;
  }
}

const EMAIL_ADDR_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseEmailSender(rawFrom, fallbackEmail = '') {
  for (const candidate of [rawFrom, fallbackEmail]) {
    const raw = String(candidate || '').trim();
    if (!raw) continue;
    const match = raw.match(/^(.*?)\s*<([^<>]+)>$/);
    if (match) {
      const email = match[2].trim();
      if (EMAIL_ADDR_RE.test(email)) {
        return {
          name: match[1].trim() || 'OpsKitAI',
          email,
        };
      }
      continue;
    }
    if (EMAIL_ADDR_RE.test(raw)) {
      return { name: 'OpsKitAI', email: raw };
    }
  }
  return null;
}

export async function sendDeliveryEmail({
  env,
  toEmail,
  itemTitle,
  archiveName,
  orderId,
  amountLabel,
  provider,
  downloadUrl,
  expiresHours,
  fetchImpl = fetch,
}) {
  const sender = parseEmailSender(env?.EMAIL_FROM, env?.SUPPORT_EMAIL);
  if (!sender?.email) {
    throw new Error('Missing EMAIL_FROM or SUPPORT_EMAIL sender address');
  }

  const supportHandle = env?.SUPPORT_EMAIL || '@opskitai';
  const subject = `Your OpsKitAI Download: ${itemTitle} (${orderId})`;

  const textBody = [
    `Thanks for purchasing from OpsKitAI (@opskitai).`,
    ``,
    `Project: ${itemTitle}`,
    `Archive: ${archiveName}`,
    `Order ID: ${orderId}`,
    amountLabel ? `Paid: ${amountLabel} (${provider})` : `Provider: ${provider}`,
    ``,
    `Direct Download Link (valid for ${expiresHours} hours):`,
    downloadUrl,
    ``,
    `Link expired? Visit ${env?.PUBLIC_SITE_URL || ''}/ and use your Order ID (${orderId}) + email, or contact ${supportHandle}.`,
  ].join('\n');

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#F8F5F0; padding:24px; color:#1C1917;">
      <div style="max-width:540px; margin:0 auto; background:#FFFFFF; border:1px solid rgba(28,25,23,0.1); border-radius:16px; padding:24px;">
        <div style="font-size:12px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#C2410C;">OpsKitAI Delivery</div>
        <h1 style="font-size:20px; margin:8px 0 6px; color:#1C1917;">${escapeHtml(itemTitle)}</h1>
        <p style="font-size:14px; line-height:1.6; color:#57534E; margin:0 0 18px;">
          Your payment is confirmed. Use the button below to download your private project archive.
        </p>

        <div style="background:#F8F5F0; border:1px solid rgba(28,25,23,0.08); border-radius:12px; padding:14px; margin-bottom:20px; font-size:13px;">
          <div><strong>Order ID:</strong> <code>${escapeHtml(orderId)}</code></div>
          <div style="margin-top:4px;"><strong>Archive:</strong> <code>${escapeHtml(archiveName)}</code></div>
          ${amountLabel ? `<div style="margin-top:4px;"><strong>Amount Paid:</strong> ${escapeHtml(amountLabel)} (${escapeHtml(provider)})</div>` : ''}
        </div>

        <a href="${escapeHtml(downloadUrl)}" style="display:inline-block; background:#C2410C; color:#FFFFFF; text-decoration:none; font-weight:600; font-size:14px; padding:12px 22px; border-radius:999px;">
          Download Project Archive
        </a>

        <p style="font-size:12px; color:#78716C; margin-top:18px; line-height:1.5;">
          Link expires in ${escapeHtml(expiresHours)} hours. Save your Order ID (<code>${escapeHtml(orderId)}</code>) — contact ${escapeHtml(supportHandle)} anytime if you need a fresh link.
        </p>
      </div>
    </div>
  `.trim();

  const brevoKey = String(env?.BREVO_API_KEY || '').trim();
  const resendKey = String(env?.RESEND_API_KEY || '').trim();

  // Prefer Brevo (works with a verified Gmail sender without a custom domain)
  if (brevoKey) {
    const res = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: toEmail }],
        ...(env.SUPPORT_EMAIL ? { replyTo: { email: String(env.SUPPORT_EMAIL).trim() } } : {}),
        subject,
        htmlContent: htmlBody,
        textContent: textBody,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Brevo API error (${res.status}): ${errText}`);
    }
    return res.json();
  }

  // Fallback to Resend if configured with a verified custom domain
  if (resendKey) {
    const fromHeader = String(env.EMAIL_FROM || '').trim() || `${sender.name} <${sender.email}>`;
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromHeader,
        to: [toEmail],
        ...(env.SUPPORT_EMAIL ? { reply_to: String(env.SUPPORT_EMAIL).trim() } : {}),
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend API error (${res.status}): ${errText}`);
    }
    return res.json();
  }

  throw new Error('Missing BREVO_API_KEY or RESEND_API_KEY secret');
}

async function ensureOrdersSchema(db) {
  if (!db || typeof db.prepare !== 'function') return;
  try {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT, dedupe_key TEXT UNIQUE NOT NULL,
          order_id TEXT NOT NULL, provider TEXT NOT NULL, item_id TEXT NOT NULL,
          item_title TEXT NOT NULL, r2_key TEXT NOT NULL, email TEXT NOT NULL,
          currency TEXT NOT NULL, amount_minor INTEGER NOT NULL DEFAULT 0,
          amount_label TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'paid',
          email_sent INTEGER NOT NULL DEFAULT 0, resend_count INTEGER NOT NULL DEFAULT 0,
          last_sent_at TEXT DEFAULT NULL, created_at TEXT NOT NULL
        )`
      )
      .run();
  } catch {
    // Ignore when running against minimal unit-test mocks without DDL support
  }
}

export async function fulfillPaidOrder({
  env,
  provider,
  dedupeKey,
  orderId,
  email,
  currency = 'INR',
  amountMinor = 0,
  amountLabel = '',
  resolvedProduct,
  requestOrigin,
  fetchImpl = fetch,
}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) {
    return { ok: false, status: 400, reason: 'missing_buyer_email' };
  }

  if (!resolvedProduct || !isSafeR2Key(resolvedProduct.r2Key)) {
    return { ok: false, status: 400, reason: 'missing_or_invalid_r2_key' };
  }

  if (!validatePaidAmount({ paidMinor: amountMinor, currency, product: resolvedProduct })) {
    return { ok: false, status: 400, reason: 'underpaid_amount' };
  }

  const fullDedupeKey = `${provider}:${dedupeKey}`;
  const inFlightWindowMs = 15000;

  if (env?.DB) {
    await ensureOrdersSchema(env.DB);
    const existing = await env.DB.prepare(
      'SELECT order_id, email_sent, created_at FROM orders WHERE dedupe_key = ?1 LIMIT 1'
    )
      .bind(fullDedupeKey)
      .first();
    if (existing?.email_sent === 1) {
      return { ok: true, duplicate: true, orderId: existing.order_id };
    }
    if (existing && existing.created_at && Date.now() - Date.parse(existing.created_at) < inFlightWindowMs) {
      return { ok: true, duplicate: true, inFlight: true, orderId: existing.order_id };
    }
  } else if (env?.ORDERS_KV) {
    const alreadySent = await env.ORDERS_KV.get(`order:${fullDedupeKey}`);
    if (alreadySent) {
      return { ok: true, duplicate: true, orderId };
    }
  }

  const ttlHours = Math.max(1, Number(env?.DOWNLOAD_TTL_HOURS) || 72);
  const signingSecret = String(env?.DOWNLOAD_SIGNING_SECRET || '').trim();
  const token = await createSignedDownloadToken(
    {
      itemId: resolvedProduct.id,
      r2Key: resolvedProduct.r2Key,
      archiveName: resolvedProduct.archiveName,
      orderId,
      email: normalizedEmail,
      ttlHours,
    },
    signingSecret
  );

  const baseOrigin = (String(env?.PUBLIC_SITE_URL || '').trim() || requestOrigin || '').replace(/\/+$/g, '');
  const downloadUrl = `${baseOrigin}/api/download?token=${encodeURIComponent(token)}`;
  const nowIso = new Date().toISOString();

  if (env?.DB) {
    const claimRes = await env.DB.prepare(
      `INSERT INTO orders (
        dedupe_key, order_id, provider, item_id, item_title, r2_key, email,
        currency, amount_minor, amount_label, status, email_sent, resend_count, last_sent_at, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 'paid', 0, 0, NULL, ?11)
      ON CONFLICT(dedupe_key) DO NOTHING`
    )
      .bind(
        fullDedupeKey,
        orderId,
        provider,
        resolvedProduct.id,
        resolvedProduct.title,
        resolvedProduct.r2Key,
        normalizedEmail,
        String(currency || 'INR').toUpperCase(),
        Number(amountMinor) || 0,
        amountLabel,
        nowIso
      )
      .run();

    if (claimRes?.meta?.changes === 0) {
      const current = await env.DB.prepare(
        'SELECT order_id, email_sent, created_at FROM orders WHERE dedupe_key = ?1 LIMIT 1'
      )
        .bind(fullDedupeKey)
        .first();
      if (current?.email_sent === 1) {
        return { ok: true, duplicate: true, orderId: current.order_id };
      }
      if (current && current.created_at && Date.now() - Date.parse(current.created_at) < inFlightWindowMs) {
        return { ok: true, duplicate: true, inFlight: true, orderId: current.order_id };
      }
    }
  }

  await sendDeliveryEmail({
    env,
    toEmail: normalizedEmail,
    itemTitle: resolvedProduct.title,
    archiveName: resolvedProduct.archiveName,
    orderId,
    amountLabel,
    provider,
    downloadUrl,
    expiresHours: ttlHours,
    fetchImpl,
  });

  if (env?.DB) {
    await env.DB.prepare(
      'UPDATE orders SET email_sent = 1, last_sent_at = ?1 WHERE dedupe_key = ?2'
    )
      .bind(nowIso, fullDedupeKey)
      .run();
  }

  if (env?.ORDERS_KV) {
    await env.ORDERS_KV.put(
      `order:${fullDedupeKey}`,
      JSON.stringify({
        orderId,
        provider,
        itemId: resolvedProduct.id,
        r2Key: resolvedProduct.r2Key,
        email: normalizedEmail,
        amountLabel,
        sentAt: nowIso,
      })
    );
  }

  return { ok: true, duplicate: false, orderId, email: normalizedEmail, r2Key: resolvedProduct.r2Key };
}

export async function resendOrderDownload({
  env,
  orderId,
  email,
  requestOrigin,
  requireEmailMatch = true,
  fetchImpl = fetch,
}) {
  if (!env?.DB) {
    return { ok: false, status: 503, reason: 'orders_db_not_bound' };
  }

  const cleanOrderId = String(orderId || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanOrderId || (requireEmailMatch && !cleanEmail)) {
    return { ok: false, status: 400, reason: 'missing_order_or_email' };
  }

  const order = requireEmailMatch
    ? await env.DB.prepare(
        'SELECT * FROM orders WHERE order_id = ?1 AND lower(email) = ?2 LIMIT 1'
      )
        .bind(cleanOrderId, cleanEmail)
        .first()
    : await env.DB.prepare('SELECT * FROM orders WHERE order_id = ?1 LIMIT 1')
        .bind(cleanOrderId)
        .first();

  if (!order) {
    return { ok: false, status: 404, reason: 'order_not_found' };
  }

  const archiveName = sanitizeFilename(order.r2_key?.split('/').pop(), 'opskitai-project.zip');
  const ttlHours = Math.max(1, Number(env?.DOWNLOAD_TTL_HOURS) || 72);
  const token = await createSignedDownloadToken(
    {
      itemId: order.item_id,
      r2Key: order.r2_key,
      archiveName,
      orderId: order.order_id,
      email: order.email,
      ttlHours,
    },
    String(env?.DOWNLOAD_SIGNING_SECRET || '').trim()
  );

  const baseOrigin = (String(env?.PUBLIC_SITE_URL || '').trim() || requestOrigin || '').replace(/\/+$/g, '');
  const downloadUrl = `${baseOrigin}/api/download?token=${encodeURIComponent(token)}`;
  const nowIso = new Date().toISOString();

  await sendDeliveryEmail({
    env,
    toEmail: order.email,
    itemTitle: order.item_title,
    archiveName,
    orderId: order.order_id,
    amountLabel: order.amount_label,
    provider: order.provider,
    downloadUrl,
    expiresHours: ttlHours,
    fetchImpl,
  });

  await env.DB.prepare(
    'UPDATE orders SET resend_count = resend_count + 1, last_sent_at = ?1, email_sent = 1 WHERE id = ?2'
  )
    .bind(nowIso, order.id)
    .run();

  return { ok: true, orderId: order.order_id, email: order.email };
}

/* ============================================================================
 * Admin Cookie Auth + Cloudflare Access Support
 * ============================================================================ */

const ADMIN_COOKIE_NAME = 'opskitai_admin';
const ADMIN_MAX_LOGIN_FAILURES = 5;
const ADMIN_LOGIN_WINDOW_SEC = 900;
const jwksCache = new Map();

export function getAdminSigningSecret(env) {
  return env?.ADMIN_SECRET || env?.DOWNLOAD_SIGNING_SECRET || '';
}

export async function resolveAdminSigningSecret(env) {
  if (env?.ADMIN_SECRET) return String(env.ADMIN_SECRET);
  if (env?.DOWNLOAD_SIGNING_SECRET) {
    return toHex(await hmacSha256(env.DOWNLOAD_SIGNING_SECRET, 'opskitai:admin-session:v1'));
  }
  return '';
}

async function computePasswordVersion(password, secret) {
  if (!password || !secret) return '';
  const mac = await hmacSha256(secret, `pv:${password}`);
  return toHex(mac).slice(0, 16);
}

function randomJti() {
  if (typeof crypto?.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export async function ensureAdminSecuritySchema(db) {
  if (!db) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS admin_revocations (
      jti TEXT PRIMARY KEY,
      exp INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS admin_login_attempts (
      ip_hash TEXT PRIMARY KEY,
      failures INTEGER NOT NULL DEFAULT 0,
      window_start INTEGER NOT NULL,
      locked_until INTEGER NOT NULL DEFAULT 0
    )`),
  ]);
}

export async function createAdminSessionToken(
  secret,
  { ttlHours = 12, nowSec = Math.floor(Date.now() / 1000), pwdDigest = '', jti = '' } = {}
) {
  if (!secret) throw new Error('Missing ADMIN_SECRET or DOWNLOAD_SIGNING_SECRET');
  const payload = {
    typ: 'admin_session',
    role: 'admin',
    jti: jti || randomJti(),
    ...(pwdDigest ? { pv: pwdDigest } : {}),
    exp: Math.floor(nowSec) + Math.round(ttlHours * 3600),
  };
  const payloadB64 = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const sigB64 = toBase64Url(new Uint8Array(await hmacSha256(secret, payloadB64)));
  return `${payloadB64}.${sigB64}`;
}

export async function decodeVerifiedAdminSession(
  token,
  secret,
  nowSec = Math.floor(Date.now() / 1000),
  { expectedPwdDigest = '' } = {}
) {
  if (!token || !secret) return { valid: false };
  const dot = token.indexOf('.');
  if (dot <= 0 || dot === token.length - 1) return { valid: false };
  const payloadB64 = token.slice(0, dot);
  const sigB64 = token.slice(dot + 1);
  const expectedSigB64 = toBase64Url(new Uint8Array(await hmacSha256(secret, payloadB64)));
  if (!(await constantTimeEqual(expectedSigB64, sigB64))) return { valid: false };
  try {
    const payload = JSON.parse(textDecoder.decode(fromBase64Url(payloadB64)));
    if (
      payload?.typ !== 'admin_session' ||
      payload?.role !== 'admin' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec
    ) {
      return { valid: false };
    }
    if (expectedPwdDigest && payload.pv !== expectedPwdDigest) {
      return { valid: false };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false };
  }
}

export async function verifyAdminSessionToken(
  token,
  secret,
  nowSec = Math.floor(Date.now() / 1000),
  options = {}
) {
  const res = await decodeVerifiedAdminSession(token, secret, nowSec, options);
  return res.valid;
}

export async function revokeAdminSession(env, token) {
  const secret = await resolveAdminSigningSecret(env);
  if (!secret || !token) return false;
  const decoded = await decodeVerifiedAdminSession(token, secret);
  if (!decoded.valid || !decoded.payload?.jti) return false;

  const { jti, exp } = decoded.payload;
  const nowSec = Math.floor(Date.now() / 1000);
  if (env?.DB) {
    await ensureAdminSecuritySchema(env.DB);
    await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO admin_revocations (jti, exp) VALUES (?1, ?2) ON CONFLICT(jti) DO UPDATE SET exp = ?2'
      ).bind(jti, exp),
      env.DB.prepare('DELETE FROM admin_revocations WHERE exp <= ?1').bind(nowSec),
    ]);
  }
  if (env?.ORDERS_KV) {
    const ttl = Math.max(60, exp - nowSec);
    await env.ORDERS_KV.put(`revoked_admin:${jti}`, '1', { expirationTtl: ttl });
  }
  return true;
}

async function isAdminSessionRevoked(env, jti) {
  if (!jti) return false;
  if (env?.DB) {
    try {
      await ensureAdminSecuritySchema(env.DB);
      const row = await env.DB.prepare('SELECT exp FROM admin_revocations WHERE jti = ?1 LIMIT 1')
        .bind(jti)
        .first();
      if (row) return true;
    } catch {
      // Fall through to KV check if DB schema check fails unexpectedly
    }
  }
  if (env?.ORDERS_KV) {
    const revoked = await env.ORDERS_KV.get(`revoked_admin:${jti}`);
    if (revoked) return true;
  }
  return false;
}

function readCookie(cookieHeader, name) {
  if (!cookieHeader) return '';
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      try {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      } catch {
        return '';
      }
    }
  }
  return '';
}

export function buildAdminCookieHeader(token, maxAgeSec = 43200, isHttps = true, path = '/api/admin') {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    `Path=${path}`,
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSec}`,
  ];
  if (maxAgeSec <= 0) {
    parts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  }
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function verifySameOriginRequest(request, env) {
  let expectedOrigin;
  try {
    expectedOrigin = new URL(request.url).origin;
  } catch {
    return false;
  }

  const allowedOrigins = new Set([expectedOrigin]);
  if (env?.PUBLIC_SITE_URL) {
    try {
      allowedOrigins.add(new URL(env.PUBLIC_SITE_URL).origin);
    } catch {
      // Ignore malformed PUBLIC_SITE_URL
    }
  }

  const originHeader = request.headers.get('Origin');
  if (originHeader) {
    try {
      return allowedOrigins.has(new URL(originHeader).origin);
    } catch {
      return false;
    }
  }

  const refererHeader = request.headers.get('Referer');
  if (refererHeader) {
    try {
      return allowedOrigins.has(new URL(refererHeader).origin);
    } catch {
      return false;
    }
  }

  return false;
}

async function computeClientIpHash(request, secret) {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  const digest = await hmacSha256(secret || 'opskitai-ip-limit', `admin-login:${ip}`);
  return toHex(digest).slice(0, 24);
}

export async function checkAdminLoginRateLimit(request, env, nowSec = Math.floor(Date.now() / 1000)) {
  const secret = await resolveAdminSigningSecret(env);
  const ipHash = await computeClientIpHash(request, secret);

  if (env?.DB) {
    await ensureAdminSecuritySchema(env.DB);
    const row = await env.DB.prepare(
      'SELECT failures, window_start, locked_until FROM admin_login_attempts WHERE ip_hash = ?1 LIMIT 1'
    )
      .bind(ipHash)
      .first();
    if (row && Number(row.locked_until || 0) > nowSec) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Number(row.locked_until) - nowSec),
        ipHash,
      };
    }
  } else if (env?.ORDERS_KV) {
    const raw = await env.ORDERS_KV.get(`admin_limit:${ipHash}`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Number(parsed.lockedUntil || 0) > nowSec) {
          return {
            allowed: false,
            retryAfterSec: Math.max(1, Number(parsed.lockedUntil) - nowSec),
            ipHash,
          };
        }
      } catch {
        // Ignore malformed KV entry
      }
    }
  }

  return { allowed: true, retryAfterSec: 0, ipHash };
}

export async function recordAdminLoginFailure(env, ipHash, nowSec = Math.floor(Date.now() / 1000)) {
  if (!ipHash) return;
  if (env?.DB) {
    await ensureAdminSecuritySchema(env.DB);
    const row = await env.DB.prepare(
      'SELECT failures, window_start FROM admin_login_attempts WHERE ip_hash = ?1 LIMIT 1'
    )
      .bind(ipHash)
      .first();
    const withinWindow = row && nowSec - Number(row.window_start || 0) <= ADMIN_LOGIN_WINDOW_SEC;
    const nextFailures = withinWindow ? Number(row.failures || 0) + 1 : 1;
    const windowStart = withinWindow ? Number(row.window_start) : nowSec;
    const lockedUntil = nextFailures >= ADMIN_MAX_LOGIN_FAILURES ? nowSec + ADMIN_LOGIN_WINDOW_SEC : 0;

    await env.DB.prepare(
      `INSERT INTO admin_login_attempts (ip_hash, failures, window_start, locked_until)
       VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(ip_hash) DO UPDATE SET failures = ?2, window_start = ?3, locked_until = ?4`
    )
      .bind(ipHash, nextFailures, windowStart, lockedUntil)
      .run();
  } else if (env?.ORDERS_KV) {
    const raw = await env.ORDERS_KV.get(`admin_limit:${ipHash}`);
    let prev = null;
    try {
      prev = raw ? JSON.parse(raw) : null;
    } catch {
      prev = null;
    }
    const withinWindow = prev && nowSec - Number(prev.windowStart || 0) <= ADMIN_LOGIN_WINDOW_SEC;
    const failures = withinWindow ? Number(prev.failures || 0) + 1 : 1;
    const windowStart = withinWindow ? Number(prev.windowStart) : nowSec;
    const lockedUntil = failures >= ADMIN_MAX_LOGIN_FAILURES ? nowSec + ADMIN_LOGIN_WINDOW_SEC : 0;
    await env.ORDERS_KV.put(
      `admin_limit:${ipHash}`,
      JSON.stringify({ failures, windowStart, lockedUntil }),
      { expirationTtl: ADMIN_LOGIN_WINDOW_SEC }
    );
  }
}

export async function clearAdminLoginFailures(env, ipHash) {
  if (!ipHash) return;
  if (env?.DB) {
    await ensureAdminSecuritySchema(env.DB);
    await env.DB.prepare('DELETE FROM admin_login_attempts WHERE ip_hash = ?1').bind(ipHash).run();
  } else if (env?.ORDERS_KV) {
    await env.ORDERS_KV.delete(`admin_limit:${ipHash}`);
  }
}

async function verifyCloudflareAccessJwt(request, env, { nowSec = Math.floor(Date.now() / 1000), fetchImpl = fetch } = {}) {
  if (env?.ENABLE_CF_ACCESS_ADMIN !== 'true') return null;

  const teamDomain = String(env?.CF_ACCESS_TEAM_DOMAIN || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/g, '');
  const expectedAud = String(env?.CF_ACCESS_AUD || '').trim();
  const allowList = String(env?.ADMIN_ALLOWED_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (!teamDomain || !expectedAud || allowList.length === 0) return null;

  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt) return null;

  const parts = jwt.split('.');
  if (parts.length !== 3) return null;

  let header;
  let payload;
  try {
    header = JSON.parse(textDecoder.decode(fromBase64Url(parts[0])));
    payload = JSON.parse(textDecoder.decode(fromBase64Url(parts[1])));
  } catch {
    return null;
  }

  if (header?.alg !== 'RS256' || !header?.kid) return null;

  const expectedIss = `https://${teamDomain}`;
  const audList = Array.isArray(payload?.aud) ? payload.aud : [payload?.aud];
  if (payload?.iss !== expectedIss || !audList.includes(expectedAud)) return null;
  if (typeof payload?.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload?.nbf === 'number' && payload.nbf > nowSec) return null;

  const email = String(payload?.email || '').trim().toLowerCase();
  if (!email || !allowList.includes(email)) return null;

  const headerEmail = request.headers.get('Cf-Access-Authenticated-User-Email');
  if (headerEmail && headerEmail.trim().toLowerCase() !== email) return null;

  const cacheEntry = jwksCache.get(teamDomain);
  let keys = cacheEntry && cacheEntry.expiresAt > nowSec ? cacheEntry.keys : null;
  if (!keys) {
    const certsRes = await fetchImpl(`${expectedIss}/cdn-cgi/access/certs`, {
      headers: { Accept: 'application/json' },
    });
    if (!certsRes.ok) return null;
    const certsJson = await certsRes.json().catch(() => null);
    keys = Array.isArray(certsJson?.keys) ? certsJson.keys : [];
    jwksCache.set(teamDomain, { keys, expiresAt: nowSec + 300 });
  }

  const jwk = keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!jwk) return null;

  try {
    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = fromBase64Url(parts[2]);
    const signingInput = textEncoder.encode(`${parts[0]}.${parts[1]}`);
    const validSig = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, sigBytes, signingInput);
    return validSig ? { ok: true, actor: email, method: 'cf_access' } : null;
  } catch {
    return null;
  }
}

export async function issueAdminSessionForLogin(env) {
  const secret = await resolveAdminSigningSecret(env);
  if (!secret) throw new Error('Missing ADMIN_SECRET or DOWNLOAD_SIGNING_SECRET');
  const pwdDigest = await computePasswordVersion(env?.ADMIN_PASSWORD || '', secret);
  return createAdminSessionToken(secret, { pwdDigest });
}

export async function verifyAdminRequest(request, env, options = {}) {
  const cfAuth = await verifyCloudflareAccessJwt(request, env, options);
  if (cfAuth?.ok) return cfAuth;

  const secret = await resolveAdminSigningSecret(env);
  if (!secret) return { ok: false, reason: 'admin_secret_missing' };

  const expectedPwdDigest = await computePasswordVersion(env?.ADMIN_PASSWORD || '', secret);
  const cookieToken = readCookie(request.headers.get('Cookie') || '', ADMIN_COOKIE_NAME);
  if (!cookieToken) return { ok: false, reason: 'unauthorized' };

  const decoded = await decodeVerifiedAdminSession(
    cookieToken,
    secret,
    options.nowSec ?? Math.floor(Date.now() / 1000),
    { expectedPwdDigest }
  );
  if (!decoded.valid) return { ok: false, reason: 'unauthorized' };

  if (await isAdminSessionRevoked(env, decoded.payload?.jti)) {
    return { ok: false, reason: 'revoked' };
  }

  return { ok: true, actor: 'admin', method: 'cookie' };
}
