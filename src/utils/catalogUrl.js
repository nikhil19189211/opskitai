import { CATEGORIES } from '../data/catalog.js';

const DEFAULT_CATEGORY = CATEGORIES[0] || 'Guide';

export function matchCategory(rawCategory, categories = CATEGORIES) {
  const clean = String(rawCategory || '').trim().toLowerCase();
  if (!clean) return categories[0] || DEFAULT_CATEGORY;
  return categories.find((c) => c.toLowerCase() === clean) || categories[0] || DEFAULT_CATEGORY;
}

export function extractItemSlugFromLocation({ pathname = '/', search = '', hash = '' } = {}) {
  const cleanPath = String(pathname || '/').replace(/\/+$/g, '') || '/';
  if (cleanPath.startsWith('/item/')) {
    const slug = decodeURIComponent(cleanPath.slice('/item/'.length)).trim();
    if (slug) return slug;
  }

  const cleanHash = String(hash || '');
  if (cleanHash.startsWith('#/item/')) {
    const slugPart = cleanHash.slice('#/item/'.length).split('?')[0];
    const slug = decodeURIComponent(slugPart || '').trim();
    if (slug) return slug;
  }

  const params = new URLSearchParams(String(search || ''));
  const queryItem = params.get('item');
  if (queryItem && queryItem.trim()) {
    return queryItem.trim();
  }

  return '';
}

export function parseCatalogRoute(locationLike = {}, categories = CATEGORIES) {
  const { pathname = '/', search = '', hash = '' } = locationLike || {};
  const params = new URLSearchParams(String(search || ''));
  const rawPrice = String(params.get('price') || 'all').trim().toLowerCase();
  const priceFilter = rawPrice === 'free' || rawPrice === 'paid' ? rawPrice : 'all';
  const latestVal = String(params.get('latest') || '').trim().toLowerCase();
  const onlyLatest = latestVal === '1' || latestVal === 'true';
  const searchQuery = String(params.get('q') || '');
  const rawCategory = params.get('category');

  return {
    category: rawCategory ? matchCategory(rawCategory, categories) : categories[0] || DEFAULT_CATEGORY,
    hasExplicitCategory: Boolean(rawCategory),
    priceFilter,
    onlyLatest,
    searchQuery,
    itemId: extractItemSlugFromLocation({ pathname, search, hash }),
  };
}

export function buildCatalogUrl(
  { category, priceFilter = 'all', onlyLatest = false, searchQuery = '', itemId = '' } = {},
  defaultCategory = DEFAULT_CATEGORY
) {
  const cleanItemId = String(itemId || '').trim();
  if (cleanItemId) {
    return `/item/${encodeURIComponent(cleanItemId)}`;
  }

  const params = new URLSearchParams();
  if (category && category !== defaultCategory) {
    params.set('category', category);
  }
  if (priceFilter === 'free' || priceFilter === 'paid') {
    params.set('price', priceFilter);
  }
  if (onlyLatest) {
    params.set('latest', '1');
  }
  const cleanSearch = String(searchQuery || '').trim();
  if (cleanSearch) {
    params.set('q', cleanSearch);
  }

  const qs = params.toString();
  return qs ? `/?${qs}` : '/';
}

export function getShareableItemUrl(itemId, origin = '') {
  const cleanOrigin = String(origin || '').replace(/\/+$/g, '');
  const path = `/item/${encodeURIComponent(String(itemId || '').trim())}`;
  return cleanOrigin ? `${cleanOrigin}${path}` : path;
}

export function getShareableFilterUrl(filters, defaultCategory = DEFAULT_CATEGORY, origin = '') {
  const cleanOrigin = String(origin || '').replace(/\/+$/g, '');
  const path = buildCatalogUrl({ ...filters, itemId: '' }, defaultCategory);
  return cleanOrigin ? `${cleanOrigin}${path}` : path;
}
