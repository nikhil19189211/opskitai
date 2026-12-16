/**
 * Location-aware currency formatting for OpsKitAI.
 * 1. Uses zero-latency timezone + browser locale detection synchronously.
 * 2. When deployed on Cloudflare Pages, refines via `/api/currency` (`request.cf.country`).
 * 3. Respects any manual override saved in localStorage.
 */

export const SUPPORTED_CURRENCIES = {
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'INR',
    locale: 'en-IN',
    rateFromInr: 1,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD',
    locale: 'en-US',
    rateFromInr: 1 / 84,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    label: 'EUR',
    locale: 'de-DE',
    rateFromInr: 1 / 91,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    label: 'GBP',
    locale: 'en-GB',
    rateFromInr: 1 / 106,
  },
};

const STORAGE_KEY = 'opskitai_currency_override';

export function detectVisitorCurrency() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const lang = (navigator.language || '').toLowerCase();
    const langs = (navigator.languages || [lang]).map((l) => l.toLowerCase());

    if (
      tz === 'Asia/Kolkata' ||
      tz === 'Asia/Calcutta' ||
      langs.some((l) => l.endsWith('-in') || l === 'hi' || l.startsWith('hi-'))
    ) {
      return { code: 'INR', source: 'auto' };
    }

    if (tz === 'Europe/London' || langs.some((l) => l === 'en-gb')) {
      return { code: 'GBP', source: 'auto' };
    }

    if (tz.startsWith('Europe/')) {
      return { code: 'EUR', source: 'auto' };
    }

    return { code: 'USD', source: 'auto' };
  } catch {
    return { code: 'USD', source: 'auto' };
  }
}

export async function detectCurrencyFromEdge(signal) {
  try {
    const res = await fetch('/api/currency', {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;

    const data = await res.json();
    if (data?.currency && SUPPORTED_CURRENCIES[data.currency]) {
      return { code: data.currency, source: 'auto' };
    }
    return null;
  } catch {
    return null;
  }
}

export function hasManualCurrencyOverride() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return Boolean(saved && SUPPORTED_CURRENCIES[saved]);
  } catch {
    return false;
  }
}

export function getInitialCurrencyState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED_CURRENCIES[saved]) {
      return { code: saved, source: 'manual' };
    }
  } catch {
    // Ignore storage access errors
  }
  return detectVisitorCurrency();
}

export function saveCurrencyOverride(code) {
  try {
    if (!code) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, code);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function resolveItemPrice(item, currencyCode) {
  if (!item || item.pricingType !== 'paid') {
    return { amount: 0, formatted: 'Free' };
  }

  const cfg = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.USD;

  if (currencyCode === 'INR' && typeof item.priceInr === 'number') {
    return {
      amount: item.priceInr,
      formatted: `₹${item.priceInr.toLocaleString('en-IN')}`,
    };
  }

  if (currencyCode === 'USD' && typeof item.priceUsd === 'number') {
    return {
      amount: item.priceUsd,
      formatted: `$${item.priceUsd}`,
    };
  }

  const baseInr = typeof item.priceInr === 'number' ? item.priceInr : (item.priceUsd || 9) * 84;
  const converted = Math.max(1, Math.round(baseInr * cfg.rateFromInr));

  return {
    amount: converted,
    formatted: `${cfg.symbol}${converted.toLocaleString(cfg.locale)}`,
  };
}
