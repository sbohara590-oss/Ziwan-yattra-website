/* ZIWAN YATTRA privacy-conscious website analytics client.
 * Add this script tag to pages you want to measure, after setting the API URL:
 * <script src="/analytics-client.js" data-endpoint="https://YOUR-ANALYTICS-SERVICE.onrender.com/api/events" defer></script>
 */
(() => {
  'use strict';
  const currentScript = document.currentScript;
  const endpoint = currentScript?.dataset?.endpoint;
  if (!endpoint) { console.warn('[ZY Analytics] data-endpoint is missing.'); return; }
  try { if (new URL(endpoint).protocol !== 'https:') return; } catch { return; }

  const storageKey = 'zy_analytics_session_v1';
  let sessionId;
  try {
    sessionId = sessionStorage.getItem(storageKey);
    if (!sessionId) {
      sessionId = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      sessionStorage.setItem(storageKey, sessionId);
    }
  } catch { sessionId = `tab_${Date.now()}_${Math.random().toString(36).slice(2)}`; }

  function track(eventName, metadata = {}) {
    const allowed = ['page_view', 'tool_use', 'search', 'ai_open', 'ai_message', 'feedback', 'custom'];
    if (!allowed.includes(eventName)) return;
    const payload = {
      event_name: eventName,
      page_path: `${location.pathname}${location.hash ? '' : ''}`.slice(0, 240) || '/',
      session_id: sessionId,
      referrer: document.referrer || '',
      metadata: metadata && typeof metadata === 'object' ? metadata : {}
    };
    const body = JSON.stringify(payload);
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: 'application/json' });
        if (navigator.sendBeacon(endpoint, blob)) return;
      }
    } catch { /* fallback below */ }
    fetch(endpoint, { method: 'POST', mode: 'cors', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  }

  window.ZYAnalytics = Object.freeze({ track });
  track('page_view');
})();
