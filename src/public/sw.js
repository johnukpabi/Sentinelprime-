// SENTINEL FX PRIME service worker: app-shell cache + signal push notifications.
const CACHE = 'sentinel-fxprime-v2-2-40';   /* v2.3.120 FX AI shortcut on owner More tab */   /* v2.3.119 FX AI owner section */   /* v2.3.114: refresh for STRATEGY LAB page */   /* v2.3.113: refresh for VANE universe rows restyle */   /* v2.3.112: refresh for VANE synthetics-out scan universe */   /* v2.3.111: refresh for VANE universe list */   /* v2.3.110: refresh for VANE push-alert fix + spider card on top */   /* v2.3.109: refresh for /s3/ swing-stop board config */   /* v2.3.108: refresh for SIGNAL BOARD orbit seat + /s3/ FX flow fix */   /* v2.3.107: refresh for the /s3/ signal board entry */   /* v2.3.104: force app-shell refresh so v2.3.103/104 Vane fixes reach phones (owner saw stale tight stop) */   /* v2.3.88: fresh app shell so the Eye session gate (tested hours 8:00–22:00 Lagos) reaches phones at once */
const SHELL = ['/app.js', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];
/* v2.2.04: the Christmas dresser must never be frozen by this cache */
const NEVER_CACHE = /\/(?:dress|xmas|reviews|mp|lotpro|goat)\.js/i;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/gs/api/') || u.pathname.endsWith('.mp4')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.headers.get('x-lock-page') !== '1') { const c = r.clone(); if (!NEVER_CACHE.test(u.pathname)) caches.open(CACHE).then(x => x.put(e.request, c)).catch(() => {}); } return r; })
    .catch(() => caches.match(u.pathname === '/' ? '/' : e.request).then(m => m || new Response('<h2 style="font-family:sans-serif;color:#ddd;background:#000;padding:30px">Sentinel FX Prime is offline. Check your internet connection.</h2>', { headers: { 'Content-Type': 'text/html' } }))));
});
// Push: the server sends a wake-up ping; we fetch the latest event and show it.
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let title = 'Sentinel FX Prime', body = 'New update from your desk', tag = 'sfx', url = '/', ring = null;
    try {
      let s = null; try { s = e.data ? e.data.json() : null; } catch {}            // alert text is inside the push (works while the phone sleeps)
      if (!s) s = await (await fetch('/api/push/latest', { cache: 'no-store' })).json();
      if (s && s.chat) { title = s.title || '💬 Prime Chat'; body = s.body || ''; tag = s.tag || 'chat'; url = s.live ? (/^\/\?plive=1$/.test(s.room || '') ? '/?plive=1' : '/?live=1') : '/?chat=1';
        if (s.ring && /^(https:\/\/|\/\?plive=1$)/.test(s.room || '')) ring = s.room;   // v1.6.2 call-style
        if (s.live) { try { (await clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(c => c.postMessage({ t: 'prime-live' })); } catch {} } }
      else if (s && s.anubis) { title = s.title || '⚖️ ANUBIS'; body = s.body || ''; tag = s.id || 'anubis'; url = '/?go=anubis'; }   // v2.3.32 ⚖️ ANUBIS watch alerts
      else if (s && (s.plus || s.crt)) { title = s.title || '💎 Prime Plus'; body = s.body || ''; tag = s.id || 'plus'; url = s.nimp ? '/?tab=plus' : '/?tab=edge'; }   // v1.9.8 Prime Plus
      else if (s && s.fvgx) { title = s.title || '🧲 FVG · iFVG ELITE'; body = s.body || ''; tag = s.id || 'fvgx'; url = '/?tab=fvgx'; }   // v1.9.76
      else if (s && s.ws) { title = s.title || '🏦 WALL STREET'; body = s.body || ''; tag = s.id || 'ws'; url = '/?tab=ws'; }   // v1.9.71
      else if (s && s.liq) { title = s.title || '💧 LIQUIDITY'; body = s.body || ''; tag = s.id || 'liq'; url = '/?tab=liq'; }   // v1.9.69
      else if (s && s.nine) { title = s.title || '🛡 NINE AGENTS'; body = s.body || ''; tag = s.id || 'nine'; url = '/?tab=nine'; }   // v1.9.66
      else if (s && s.fsig) { title = s.title || '📒 Forming signal'; body = s.body || ''; tag = s.id || 'fsig'; url = '/?tab=signal'; }   // v1.9.34
      else if (s && s.gs) { title = s.title || '🎯 Gap Sniper'; body = s.body || ''; tag = s.id || 'gs'; url = '/?tab=gs'; }   // v1.9.12
      else if (s && s.nimp) { title = s.title || '📰 High-impact news'; body = s.body || ''; tag = s.id || 'nimp'; url = '/?tab=news'; }   // v1.9.27
      else if (s && s.wyw) { title = s.title || '🧲 Wyckoff early warning'; body = s.body || ''; tag = s.id || 'wyw'; url = '/?tab=isd'; }   // v1.9.53b
      else if (s && s.ka) { title = s.title || '🤖 Key Level Agents'; body = s.body || ''; tag = s.id || 'ka'; url = '/?tab=agents'; }   // v1.9.29
      else if (s && s.edge) { title = s.title || '💠 PRIME X'; body = s.body || ''; tag = s.id || 'edge'; url = '/?tab=edge'; }   // v1.9.22
      else if (s && s.eye) { title = s.title || '👁 EYE LIVE SIGNAL'; body = s.body || ''; tag = s.id || 'eye'; url = '/?tab=eye'; }   /* v2.3.81 owner Dec28: Eye LOCKED = everything agrees, pushed live */
      else if (s && s.owner) { title = s.title || '👑 Owner update'; body = s.body || ''; tag = s.id || 'owner'; url = '/?tab=owner'; }
      else if (s && s.forming) { title = `🧩 FORMING · ${s.dir} ${s.sym} · Quality ${s.pq}/100`; body = `${s.rel ? '🕒 Released ' + new Date(s.rel).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) + ' WAT · ' : ''}NOT A SIGNAL · price now ${s.now}${s.pend ? ` · ${s.dir} only if price comes back ${s.pend.toUpperCase()} to ${s.entry}` : ' · at the entry'}\nEntry ${s.entry} · ⛔ SL ${s.sl} · TP1 ${s.tp1} · ${s.fam} ${s.pct}%\nWait for the real signal before entering.`; tag = 'form-' + s.sym; url = '/?tab=forming&sym=' + encodeURIComponent(s.sym); }
      else if (s && s.brief) { title = s.title || '☀️ Daily Briefing'; body = s.body || ''; tag = s.id || 'brief'; url = '/?tab=analysis'; }
      else if (s && s.test) { title = s.bg ? '🔔 Background alert test ✓' : '🔔 Sentinel FX Prime test alert'; body = s.bg ? 'Alerts reach you even when the app is closed or the phone is locked.' : 'Alerts are working. You will be notified when the agents publish a signal.'; }
      else if (s && s.newsAlert) {
        title = s.phase === 'start' ? `🔴 RED-FOLDER · NOW LIVE · ${s.country}` : `🔴 RED-FOLDER · ${s.country} in ${s.minutes} min`;
        body = s.phase === 'start' ? `${s.event} · ${s.timeLagos} WAT · Existing blackout remains until ${s.blackoutUntilLagos} WAT.` : `${s.event} · ${s.timeLagos} WAT · ${s.minutes}-minute notice; avoid entries around the release.`;
        tag = s.eventId || s.id || 'red-folder-news'; url = '/';
      }
      else if (s && s.tp) { const basis = s.tpMode === 'gb' ? 'completed 5m close' : '5m candle high/low touch', feed = s.feed === 'oanda' ? 'OANDA' : s.feed === 'okx' ? 'OKX' : s.feed === 'deriv' ? 'Deriv' : s.feed === 'yahoo' ? 'Yahoo' : 'signal'; title = `🎯 ${s.sym} ${s.dir} · ${feed} TP${s.k} tracker update`; body = `TP${s.k} ${s.px} registered by ${basis} on the ${feed} feed. Signal levels may come from a different feed; this is not a broker fill.`; tag = 'tp-' + s.id; url = '/?sym=' + encodeURIComponent(s.sym); }
      else if (s && s.exit) { const feed = s.feed === 'oanda' ? 'OANDA' : s.feed === 'okx' ? 'OKX' : s.feed === 'deriv' ? 'Deriv' : s.feed === 'yahoo' ? 'Yahoo' : 'signal'; title = `${s.pts >= 0 ? '✅' : '⚠️'} ${s.sym} ${s.dir} · TRACKER ${s.status} · ${feed}`; body = `Signal tracker exit ${s.px} · ${s.pts > 0 ? '+' : ''}${s.pts} pts · ${s.why}. No broker order was placed or closed.`; tag = 'x-' + s.id; url = '/?sym=' + encodeURIComponent(s.sym); }
      else if (s && s.vane) { title = s.title || '\u{1F4E1} VANE SIGNAL'; body = s.body || ''; tag = s.id ? ('vane-' + s.id) : 'vane'; url = '/vane/'; }   /* v2.3.110 owner: spider alerts fell into generic sym branch -> 'SL undefined' garble; now readable + opens /vane/ */
      else if (s && s.sym) {
        const g = s.grade === 'A+' ? '🔒 A+' : s.grade === 'B+' ? '⭐ B+' : '👁 B';
        title = `${s.dir === 'BUY' ? '🟢' : '🔴'} ${s.dir} ${s.sym} · ⛔ SL ${s.sl} · ${s.fam ? 'PRIME ' + s.fam : s.route}${s.pq != null ? ' · Q' + s.pq : ''}`;
        body = `⛔ STOP LOSS ${s.sl}${s.slRisk ? ' (' + s.slRisk + ' risk)' : ''} · locked\nEntry ${s.entry} · TP1 ${s.tp1} (whole trade closes)`;
        tag = 'sig-' + s.id; url = '/?sym=' + encodeURIComponent(s.sym);
      }
      if (s && s.o98) url = '/?o98=' + encodeURIComponent(s.o98);   /* v2.0.43 🖤 signal card */
    } catch {}
    const callOpt = ring ? { vibrate: [900, 400, 900, 400, 900, 400, 900, 400, 900, 400, 900], actions: [{ action: 'join', title: /meet\.jit\.si/.test(ring) ? '🎥 Join' : '▶ Watch' }, { action: 'no', title: '✖ Decline' }], data: { url, room: ring } } : {};
    await self.registration.showNotification(title, { body, tag, data: { url }, icon: '/icon-192.png', badge: '/icon-192.png', vibrate: [200, 100, 200, 100, 400], requireInteraction: true, renotify: true, silent: false, timestamp: Date.now(), ...callOpt });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'no') return;   // v1.6.2: declined the live-room call
  const d = e.notification.data || {};
  if (e.action === 'join' && d.room && d.room.startsWith('/')) d.url = d.room;   // v1.6.3 Prime Live: open inside the app
  else if (e.action === 'join' && d.room) { e.waitUntil(clients.openWindow(/^https:\/\/meet\.jit\.si\//.test(d.room) ? d.room + '#config.startWithAudioMuted=true&config.startWithVideoMuted=true&config.prejoinConfig.enabled=true' : d.room)); return; }
  const url = d.url || '/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if ('focus' in w) { w.navigate(url).catch(() => {}); return w.focus(); } }
    return clients.openWindow(url);
  }));
});
// self-healing alerts: re-register after host restarts
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function resubscribe() {
  const { key } = await (await fetch('/api/push/key', { cache: 'no-store' })).json();
  let sub = await self.registration.pushManager.getSubscription();
  const cur = sub && sub.options && sub.options.applicationServerKey ? btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : null;
  if (sub && cur && cur !== key) { await sub.unsubscribe(); sub = null; }
  if (!sub) sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
  const post = async x => { try { return await (await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(x.toJSON()) })).json(); } catch { return null; } };
  const r = await post(sub);
  if (r && r.renew) { try { await sub.unsubscribe(); } catch {} sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) }); await post(sub); }   // v1.9.52c dead → new
}
self.addEventListener('periodicsync', e => { if (e.tag === 'resubscribe') e.waitUntil(resubscribe().catch(() => {})); });
self.addEventListener('pushsubscriptionchange', e => { e.waitUntil(resubscribe().catch(() => {})); });
