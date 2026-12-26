import { CATEGORIES } from '../../data/catalog';

export const PRODUCT_CATEGORIES = CATEGORIES;
export const STATUS_BADGES = ['', 'Latest', 'Popular', 'Trending', 'Must Try', 'Updated'];
export const MAX_UPLOAD_BYTES = 95 * 1024 * 1024;

export const REEL_GRADIENTS = [
  { id: 'teal', label: 'Deep Teal', value: 'from-[#0F766E] via-[#115E59] to-[#134E4A]' },
  { id: 'terracotta', label: 'Burnt Terracotta', value: 'from-[#C2410C] via-[#9A3412] to-[#431407]' },
  { id: 'slate', label: 'Midnight Slate', value: 'from-[#1E293B] via-[#334155] to-[#0F172A]' },
  { id: 'amber', label: 'Warm Amber', value: 'from-[#B45309] via-[#92400E] to-[#451A03]' },
  { id: 'charcoal', label: 'Studio Charcoal', value: 'from-[#292524] via-[#44403C] to-[#1C1917]' },
];

export const EMPTY_ANALYTICS = {
  range: '30d',
  summary: {
    todayVisitors: 0,
    todayPageViews: 0,
    uniqueVisitors: 0,
    pageViews: 0,
    itemViews: 0,
    itemDownloads: 0,
    checkoutOpens: 0,
    reelClicks: 0,
  },
  dailySeries: [],
  byItem: {},
  topCountries: [],
};

export const EMPTY_PRODUCT = {
  id: '',
  title: '',
  category: PRODUCT_CATEGORIES[0] || 'Guide',
  pricingType: 'paid',
  priceInr: 299,
  priceUsd: 9,
  version: 'v1.0',
  statusBadge: 'Latest',
  license: 'Open Playbook (@opskitai)',
  sortOrder: 0,
  thumbnailUrl: '',
  archiveName: '',
  fileSize: '',
  summary: '',
  stackText: 'React, Node.js',
  r2Key: '',
  razorpayUrl: '',
  dodoProductId: '',
  downloadUrl: '',
  demoUrl: '',
  isLatest: true,
  published: true,
};

export const EMPTY_REEL = {
  id: '',
  tag: 'AI Workflow',
  title: '',
  metric: 'Setup guide',
  gradient: REEL_GRADIENTS[0].value,
  videoUrl: '',
  posterUrl: '',
  href: '',
  guideId: '',
  sortOrder: 0,
  isLatest: true,
  published: true,
};

export function normalizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isValidUrlOrRelativePath(raw, { allowRelative = true } = {}) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return true;
  if (allowRelative && trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.startsWith('/\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const regionDisplay =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

export function formatCountryLabel(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean || clean === 'XX') return 'Local / Unknown';
  try {
    return regionDisplay ? `${regionDisplay.of(clean) || clean} (${clean})` : clean;
  } catch {
    return clean;
  }
}
