import { isSafeR2Key, sanitizeFilename } from './delivery.js';

export const MAX_UPLOAD_BYTES = 95 * 1024 * 1024;
const ALLOWED_PUBLIC_FOLDERS = new Set(['thumbnails', 'guides', 'reels']);

function hasPrefix(bytes, signature) {
  if (!bytes || bytes.length < signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (bytes[i] !== signature[i]) return false;
  }
  return true;
}

function isWebpBytes(bytes) {
  return (
    bytes &&
    bytes.length >= 12 &&
    hasPrefix(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

function isMp4Bytes(bytes) {
  return (
    bytes &&
    bytes.length >= 8 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  );
}

const ZIP_RULE = { contentType: 'application/zip', verify: (b) => hasPrefix(b, [0x50, 0x4b]) };
const PDF_RULE = { contentType: 'application/pdf', verify: (b) => hasPrefix(b, [0x25, 0x50, 0x44, 0x46, 0x2d]) };

const UPLOAD_RULES = {
  private: {
    zip: ZIP_RULE,
    pdf: PDF_RULE,
  },
  thumbnails: {
    png: { contentType: 'image/png', verify: (b) => hasPrefix(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
    jpg: { contentType: 'image/jpeg', verify: (b) => hasPrefix(b, [0xff, 0xd8, 0xff]) },
    jpeg: { contentType: 'image/jpeg', verify: (b) => hasPrefix(b, [0xff, 0xd8, 0xff]) },
    webp: { contentType: 'image/webp', verify: isWebpBytes },
  },
  reels: {
    mp4: { contentType: 'video/mp4', verify: isMp4Bytes },
    webm: { contentType: 'video/webm', verify: (b) => hasPrefix(b, [0x1a, 0x45, 0xdf, 0xa3]) },
    png: { contentType: 'image/png', verify: (b) => hasPrefix(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
    jpg: { contentType: 'image/jpeg', verify: (b) => hasPrefix(b, [0xff, 0xd8, 0xff]) },
    jpeg: { contentType: 'image/jpeg', verify: (b) => hasPrefix(b, [0xff, 0xd8, 0xff]) },
    webp: { contentType: 'image/webp', verify: isWebpBytes },
  },
  guides: {
    pdf: PDF_RULE,
    zip: ZIP_RULE,
  },
};

export function validateUploadTarget({ scope, folder, itemId, rawName }) {
  const cleanScope = scope === 'public' ? 'public' : 'private';
  const cleanFolder = String(folder || 'guides')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/^-+|-+$/g, '');

  if (cleanScope === 'public' && !ALLOWED_PUBLIC_FOLDERS.has(cleanFolder)) {
    return { ok: false, status: 400, error: 'Unsupported public upload folder.' };
  }

  const cleanItemId = String(itemId || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  const safeName = sanitizeFilename(rawName, 'upload.bin')
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._-]/g, '-');

  const extIdx = safeName.lastIndexOf('.');
  const ext = extIdx > 0 ? safeName.slice(extIdx + 1).toLowerCase() : '';
  const slotRules = cleanScope === 'private' ? UPLOAD_RULES.private : UPLOAD_RULES[cleanFolder];

  if (!ext || !slotRules || !slotRules[ext]) {
    const allowedList = slotRules ? Object.keys(slotRules).join(', ') : '';
    return {
      ok: false,
      status: 400,
      error: `Unsupported file type ".${ext || 'unknown'}". Allowed: ${allowedList}.`,
    };
  }

  let key;
  if (cleanScope === 'private') {
    const owner = cleanItemId && cleanItemId !== 'general' ? cleanItemId : `item-${Date.now().toString(36)}`;
    key = `projects/${owner}/${safeName}`;
  } else if (cleanItemId && !['general', 'product', 'reel'].includes(cleanItemId)) {
    key = `public/${cleanFolder}/${cleanItemId}/${safeName}`;
  } else {
    key = `public/${cleanFolder}/${Date.now().toString(36)}-${safeName}`;
  }

  if (!isSafeR2Key(key)) {
    return { ok: false, status: 400, error: 'Invalid upload object key.' };
  }

  return {
    ok: true,
    scope: cleanScope,
    folder: cleanFolder,
    safeName,
    ext,
    key,
    rule: slotRules[ext],
  };
}

export function verifyUploadMagicBytes(bytes, rule) {
  if (!bytes || bytes.byteLength === 0) return false;
  return Boolean(rule?.verify(bytes));
}

export function formatByteSize(byteLength) {
  if (!Number.isFinite(byteLength) || byteLength <= 0) return '';
  if (byteLength > 1024 * 1024) {
    return `${(byteLength / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(byteLength / 1024))} KB`;
}

export async function readBoundedBody(request, maxBytes = MAX_UPLOAD_BYTES) {
  const headerLen = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(headerLen) && headerLen > maxBytes) {
    const err = new Error('File exceeds 95 MB upload cap.');
    err.status = 413;
    throw err;
  }

  if (!request.body) {
    const err = new Error('Missing file body.');
    err.status = 400;
    throw err;
  }

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value && value.byteLength > 0) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        const err = new Error('File exceeds 95 MB upload cap.');
        err.status = 413;
        throw err;
      }
      chunks.push(value);
    }
  }

  if (total === 0) {
    const err = new Error('Empty file body.');
    err.status = 400;
    throw err;
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}
