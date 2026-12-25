// Web Push (VAPID) with no external libraries: the server sends an empty "wake-up" push,
// and the app's service worker fetches /api/push/latest to show the signal.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const b64u = buf => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4), 'base64');

let keys = null, subs = [], latest = null, DATA = null;
// Fixed alert keys: Render's free disk is wiped on every restart/redeploy — fixed keys keep phones registered.
const FIXED = { pub: 'BKUzw2mVZ6AkOyIUb1ia0yyh32jxlZYyFtZRdYS-6zUiakEKGIWdpKS7O38OHfupW-S9hnm9SgfZ32f2ePNsDzo', priv: '1IUupGRGPNhKchVJVtoG5zQ12pSfezFUN_kzX8JNo2c' };
// Backup alert channel: the free ntfy app (Android + iPhone) — subscribe to this topic, no account needed.
const NTFY = process.env.NTFY_TOPIC || 'sentinel-fxprime-gbfx-30m-7v2k';
/* v2.1.38 JOHN — THE ALERT LOG NOW SURVIVES A RESTART.
   Owner: "why am I not getting forming alerts on my phone." The log below lived ONLY in memory. The server was
   being restarted ~90 times a day by the memory ceiling, and every restart wiped it — so when the phone asked
   "anything new since 13:09?" the answer was "nothing", even though the push had gone to 4/4 phones at 13:10.
   Two changes: (a) the last 80 alerts are written to disk and loaded on boot; (b) alerts sent while the app was
   down are replayed to the phones on the next boot instead of vanishing. */
let log = [];   // recent alert events, polled by the Android app (/api/alerts) — persisted below
let LOGF = null, MISSED = [];
function logLoad() {
  if (!LOGF) return;
  try { const j = JSON.parse(fs.readFileSync(LOGF, 'utf8')); log = Array.isArray(j) ? j.slice(-80) : []; } catch { log = []; }
}
function logSave() { if (!LOGF) return; try { fs.writeFileSync(LOGF, JSON.stringify(log.slice(-80))); } catch { } }
/* Anything the owner should have been told while the process was dead: called once on boot. */
function replayMissed(nowMs, maxAgeMs) {
  const cut = nowMs - (maxAgeMs || 6 * 3600e3);
  return (log || []).filter(e => e && e.at > cut && (e.fsig || e.forming || e.p98));
}
/* Re-show the newest missed alert on every phone that is still registered. Never re-sends a live signal twice:
   only Forming / 98 items, only the most recent one, and only if it is younger than `maxAgeMs`. */
async function sendMissedCatchUp(maxAgeMs) {
  const ms = replayMissed(Date.now(), maxAgeMs);
  if (!ms.length) return 0;
  const e = ms[ms.length - 1];
  const live = subs.filter(s => s.key === keys.pub);
  const info = { ...e, catchup: true, title: '📒 While the server restarted · ' + (e.title || ''), id: (e.id || 'x') + '-caught' };
  latest = info;
  const res = await Promise.allSettled(live.map(async s => {
    const aud = new URL(s.endpoint).origin;
    const h = { Authorization: `vapid t=${vapidJWT(aud)}, k=${keys.pub}`, TTL: '3600', Urgency: 'high' };
    let body = null;
    if (s.p256dh && s.auth) { try { body = encrypt(s, JSON.stringify(info)); h['Content-Encoding'] = 'aes128gcm'; h['Content-Type'] = 'application/octet-stream'; } catch { body = null; } }
    h['Content-Length'] = String(body ? body.length : 0);
    const r = await fetch(s.endpoint, { method: 'POST', headers: h, body });
    if (r.status === 404 || r.status === 410) gone(s.endpoint);
    if (!r.ok) throw new Error('push ' + r.status);
    return r.status;
  }));
  const ok = res.filter(r => r.status === 'fulfilled').length;
  console.log('[push] CATCH-UP ' + (e.title || e.sym || '') + ' → ' + ok + '/' + live.length + ' phones');
  return ok;
}

function init(dataDir) {
  DATA = dataDir;
  // 1) env vars (stable across restarts)  2) saved file  3) generate new
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) keys = { pub: process.env.VAPID_PUBLIC_KEY, priv: process.env.VAPID_PRIVATE_KEY };
  else {
    keys = FIXED;
    if (!keys || !keys.pub || !keys.priv) {
      const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
      const jp = publicKey.export({ format: 'jwk' }), js = privateKey.export({ format: 'jwk' });
      keys = { pub: b64u(Buffer.concat([Buffer.from([4]), unb64u(jp.x), unb64u(jp.y)])), priv: js.d };
      try { fs.writeFileSync(path.join(DATA, 'vapid.json'), JSON.stringify(keys)); } catch {}
    }
  }
  try { subs = JSON.parse(fs.readFileSync(path.join(DATA, 'push-subs.json'), 'utf8')); } catch { subs = []; }
  LOGF = path.join(DATA, 'alert-log.json'); logLoad();   /* v2.1.38: the phone's alert list survives a restart */
}

function privKeyObj() {
  const raw = unb64u(keys.pub);
  return crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: keys.priv, x: b64u(raw.subarray(1, 33)), y: b64u(raw.subarray(33, 65)) }, format: 'jwk' });
}

function vapidJWT(aud) {
  const head = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const body = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:alerts@super-six.app' }));
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: privKeyObj(), dsaEncoding: 'ieee-p1363' });
  return head + '.' + body + '.' + b64u(sig);
}

// RFC 8291 (aes128gcm) payload encryption: the alert text travels inside the push, so the phone can show it
// while asleep / offline without fetching anything.
function encrypt(sub, text) {
  const ua = unb64u(sub.p256dh), auth = unb64u(sub.auth), ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
  const as = ecdh.getPublicKey(), shared = ecdh.computeSecret(ua), salt = crypto.randomBytes(16);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', shared, auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua, as]), 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce), ct = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([as.length]), as, ct]);
}
function save() { try { fs.writeFileSync(path.join(DATA, 'push-subs.json'), JSON.stringify(subs)); } catch {} }

function subscribe(sub, chatOnly) {
  if (!sub || !sub.endpoint || !/^https:\/\//.test(sub.endpoint)) throw new Error('bad subscription');
  if (dead.has(sub.endpoint)) return -1;   // v1.9.52c: dead subscription — the phone must make a new one
  const prev = subs.find(s => s.endpoint === sub.endpoint && s.key === keys.pub);
  subs = subs.filter(s => s.endpoint !== sub.endpoint);
  subs.push({ endpoint: sub.endpoint, key: keys.pub, at: Date.now(), p256dh: sub.keys && sub.keys.p256dh, auth: sub.keys && sub.keys.auth, chat: chatOnly ? (prev ? !!prev.chat : true) : undefined });   // v1.6.0
  subs = subs.slice(-400);   // v1.5 members
  save();
  return subs.length;
}
function unsubscribe(endpoint) { subs = subs.filter(s => s.endpoint !== endpoint); save(); }
function gone(endpoint) { dead.add(endpoint); if (dead.size > 500) dead.delete(dead.values().next().value); unsubscribe(endpoint); }

/* v1.9.52c: ntfy retry — the host shares its IP, so ntfy.sh sometimes answers 429; try again (0s, 4s, 15s, 45s, 120s) */
const ntSt = { ok: 0, fail: 0, retried: 0, last: null, lastErr: null };
/* v2.1.41 (agent, 2026-12-08): ntfy is a FREE, rate-limited channel that the host shares with other
   alwaysdata users, so 429 is normal — not an error worth stalling on. The old ladder (0s, 4s, 15s, 45s,
   120s = three minutes) both froze the owner's Test button and made the block worse: every retry counts
   against the quota again. Now: try once, retry once after a short pause, then stop. The durable channel
   (Web Push with VAPID — see sendAll) already carries the same alert and is unaffected. */
async function ntPost(body) {
  const waits = [0, 3000];
  for (let k = 0; k < waits.length; k++) {
    if (waits[k]) { ntSt.retried++; await new Promise(r => setTimeout(r, waits[k])); }
    try { const r = await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
      if (r.ok) { ntSt.ok++; ntSt.last = Date.now(); return true; }
      ntSt.lastErr = 'HTTP ' + r.status + ' @' + new Date().toISOString().slice(11, 16);
      if (r.status === 429) { ntSt.throttled = (ntSt.throttled || 0) + 1; break; }
      if (r.status >= 400 && r.status < 500) break;
    } catch (e) { ntSt.lastErr = String(e.message || e).slice(0, 60) + ' @' + new Date().toISOString().slice(11, 16); }
  }
  ntSt.fail++; console.log('[ntfy] skipped: ' + ntSt.lastErr); return false;
}
/* v1.9.52c: endpoints the push service said are dead (404/410) — a phone that sends one again is told to renew */
const dead = new Set();
function ntfyText(i) {
  const n = v => v == null ? '—' : v;
  if (i.brief) return { t: i.title, b: i.body, tags: 'sunrise', p: 4 };
  if (i.plus) return { t: i.title, b: i.body, tags: 'gem', p: i.p || 4 };   // v1.9.8 Prime Plus
  if (i.gs) return { t: i.title, b: i.body, tags: 'dart', p: i.p || 4 };
  if ((i.ws || i.liq || i.nine || i.fvgx) && i.title) return { t: i.title, b: i.body || '', tags: i.fvgx ? 'magnet' : i.liq ? 'droplet' : i.ws ? 'bank' : 'shield', p: i.p || 4 };   // v1.9.76 desks had no ntfy text (showed 'undefined')
  if (i.fsig) return { t: i.title, b: i.body, tags: 'ledger', p: i.p || 4 };   // v1.9.34 forming signals   // v1.9.12 Gap Sniper
  if (i.edge) return { t: i.title, b: i.body, tags: 'gem', p: i.p || 4 };
  if (i.wyw) return { t: i.title, b: i.body, tags: 'magnet', p: i.p || 3 };   // v1.9.53b Wyckoff early warning
  if (i.ka) return { t: i.title, b: i.body, tags: 'robot', p: i.p || 4 };   // v1.9.29 Key Level Agents
  if (i.nimp) return { t: i.title, b: i.body, tags: 'newspaper', p: i.p || 4 };   // v1.9.27 high-impact news   // v1.9.22 PRIME X
  if (i.forming) return { t: `🧩 FORMING · ${i.dir} ${i.sym} · Quality ${i.pq}/100 · NOT A SIGNAL`, b: `Price now ${n(i.now)}${i.pend ? ` · ${i.dir} only if price comes back ${i.pend.toUpperCase()} to ${n(i.entry)}` : ' · at the entry'}\nProvisional plan (${i.fam}) · Entry ${n(i.entry)} · ⛔ SL ${n(i.sl)} · TP1 ${n(i.tp1)} · progress ${i.pct}%${i.rel ? '\n🕒 Released ' + new Date(i.rel).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) + ' WAT' : ''}\nWait for the real signal — do not enter yet.`, tags: 'jigsaw', p: 4 };
  if (i.test) return { t: 'Sentinel FX Prime · test alert', b: 'Alerts are working. You will be notified when the agents publish a signal.', tags: 'bell', p: 5 };
  if (i.newsAlert) return i.phase === 'start'
    ? { t: `🔴 RED-FOLDER · NOW LIVE · ${i.country}`, b: `${i.event} · ${i.timeLagos} WAT · Existing blackout remains until ${i.blackoutUntilLagos} WAT.`, tags: 'rotating_light', p: 5 }
    : { t: `🔴 RED-FOLDER · ${i.country} in ${i.minutes} min`, b: `${i.event} · ${i.timeLagos} WAT · ${i.minutes}-minute notice; avoid entries around the release.`, tags: 'rotating_light', p: 5 };
  if (i.tp) { const basis = i.tpMode === 'gb' ? 'completed 5m close' : '5m candle high/low touch', feed = i.feed === 'oanda' ? 'OANDA' : i.feed === 'okx' ? 'OKX' : i.feed === 'deriv' ? 'Deriv' : i.feed === 'yahoo' ? 'Yahoo' : 'signal'; return { t: `🎯 ${i.sym} ${i.dir} · ${feed} TP${i.k} tracker update`, b: `TP${i.k} ${n(i.px)} registered by ${basis} on the ${feed} feed. Signal levels may come from a different feed. This is not a broker fill; no broker order is placed or modified.`, tags: 'dart', p: 4 }; }
  if (i.exit) { const feed = i.feed === 'oanda' ? 'OANDA' : i.feed === 'okx' ? 'OKX' : i.feed === 'deriv' ? 'Deriv' : i.feed === 'yahoo' ? 'Yahoo' : 'signal'; return { t: `${i.pts >= 0 ? '✅' : '⚠️'} ${i.sym} ${i.dir} · TRACKER ${i.status} · ${feed}`, b: `Signal tracker exit ${n(i.px)} · ${i.pts > 0 ? '+' : ''}${i.pts} pts · ${i.why || ''}. No broker order was placed or closed.`, tags: i.pts >= 0 ? 'white_check_mark' : 'warning', p: 4 }; }
  return { t: `${i.dir === 'BUY' ? '🟢' : '🔴'} ${i.dir} ${i.sym} · ⛔ SL ${n(i.sl)} · ${i.fam ? 'PRIME ' + i.fam : i.route}${i.pq != null ? ' · Q' + i.pq : ''}`, b: `⛔ STOP LOSS ${n(i.sl)}${i.slRisk ? ' (' + i.slRisk + ' risk)' : ''} · locked\nEntry ${n(i.entry)} · TP1 ${n(i.tp1)} (whole trade closes)`, tags: i.dir === 'BUY' ? 'chart_with_upwards_trend' : 'chart_with_downwards_trend', p: 5 };
}
async function ntfy(info, origin) {
  try {
    const x = ntfyText(info), body = { topic: NTFY, title: x.t, message: x.b, priority: x.p, tags: [x.tags] };
    if (origin) body.click = origin + (info.o98 ? '/?o98=' + encodeURIComponent(info.o98) : info.gs ? '/?tab=gs' : info.ka ? '/?tab=agents' : info.edge ? '/?tab=edge' : info.sym ? '/?sym=' + encodeURIComponent(info.sym) : '/');
    return await ntPost(body);
  } catch { return false; }
}
async function ntfyTo(topic, info, origin) {
  try {
    const x = ntfyText(info), body = { topic, title: x.t, message: x.b, priority: x.p, tags: [x.tags] };
    if (origin) body.click = origin + (info.o98 ? '/?o98=' + encodeURIComponent(info.o98) : info.gs ? '/?tab=gs' : info.ka ? '/?tab=agents' : info.edge ? '/?tab=edge' : info.sym ? '/?sym=' + encodeURIComponent(info.sym) : '/');
    return await ntPost(body);
  } catch { return false; }
}
let ORIGIN = (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || '').replace(/\/+$/, '');
function setOrigin(o) { if (o && !ORIGIN) ORIGIN = o; }
function record(info) {
  latest = { ...info, at: Date.now() };
  log.push(latest); if (log.length > 80) log.shift();
  logSave();   /* v2.1.38: written to disk on every alert so a crash can never erase it */
  return latest;
}
// App lock: while the owner has the app locked, alerts go ONLY to the owner's phones + private topic (never the public topic).
let gate = null; function setGate(fn) { gate = fn; }
async function sendAll(info) {
  const g = gate ? gate() : null;
  const nt = g ? (g.topic ? ntfyTo(g.topic, info, ORIGIN) : Promise.resolve(false)) : ntfy(info, ORIGIN);
  if (!info.test || info.bg) record(info); else latest = { ...info, at: Date.now() };
  const live = subs.filter(s => s.key === keys.pub && (g ? (g.endpoints || []).includes(s.endpoint) : !s.chat));   // v1.6.0: chat-only phones never get signals
  const res = await Promise.allSettled(live.map(async s => {
    const aud = new URL(s.endpoint).origin;
    const h = { Authorization: `vapid t=${vapidJWT(aud)}, k=${keys.pub}`, TTL: '3600', Urgency: 'high' };
    let body = null;
    if (s.p256dh && s.auth) { try { body = encrypt(s, JSON.stringify(latest)); h['Content-Encoding'] = 'aes128gcm'; h['Content-Type'] = 'application/octet-stream'; } catch { body = null; } }
    h['Content-Length'] = String(body ? body.length : 0);
    const r = await fetch(s.endpoint, { method: 'POST', headers: h, body });
    if (r.status === 404 || r.status === 410) gone(s.endpoint);
    if (!r.ok) throw new Error('push ' + r.status);
    return r.status;
  }));
  const ok = res.filter(r => r.status === 'fulfilled').length;
  console.log(`[push] ${info.fsig ? 'FORMING SIGNAL ' + info.dir + ' ' + info.sym : info.brief ? 'DAILY BRIEFING' : info.test ? 'test' : info.newsAlert ? 'RED-FOLDER ' + info.country : info.dir + ' ' + info.sym} → ${ok}/${live.length} phones`);
  const nOk = await nt;
  return { sent: ok, total: live.length, ntfy: nOk };
}

// TARGETED alerts (v1.5.2 forming alerts): only the given phones + the given ntfy topic. Not logged, never in /api/alerts.
async function sendTo(info, endpoints, topic) {
  const msg = { id: 'x-' + Date.now(), at: Date.now(), ...info };
  const nt = topic ? ntfyTo(topic, msg, ORIGIN) : Promise.resolve(false);
  const mine = subs.filter(s => s.key === keys.pub && endpoints.includes(s.endpoint));
  const res = await Promise.allSettled(mine.map(async s => {
    const aud = new URL(s.endpoint).origin, h = { Authorization: `vapid t=${vapidJWT(aud)}, k=${keys.pub}`, TTL: '3600', Urgency: 'high' };
    let body = null; if (s.p256dh && s.auth) { try { body = encrypt(s, JSON.stringify(msg)); h['Content-Encoding'] = 'aes128gcm'; h['Content-Type'] = 'application/octet-stream'; } catch { body = null; } }
    h['Content-Length'] = String(body ? body.length : 0);
    const r = await fetch(s.endpoint, { method: 'POST', headers: h, body }); if (r.status === 404 || r.status === 410) gone(s.endpoint); if (!r.ok) throw new Error('push ' + r.status); return 1;
  }));
  const ok = res.filter(r => r.status === 'fulfilled').length; console.log(`[push] ${info.ka ? 'AGENTS ' + info.title : info.gs || info.edge ? (info.edge ? 'PRIME X ' : 'GAP SNIPER ') + info.title : info.chat ? 'CHAT ' + (info.tag || '') : `FORMING ${info.dir || info.side || ''} ${info.sym} Q${info.pq != null ? info.pq : '—'}`} → ${ok}/${mine.length} phones`);
  return { sent: ok, total: mine.length, ntfy: await nt };
}
// v1.9.8 Prime Plus alerts for everyone (owner switch): same phones as signals, not logged in /api/alerts.
async function sendPlus(info) {
  const g = gate ? gate() : null, msg = { id: 'plus-' + Date.now(), at: Date.now(), ...info };
  const nt = g ? (g.topic ? ntfyTo(g.topic, msg, ORIGIN) : Promise.resolve(false)) : ntfy(msg, ORIGIN);
  const live = subs.filter(s => s.key === keys.pub && (g ? (g.endpoints || []).includes(s.endpoint) : !s.chat));
  const res = await Promise.allSettled(live.map(async s => {
    const aud = new URL(s.endpoint).origin, h = { Authorization: `vapid t=${vapidJWT(aud)}, k=${keys.pub}`, TTL: '3600', Urgency: 'high' };
    let body = null; if (s.p256dh && s.auth) { try { body = encrypt(s, JSON.stringify(msg)); h['Content-Encoding'] = 'aes128gcm'; h['Content-Type'] = 'application/octet-stream'; } catch { body = null; } }
    h['Content-Length'] = String(body ? body.length : 0);
    const r = await fetch(s.endpoint, { method: 'POST', headers: h, body }); if (r.status === 404 || r.status === 410) gone(s.endpoint); if (!r.ok) throw new Error('push ' + r.status); return 1;
  }));
  const ok = res.filter(r => r.status === 'fulfilled').length; console.log(`[push] PLUS ${info.title} → ${ok}/${live.length} phones`);
  return { sent: ok, total: live.length, ntfy: await nt };
}
// OWNER alerts: go ONLY to the owner's own phones (web push) + the owner's private ntfy topic. Never logged, never sent to users.
/* v2.0.68 👁 Owner Viewers get the owner's trading alerts too — never the private ones (new devices, sign-ups, codes used) */
let vEps = () => [];
function setViewers(f) { if (typeof f === 'function') vEps = f; }
const ownPriv = e => !!e && (e.tag === 'crown' || /^(👑|🔔 A device|👤 New sign-up|🎟)/u.test(String(e.title || '')));   /* v2.3.50 John: "they see what I see" — his Anubis alerts reach viewers too (a viewer's own stays only theirs via forV) */
const _idSeen = new Map();   /* v2.2.17 id dedupe — the alert log carried watch-P:… ×4 and news-pre-… ×2 */
async function sendOwner(info, endpoints, topic) {
  try { if (info && info.id) { const _now = Date.now(); for (const [_k, _t] of _idSeen) if (_now - _t > 6e5) _idSeen.delete(_k); if (_idSeen.has(info.id)) return { push: 0, phones: 0, nt: false, dup: true }; _idSeen.set(info.id, _now); } } catch (e) { }
  try { if (!ownPriv(info)) endpoints = [...new Set([...(endpoints || []), ...(vEps() || [])])]; } catch { }
  const msg = { owner: true, id: 'own-' + Date.now(), at: Date.now(), ...info };
  try { log.push({ ...msg, ownOnly: true }); if (log.length > 80) log.shift(); } catch { }   /* v2.0.37 owner alerts also reach the owner's Android app checker + bell (never shown to members) */
  const mine = subs.filter(s => s.key === keys.pub && endpoints.includes(s.endpoint));
  const res = await Promise.allSettled(mine.map(async s => {
    const aud = new URL(s.endpoint).origin, h = { Authorization: `vapid t=${vapidJWT(aud)}, k=${keys.pub}`, TTL: '3600', Urgency: 'high' };
    let body = null; if (s.p256dh && s.auth) { try { body = encrypt(s, JSON.stringify(msg)); h['Content-Encoding'] = 'aes128gcm'; h['Content-Type'] = 'application/octet-stream'; } catch { body = null; } }
    h['Content-Length'] = String(body ? body.length : 0);
    const r = await fetch(s.endpoint, { method: 'POST', headers: h, body }); if (r.status === 404 || r.status === 410) gone(s.endpoint); if (!r.ok) throw new Error('push ' + r.status); return 1;
  }));
  let nt = false;
  if (topic) nt = await ntPost({ topic, title: info.title, message: info.body, priority: info.p || 4, tags: [info.tag || 'crown'], click: ORIGIN ? ORIGIN + '/?tab=owner' : undefined });
  return { push: res.filter(r => r.status === 'fulfilled').length, phones: mine.length, ntfy: nt };
}

/* v2.0.66 owner-only copy in the alert log → reaches the owner's Android app (middle-screen card) for alerts sent with sendTo (e.g. 🎯 Sniper X 90) */
function logOwn(info) { try { const msg = { owner: true, id: 'own-' + Date.now(), at: Date.now(), ...info, ownOnly: true }; log.push(msg); if (log.length > 80) log.shift(); return msg; } catch { return null; } }
function ownerPhone(ep) { const s = subs.find(x => x.endpoint === ep); if (s && s.chat) { s.chat = undefined; save(); } }   /* v1.9.52v: an owner phone is never chat-only */
module.exports = { replayMissed, sendMissedCatchUp, logSave, setViewers, ownPriv, logOwn, ownerPhone, ntStat: () => ({ ...ntSt }), has: ep => subs.some(s => s.endpoint === ep && s.key === keys.pub), setGate, sendPlus, sendOwner, sendTo, _encrypt: encrypt, ntfyTopic: () => NTFY, setOrigin, init, subscribe, unsubscribe, sendAll, record, publicKey: () => keys.pub, getLatest: () => latest, since: t => log.filter(e => e.at > t), count: () => subs.filter(s => s.key === keys.pub).length, _vapidJWT: vapidJWT };
