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
  const rawCategory = params.get('category');
  const itemId = extractItemSlugFromLocation({ pathname, search, hash });
  const hasExplicitLatest = params.has('latest');
  const latestVal = String(params.get('latest') || '').trim().toLowerCase();
  const onlyLatest = hasExplicitLatest
    ? latestVal === '1' || latestVal === 'true'
    : !rawCategory && !itemId;
  const searchQuery = String(params.get('q') || '');

  return {
    category: rawCategory ? matchCategory(rawCategory, categories) : categories[0] || DEFAULT_CATEGORY,
    hasExplicitCategory: Boolean(rawCategory),
    priceFilter,
    onlyLatest,
    searchQuery,
    itemId,
  };
}

export function buildCatalogUrl(
  { category, priceFilter = 'all', onlyLatest = true, searchQuery = '', itemId = '' } = {},
  defaultCategory = DEFAULT_CATEGORY
) {
  const cleanItemId = String(itemId || '').trim();
  if (cleanItemId) {
    return `/item/${encodeURIComponent(cleanItemId)}`;
  }

  const resolvedCategory = category || defaultCategory;
  const isDefaultCategory = resolvedCategory === defaultCategory;
  const params = new URLSearchParams();
  if (!isDefaultCategory) {
    params.set('category', resolvedCategory);
  }
  if (priceFilter === 'free' || priceFilter === 'paid') {
    params.set('price', priceFilter);
  }
  if (isDefaultCategory && !onlyLatest) {
    params.set('latest', '0');
  } else if (!isDefaultCategory && onlyLatest) {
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
