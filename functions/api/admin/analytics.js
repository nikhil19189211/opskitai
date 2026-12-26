/**
 * Cloudflare Pages Function: GET /api/admin/analytics?range=7d|30d|all
 * Protected admin endpoint returning visitor counts, 14-day series, countries, and per-item stats.
 */

import { getAnalyticsDashboard } from '../../../server/analyticsStore.js';
import { verifyAdminRequest } from '../../../server/delivery.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env);
  if (!auth.ok) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const url = new URL(request.url);
    const range = url.searchParams.get('range') || '30d';
    const analytics = await getAnalyticsDashboard(env, { range });
    return Response.json(analytics, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error(JSON.stringify({ message: 'admin analytics failed', error: String(error) }));
    return Response.json(
      { error: 'Failed to load analytics.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
