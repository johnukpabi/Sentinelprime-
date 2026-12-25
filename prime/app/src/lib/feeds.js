// Data feeds: OKX (REST), Yahoo Finance (REST), Deriv (public WebSocket). No API keys.
const { MARKETS } = require('./markets');
const WS = require('./ws'), { pack: PK } = require('./pbar');   // v1.9.25 memory

const TF = { m5: 300e3, m15: 900e3, h1: 3600e3, h4: 14400e3 };

function withTimeout(p, ms, what) {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout: ' + what)), ms); })]).finally(() => clearTimeout(t));
}
async function fetchText(url, ms = 15000, extraHeaders = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await withTimeout((async () => {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) SentinelFX', ...extraHeaders   /* v1.9.53b keep-alive (was Connection: close = a new TLS handshake every request) */ }, signal: ctrl.signal });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${url.split('?')[0].slice(0, 60)}`);
      return r.text();
    })(), ms + 1000, url.split('?')[0]);
  } finally { clearTimeout(timer); ctrl.abort(); }
}
const getJSON = async (url, ms) => JSON.parse(await fetchText(url, ms));
const cache = new Map();
async function cached(key, ttl, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.val;
  try { const val = await fn(); cache.set(key, { at: Date.now(), val }); return val; }
  catch (e) { if (hit) return hit.val; throw e; }
}

function aggregate(cs, ms) {
  const out = []; let cur = null;
  for (const c of cs) {
    const b = Math.floor(c.t / ms) * ms;
    if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c, v: c.v || 0 }; out.push(cur); }
    else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; cur.v += c.v || 0; }
  }
  return out;
}

// ── OKX
async function okx(inst, bar, limit = 300) {
  const j = await getJSON(`https://www.okx.com/api/v5/market/candles?instId=${inst}&bar=${bar}&limit=${limit}`);
  if (j.code !== '0') throw new Error('OKX ' + j.msg);
  return j.data.map(d => ({ t: +d[0], o: +d[1], h: +d[2], l: +d[3], c: +d[4], v: +d[7] || +d[5] || 0 })).reverse();
}
async function okxHistory(inst, bar, pages = 2) {    // up to 600 bars
  let out = await okx(inst, bar, 300);
  for (let p = 1; p < pages && out.length; p++) {
    const j = await getJSON(`https://www.okx.com/api/v5/market/history-candles?instId=${inst}&bar=${bar}&limit=100&after=${out[0].t}`).catch(() => null);
    if (!j || j.code !== '0' || !j.data.length) break;
    const more = j.data.map(d => ({ t: +d[0], o: +d[1], h: +d[2], l: +d[3], c: +d[4], v: +d[7] || +d[5] || 0 })).reverse();
    out = more.concat(out);
  }
  return out;
}
// ── Yahoo
function parseYahoo(j) {
  const r = j.chart && j.chart.result && j.chart.result[0];
  if (!r || !r.timestamp) throw new Error('Yahoo empty');
  const q = r.indicators.quote[0], out = [];
  r.timestamp.forEach((ts, i) => {
    const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
    if (o == null || h == null || l == null || c == null) return;
    out.push({ t: ts * 1000, o, h, l, c, v: (q.volume && q.volume[i]) || 0 });
  });
  return out;
}
// Yahoo sometimes serves a stale cached series to one edge; bust the cache and fall over to the second host when the newest bar is old.
let yHost = 0; const Y_HOSTS = ['query1', 'query2'];
const yUrl = (path, host = Y_HOSTS[yHost]) => `https://${host}.finance.yahoo.com${path}${path.includes('?') ? '&' : '?'}_=${Date.now()}`;
const yahoo = async (id, interval, range) => {
  const path = `/v8/finance/chart/${encodeURIComponent(id)}?interval=${interval}&range=${range}`;
  let bars = parseYahoo(await getJSON(yUrl(path)).catch(async e => { const r = await getJSON(yUrl(path, Y_HOSTS[1 - yHost])); yHost = 1 - yHost; liveStatus.yahoo.host = Y_HOSTS[yHost]; return r; }));
  const last = bars.length ? bars[bars.length - 1].t : 0, step = interval === '5m' ? 5 * 60e3 : 60 * 60e3;
  if (Date.now() - last > step + 20 * 60e3 && !weekendFx()) {   // stale: try the other Yahoo host once
    try { const alt = parseYahoo(await getJSON(yUrl(path, Y_HOSTS[1 - yHost]))); if (alt.length && alt[alt.length - 1].t > last) { bars = alt; yHost = 1 - yHost; liveStatus.yahoo.host = Y_HOSTS[yHost]; } } catch {}
  }
  return bars;
};
function weekendFx(t = Date.now()) { const d = new Date(t), w = d.getUTCDay(), h = d.getUTCHours(); return w === 6 || (w === 5 && h >= 21) || (w === 0 && h < 21); }

// Free, read-only continuity feed for spot FX only. It is used only while the
// host has no OANDA token; metals and energy remain OANDA-only so we never
// present a futures contract as the broker CFD price.
const hasOandaToken = () => !!String(process.env.OANDA_API_TOKEN || '').trim();
const canUseYahooFxFallback = a => !!(a && a.src === 'oanda' && a.cls === 'forex');
const yahooFxId = a => `${a.sym}=X`;

// ── OANDA candles for gold/silver price, signals, and tracking. Keep the token server-side in OANDA_API_TOKEN; never expose it to clients/logs.
const oandaBase = () => process.env.OANDA_ENV === 'practice' ? 'https://api-fxpractice.oanda.com' : 'https://api-fxtrade.oanda.com';
function parseOandaCandles(j) {
  if (!j || !Array.isArray(j.candles)) throw new Error('OANDA returned no candles');
  return j.candles.filter(x => x && x.mid && Number.isFinite(Date.parse(x.time))).map(x => ({
    t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: +x.volume || 0,
  })).filter(x => [x.o, x.h, x.l, x.c].every(Number.isFinite)).sort((a, b) => a.t - b.t);
}
async function oandaCandles(instrument, granularity, count = 500, price = 'M') {
  const token = String(process.env.OANDA_API_TOKEN || '').trim();
  if (!token) throw new Error('OANDA price feed requires server-side OANDA_API_TOKEN');
  const url = `${oandaBase()}/v3/instruments/${encodeURIComponent(instrument)}/candles?granularity=${encodeURIComponent(granularity)}&count=${Math.min(5000, Math.max(1, count))}&price=${price}`;
  const j = JSON.parse(await fetchText(url, 15000, { Authorization: `Bearer ${token}`, Accept: 'application/json' }));
  if (j.errorMessage) throw new Error('OANDA API: ' + String(j.errorMessage).slice(0, 120));
  const bars = parseOandaCandles(j);
  if (price.includes('B') && price.includes('A')) {   // v1.2 accurate tracker: real BID / ASK bars, completed only
    const side = k => j.candles.filter(x => x && x.complete && x[k] && Number.isFinite(Date.parse(x.time))).map(x => ({ t: Date.parse(x.time), o: +x[k].o, h: +x[k].h, l: +x[k].l, c: +x[k].c }))
      .filter(x => [x.o, x.h, x.l, x.c].every(Number.isFinite)).sort((a, b) => a.t - b.t);
    bars.ba = { bid: PK(side('bid')), ask: PK(side('ask')), at: Date.now() };
  }
  return bars;
}
async function fetchOandaTracker(a, { m5 = true, htf = true } = {}) {
  if (a.tpSrc !== 'oanda' || !hasOandaToken()) return null;
  const [m5bars, h1, h4] = await Promise.all([
    m5 ? oandaCandles(a.tpId, 'M5', 2000) : Promise.resolve(null),
    htf ? oandaCandles(a.tpId, 'H1', 500) : Promise.resolve(null),
    htf ? oandaCandles(a.tpId, 'H4', 250) : Promise.resolve(null),
  ]);
  return { m5: m5bars, h1, h4 };
}

// ── Deriv public WebSocket (synthetic indices)
const off = new Set();      // market classes switched off in the Markets dashboard (no polling, no sockets)
const on = a => !off.has(a.cls);
const deriv = {
  url: 'wss://api.derivws.com/trading/v1/options/ws/public', ws: null, open: false, reqId: 1, pending: new Map(),
  ticks: {}, status: { connected: false, at: 0, err: null, subs: 0, connecting: 0 }, backoff: 2000, onTick: null,
  enabled() { return MARKETS.some(a => a.src === 'deriv' && on(a)); },
  disconnect() { const ws = this.ws; this.ws = null; this.open = false; this.status.connected = false; this.status.connecting = 0; clearInterval(this._ping); clearTimeout(this._re); if (ws) { ws.onclose = ws.onerror = null; try { ws.close(); } catch {} } },
  connect() {
    if (!this.enabled()) return;
    if (this.ws && this.ws.readyState <= 1) return;
    this.status.connecting = MARKETS.filter(a => a.src === 'deriv').length;
    let ws;
    try { ws = WS.connect(this.url); } catch (e) { this.status.err = e.message; this._re = setTimeout(() => this.connect(), this.backoff); return; }
    this.ws = ws;
    ws.onopen = () => {
      this.open = true; this.status.connected = true; this.status.err = null; this.backoff = 2000;
      for (const a of MARKETS.filter(m => m.src === 'deriv' && on(m))) this.send({ ticks: a.id, subscribe: 1 }).catch(() => {});
      clearInterval(this._ping); this._ping = setInterval(() => this.send({ ping: 1 }).catch(() => {}), 25e3);
    };
    ws.onmessage = m => {
      let j; try { j = JSON.parse(m.data); } catch { return; }
      if (j.msg_type === 'tick' && j.tick) {
        const t = j.tick; this.ticks[t.symbol] = { price: +t.quote, t: t.epoch * 1000, at: Date.now() };
        this.status.at = Date.now(); this.status.connecting = 0;
        this.onTick && this.onTick(t.symbol, +t.quote, t.epoch * 1000);
      }
      const p = j.req_id && this.pending.get(j.req_id);
      if (p && !(j.msg_type === 'tick' && j.subscription && p.done)) {
        if (j.msg_type === 'tick') { p.done = true; }
        this.pending.delete(j.req_id); clearTimeout(p.timer);
        j.error ? p.rej(new Error('Deriv ' + j.error.message)) : p.res(j);
      }
    };
    const down = (e) => {
      if (!this.open && !this.ws) return;
      this.open = false; this.status.connected = false; if (e && e.message) this.status.err = e.message;
      clearInterval(this._ping); this.ws = null;
      for (const p of this.pending.values()) { clearTimeout(p.timer); p.rej(new Error('Deriv disconnected')); }
      this.pending.clear();
      if (this.enabled()) { clearTimeout(this._re); this._re = setTimeout(() => this.connect(), this.backoff); this.backoff = Math.min(60e3, this.backoff * 2); }
    };
    ws.onclose = () => down();
    ws.onerror = e => { this.status.err = (e && e.message) || 'connection error'; try { ws.close(); } catch {} down(e); };
  },
  send(msg) {
    return new Promise((res, rej) => {
      if (!this.ws || !this.open) return rej(new Error('Deriv not connected'));
      const id = this.reqId++;
      const timer = setTimeout(() => { this.pending.delete(id); rej(new Error('Deriv timeout')); }, 20e3);
      this.pending.set(id, { res, rej, timer });
      try { this.ws.send(JSON.stringify({ ...msg, req_id: id })); } catch (e) { clearTimeout(timer); this.pending.delete(id); rej(e); }
    });
  },
  async candles(id, gran, count) {
    const j = await this.send({ ticks_history: id, style: 'candles', granularity: gran, count, end: 'latest' });
    return (j.candles || []).map(c => ({ t: c.epoch * 1000, o: +c.open, h: +c.high, l: +c.low, c: +c.close, v: 0 }));
  },
};

// ── per-market series fetchers
async function fetchM5(a) {
  if (a.src === 'oanda') {
    if (!hasOandaToken() && canUseYahooFxFallback(a)) return (await yahoo(yahooFxId(a), '5m', '5d')).slice(-900);
    return oandaCandles(a.id, 'M5', 2000, 'MBA');
  }
  if (a.src === 'okx') return okxHistory(a.id, '5m', 2);
  if (a.src === 'yahoo') return (await yahoo(a.id, '5m', '5d')).slice(-900);
  if (a.src === 'disabled') throw new Error('price feed disabled');
  return deriv.candles(a.id, 300, 600);
}
async function fetchDaily(a) {               // Daily candles for the Alchemist storyline (Weekly is built from these)
  if (a.src === 'oanda') {
    if (!hasOandaToken() && canUseYahooFxFallback(a)) return (await yahoo(yahooFxId(a), '1d', '2y')).slice(-500);
    return oandaCandles(a.id, 'D', 400);
  }
  if (a.src === 'okx') return okx(a.id, '1Dutc', 300);
  if (a.src === 'yahoo') return (await yahoo(a.id, '1d', '2y')).slice(-500);
  return [];
}
async function fetchHTF(a) {                 // returns { h1, h4 }
  if (a.src === 'oanda') {
    if (!hasOandaToken() && canUseYahooFxFallback(a)) { const h1 = await yahoo(yahooFxId(a), '60m', '1mo'); return { h1: h1.slice(-400), h4: aggregate(h1, TF.h4).slice(-150) }; }
    const [h1, h4] = await Promise.all([oandaCandles(a.id, 'H1', 500), oandaCandles(a.id, 'H4', 250)]); return { h1, h4 };
  }
  if (a.src === 'okx') { const [h1, h4] = await Promise.all([okx(a.id, '1H', 300), okx(a.id, '4H', 200)]); return { h1, h4 }; }
  if (a.src === 'yahoo') { const h1 = await yahoo(a.id, '60m', '1mo'); return { h1: h1.slice(-400), h4: aggregate(h1, TF.h4).slice(-150) }; }
  if (a.src === 'disabled') throw new Error('price feed disabled');
  const [h1, h4] = [await deriv.candles(a.id, 3600, 300), await deriv.candles(a.id, 14400, 150)];
  return { h1, h4 };
}

// ── live prices
const live = {};    // sym -> { price, t, at, src, ref }
const liveStatus = { okx: { at: 0, err: null }, yahoo: { at: 0, err: null }, oanda: { at: 0, err: null, configured: !!String(process.env.OANDA_API_TOKEN || '').trim() }, deriv: deriv.status };
let oaAcct = null;
async function pollOanda() {
  const list = MARKETS.filter(a => a.src === 'oanda' && on(a));
  if (!hasOandaToken()) {
    liveStatus.oanda = { at: Date.now(), err: 'OANDA_API_TOKEN is not configured; forex uses delayed Yahoo fallback, metals and energy stay paused', configured: false, fallback: 'yahoo-fx' };
    return;
  }
  try {   /* v1.9.53b light mode: one /pricing call for every OANDA market */
    const token = String(process.env.OANDA_API_TOKEN || '').trim(), H = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
    if (!oaAcct) { const j = JSON.parse(await fetchText(`${oandaBase()}/v3/accounts`, 15000, H)); oaAcct = j.accounts && j.accounts[0] && j.accounts[0].id; }
    if (oaAcct && list.length) {
      const j = JSON.parse(await fetchText(`${oandaBase()}/v3/accounts/${oaAcct}/pricing?instruments=${list.map(a => encodeURIComponent(a.id)).join(',')}`, 15000, H)), by = {};
      for (const p of j.prices || []) { const b = +(p.bids && p.bids[0] && p.bids[0].price), k = +(p.asks && p.asks[0] && p.asks[0].price); if (b > 0 && k > 0) by[p.instrument] = { px: (b + k) / 2, t: Date.parse(p.time) || Date.now(), bid: b, ask: k }; }
      /* v2.1.81b exchange overrides — the contract the broker actually quotes */
      try { const YS = require('./yahoo-src'); for (const a of list) { if (!YS.YMAP[a.sym]) continue; const q = await YS.liveQuote(a); if (q && q.px) by[a.id] = { px: q.px, t: q.t, src: q.src }; } } catch (e) {}
      /* v2.1.81b exchange overrides — the contract the broker actually quotes */
      try { const YS = require('./yahoo-src'); for (const a of list) { if (!YS.YMAP[a.sym]) continue; const q = await YS.liveQuote(a); if (q && q.px) by[a.id] = { px: q.px, t: q.t, src: q.src }; } } catch (e) {}
      /* v2.1.81b exchange overrides — the contract the broker actually quotes */
      try { const YS = require('./yahoo-src'); for (const a of list) { if (!YS.YMAP[a.sym]) continue; const q = await YS.liveQuote(a); if (q && q.px) by[a.id] = { px: q.px, t: q.t, src: q.src }; } } catch (e) {}
      /* v2.1.81b exchange overrides — the contract the broker actually quotes */
      try { const YS = require('./yahoo-src'); for (const a of list) { if (!YS.YMAP[a.sym]) continue; const q = await YS.liveQuote(a); if (q && q.px) by[a.id] = { px: q.px, t: q.t, src: q.src }; } } catch (e) {}
      let n = 0; for (const a of list) { const q = by[a.id]; if (!q) continue; live[a.sym] = { price: q.px, t: q.t, at: Date.now(), src: q.src || 'OANDA', ref: null, bid: q.bid || null, ask: q.ask || null }; n++; }
      if (n >= Math.max(1, list.length * 0.8)) { liveStatus.oanda = { at: Date.now(), err: null, configured: true }; return; }
    }
  } catch (e) { if (/40[13]/.test(String(e.message))) oaAcct = null; }
  await Promise.all(list.map(async a => {
    try {
      const bars = await oandaCandles(a.id, 'M1', 2), b = bars[bars.length - 1]; if (!b) throw new Error('OANDA returned no live candle');
      live[a.sym] = { price: b.c, t: b.t, at: Date.now(), src: 'OANDA', ref: null };
      liveStatus.oanda = { at: Date.now(), err: null, configured: true };
    } catch (e) { liveStatus.oanda = { at: Date.now(), err: String(e.message).slice(0, 120), configured: !!String(process.env.OANDA_API_TOKEN || '').trim() }; }
  }));
}
async function pollOKX() {
  await Promise.all(MARKETS.filter(a => a.src === 'okx' && on(a)).map(async a => {
    try {
      const j = await getJSON(`https://www.okx.com/api/v5/market/ticker?instId=${a.id}`, 8000);
      const d = j.data && j.data[0]; if (!d) throw new Error(j.msg || 'no data');
      live[a.sym] = { price: +d.last, t: +d.ts, at: Date.now(), src: 'OKX', ref: +d.sodUtc0 || +d.open24h };
      liveStatus.okx = { at: Date.now(), err: null };
    } catch (e) { liveStatus.okx.err = e.message; }
  }));
}
async function pollYahoo() {
  // When OANDA is configured it remains the sole FX source. Without that
  // runtime credential, this public read-only batch keeps the FX watch/chart
  // alive from Yahoo while clearly retaining the OANDA status as unconfigured.
  const list = MARKETS.filter(a => on(a) && (a.src === 'yahoo' || (!hasOandaToken() && canUseYahooFxFallback(a))))
    .map(a => ({ a, id: canUseYahooFxFallback(a) ? yahooFxId(a) : a.id, fallback: canUseYahooFxFallback(a) }));
  const chunks = []; for (let i = 0; i < list.length; i += 10) chunks.push(list.slice(i, i + 10));
  try {
    const sparkPath = c => `/v8/finance/spark?symbols=${c.map(x => encodeURIComponent(x.id)).join(',')}&range=1d&interval=5m`;
    const newest = o => Math.max(0, ...Object.values(o).map(v => v && v.timestamp && v.timestamp.length ? v.timestamp[v.timestamp.length - 1] * 1000 : 0));
    let parts = await Promise.all(chunks.map(c => getJSON(yUrl(sparkPath(c)), 10000).catch(() => getJSON(yUrl(sparkPath(c), Y_HOSTS[1 - yHost]), 10000)).catch(() => ({}))));
    let j = Object.assign({}, ...parts);
    if (Date.now() - newest(j) > 20 * 60e3 && !weekendFx()) {   // whole batch stale: try the other Yahoo host
      const alt = Object.assign({}, ...(await Promise.all(chunks.map(c => getJSON(yUrl(sparkPath(c), Y_HOSTS[1 - yHost]), 10000).catch(() => ({}))))));
      if (newest(alt) > newest(j)) { j = alt; yHost = 1 - yHost; liveStatus.yahoo.host = Y_HOSTS[yHost]; }
    }
    for (const x of list) {
      const v = j[x.id]; if (!v || !v.close) continue;
      let k = v.close.length - 1; while (k >= 0 && v.close[k] == null) k--;
      if (k < 0) continue;
      const t = v.timestamp[k] * 1000, prev = live[x.a.sym];
      // Price movement marks a live quote; the FX fallback is intentionally labelled.
      live[x.a.sym] = { price: v.close[k], t, at: Date.now(), src: x.fallback ? 'Yahoo FX fallback' : 'Yahoo', ref: v.chartPreviousClose, moved: prev ? (prev.price !== v.close[k] ? Date.now() : prev.moved) : 0 };
    }
    liveStatus.yahoo = { at: Date.now(), err: null, fxFallback: !hasOandaToken() };
  } catch (e) { liveStatus.yahoo.err = e.message; }
}
deriv.onTick = (id, price, t) => {
  const a = MARKETS.find(m => m.src === 'deriv' && m.id === id); if (!a) return;
  const prev = live[a.sym];
  live[a.sym] = { price, t, at: Date.now(), src: 'Deriv', ref: prev && prev.ref };
};

let started = false;
function startLive() {
  if (started) return; started = true;
  const loop = (fn, ms) => { const go = async () => { try { await fn(); } catch {} setTimeout(go, ms); }; go(); };
  const LT = process.env.PRIME_LITE === '1';   /* v1.9.69 free backup host: slower polls */
  loop(pollOKX, LT ? 30000 : 8000);   /* v1.9.53b light mode (was 3 s) */
  loop(pollYahoo, LT ? 45000 : 12000);   /* v1.9.53b light mode (was 6 s) */
  loop(pollOanda, LT ? 20000 : 5000);
  deriv.connect();
}
// a market is "live" when its feed is ticking with recent exchange timestamps
function isLive(a) {
  const p = live[a.sym]; if (!p) return false;
  if (Date.now() - p.at > 30e3) return false;
  const lag = (a.delay || 0) * 60e3 + 20 * 60e3;
  return Date.now() - p.t < lag;
}

module.exports = { off, on, TF, fetchText, getJSON, cached, withTimeout, aggregate, fetchM5, fetchHTF, fetchDaily, yahoo, okx, oandaCandles, parseOandaCandles, fetchOandaTracker, deriv, live, liveStatus, startLive, isLive };
