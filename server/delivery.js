/**
 * Shared Cloudflare Pages / Web Crypto helpers for:
 *   - Payment webhook HMAC-SHA256 verification (Razorpay & Stripe)
 *   - Expiring signed R2 download tokens
 *   - Resend transactional delivery emails with Order ID + download URL
 *
 * Uses only standard Web APIs (Web Crypto, Fetch, TextEncoder) so it runs in
 * Cloudflare Pages Functions and Node.js test runners with zero dependencies.
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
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

/**
 * Constant-time equality check over SHA-256 digests so mismatched lengths
 * cannot leak information through timing differences.
 */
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

async function hmacSha256(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', key, textEncoder.encode(message));
}

export async function verifyRazorpaySignature(rawBody, signatureHeader, secret) {
  if (!rawBody || !signatureHeader || !secret) return false;
  const computed = toHex(await hmacSha256(secret, rawBody));
  return constantTimeEqual(computed, signatureHeader.trim().toLowerCase());
}

export async function verifyStripeSignature(
  rawBody,
  signatureHeader,
  secret,
  { nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300 } = {}
) {
  if (!rawBody || !signatureHeader || !secret) return false;

  const parts = signatureHeader.split(',').map((part) => part.trim());
  let timestampStr = '';
  const signatures = [];

  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key === 't') timestampStr = val;
    if (key === 'v1' && val) signatures.push(val.toLowerCase());
  }

  const timestamp = Number(timestampStr);
  if (!Number.isFinite(timestamp) || signatures.length === 0) return false;
  if (Math.abs(nowSec - timestamp) > toleranceSec) return false;

  const expected = toHex(await hmacSha256(secret, `${timestampStr}.${rawBody}`));
  for (const candidate of signatures) {
    if (await constantTimeEqual(expected, candidate)) {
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

export function resolveCatalogItem(hints = {}, catalogItems = []) {
  const itemId = String(hints.itemId || '').trim();
  const matched = itemId ? catalogItems.find((item) => item.id === itemId) : null;

  const r2Key = String(matched?.r2Key || hints.r2Key || '').trim();
  if (!isSafeR2Key(r2Key)) {
    return null;
  }

  return {
    id: matched?.id || itemId || 'opskitai-project',
    title: matched?.title || String(hints.title || 'OpsKitAI Project Archive').trim(),
    archiveName: sanitizeFilename(
      matched?.archiveName || hints.archiveName || r2Key.split('/').pop(),
      'opskitai-project.zip'
    ),
    r2Key,
  };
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
  if (!env?.RESEND_API_KEY) {
    throw new Error('Missing RESEND_API_KEY secret');
  }
  if (!env?.EMAIL_FROM) {
    throw new Error('Missing EMAIL_FROM configuration');
  }

  const supportHandle = env.SUPPORT_EMAIL || '@opskitai';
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
    `Need a fresh link later? Reply to this email or DM ${supportHandle} with your Order ID (${orderId}).`,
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

  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [toEmail],
      ...(env.SUPPORT_EMAIL ? { reply_to: env.SUPPORT_EMAIL } : {}),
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

export async function fulfillPaidOrder({
  env,
  provider,
  dedupeKey,
  orderId,
  email,
  amountLabel,
  itemHints,
  requestOrigin,
  catalogItems,
  fetchImpl = fetch,
}) {
  if (!email) {
    return { ok: false, status: 400, reason: 'missing_buyer_email' };
  }

  const resolvedItem = resolveCatalogItem(itemHints, catalogItems);
  if (!resolvedItem) {
    return { ok: false, status: 400, reason: 'missing_or_invalid_r2_key' };
  }

  const kvKey = `order:${provider}:${dedupeKey}`;
  if (env?.ORDERS_KV) {
    const alreadySent = await env.ORDERS_KV.get(kvKey);
    if (alreadySent) {
      return { ok: true, duplicate: true, orderId };
    }
  }

  const ttlHours = Math.max(1, Number(env?.DOWNLOAD_TTL_HOURS) || 72);
  const token = await createSignedDownloadToken(
    {
      itemId: resolvedItem.id,
      r2Key: resolvedItem.r2Key,
      archiveName: resolvedItem.archiveName,
      orderId,
      email,
      ttlHours,
    },
    env?.DOWNLOAD_SIGNING_SECRET
  );

  const baseOrigin = (env?.PUBLIC_SITE_URL || requestOrigin || '').replace(/\/+$/g, '');
  const downloadUrl = `${baseOrigin}/api/download?token=${encodeURIComponent(token)}`;

  await sendDeliveryEmail({
    env,
    toEmail: email,
    itemTitle: resolvedItem.title,
    archiveName: resolvedItem.archiveName,
    orderId,
    amountLabel,
    provider,
    downloadUrl,
    expiresHours: ttlHours,
    fetchImpl,
  });

  if (env?.ORDERS_KV) {
    await env.ORDERS_KV.put(
      kvKey,
      JSON.stringify({
        orderId,
        provider,
        itemId: resolvedItem.id,
        r2Key: resolvedItem.r2Key,
        email,
        amountLabel,
        sentAt: new Date().toISOString(),
      })
    );
  }

  return { ok: true, duplicate: false, orderId, email, r2Key: resolvedItem.r2Key };
}
