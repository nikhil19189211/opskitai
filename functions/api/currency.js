/**
 * Cloudflare Pages Edge Function: GET /api/currency
 * Reads Cloudflare's automatic `request.cf.country` header to return the
 * visitor's localized currency code with zero external API calls.
 */

const EUROZONE_COUNTRIES = new Set([
  'AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK',
]);

export async function onRequestGet(context) {
  const country = (context.request?.cf?.country || '').toUpperCase();

  let currency = 'USD';
  if (country === 'IN') {
    currency = 'INR';
  } else if (country === 'GB') {
    currency = 'GBP';
  } else if (EUROZONE_COUNTRIES.has(country)) {
    currency = 'EUR';
  }

  return new Response(
    JSON.stringify({ country: country || null, currency }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}
