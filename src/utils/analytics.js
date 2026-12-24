/**
 * Non-blocking fire-and-forget client analytics helper.
 * Uses `navigator.sendBeacon` with `keepalive` fetch fallback so clicks/views add 0ms lag.
 */

const SESSION_PV_KEY = 'opskitai_pv_sent';

function postEvent(payload) {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon('/api/track', blob)) return;
    }
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Ignore telemetry failures silently
  }
}

export function trackPageViewOncePerSession() {
  if (typeof window === 'undefined') return;
  try {
    if (window.sessionStorage.getItem(SESSION_PV_KEY)) return;
    window.sessionStorage.setItem(SESSION_PV_KEY, '1');
  } catch {
    // Continue if storage blocked
  }
  postEvent({ event: 'page_view' });
}

export function trackItemView(itemId) {
  if (!itemId) return;
  postEvent({ event: 'item_view', itemId });
}

export function trackItemDownload(itemId) {
  if (!itemId) return;
  postEvent({ event: 'item_download', itemId });
}

export function trackCheckoutOpen(itemId) {
  if (!itemId) return;
  postEvent({ event: 'checkout_open', itemId });
}

export function trackReelClick(reelId) {
  postEvent({ event: 'reel_click', itemId: reelId || '' });
}
