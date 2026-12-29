'use strict';
/* VANE SENTINEL live engine — REAL market data only, no paper prices.
   - BTC / ETH / SOL: Binance public API (data-api.binance.vision), 2s ticker.
   - EURUSD / GBPUSD / USDJPY / GOLD: OANDA pricing (mid) when the server has
     OANDA_API_TOKEN — the same feed Sentinel Prime and TradingView's
     OANDA:... symbols use — else a labelled Yahoo spot/futures fallback.
   - NVDA / AAPL / S&P 500 (^GSPC) / NASDAQ 100 (^NDX): Yahoo Finance prints.
   Ticks stream via SSE as the real tape prints. Seeded history is used only
   if every real source for an instrument is unreachable. */
const { EventEmitter } = require('events');

const TFS = { '5s': 5000, '15s': 15000, '1m': 60000, '5m': 300000, '15m': 900000, '1H': 3600000 };
const BINANCE_TF = { '1m': '1m', '5m': '5m', '15m': '15m', '1H': '1h' };
const BINANCE_BASE = 'https://data-api.binance.vision/api/v3';

const INSTRUMENTS = [
  { id: 'BTC',    label: 'BTC / USDT', pair: 'BTCUSDT', source: 'real', feed: 'Binance', dp: 2, base: 50000, vol: 0.0018, volume: 4200 },
  { id: 'ETH',    label: 'ETH / USDT', pair: 'ETHUSDT', source: 'real', feed: 'Binance', dp: 2, base: 3200, vol: 0.0024, volume: 26000 },
  { id: 'SOL',    label: 'SOL / USDT', pair: 'SOLUSDT', source: 'real', feed: 'Binance', dp: 3, base: 210, vol: 0.0034, volume: 180000 },
  { id: 'NVDA',   label: 'NVIDIA · NASDAQ', yahoo: 'NVDA', source: 'real', feed: 'Yahoo · NASDAQ', dp: 2, base: 141.85, vol: 0.0028, volume: 9000 },
  { id: 'AAPL',   label: 'APPLE · NASDAQ', yahoo: 'AAPL', source: 'real', feed: 'Yahoo · NASDAQ', dp: 2, base: 343.76, vol: 0.0016, volume: 14000 },
  { id: 'SPX',    label: 'S&P 500 · INDEX', yahoo: '^GSPC', source: 'real', feed: 'Yahoo · ^GSPC', dp: 2, base: 7418.97, vol: 0.0011, volume: 5000 },
  { id: 'EURUSD', label: 'EUR/USD', oanda: 'EUR_USD', yahoo: 'EURUSD=X', source: 'real', feed: 'OANDA', dp: 5, base: 1.0670, vol: 0.00042, volume: 120000 },
  { id: 'GBPUSD', label: 'GBP/USD', oanda: 'GBP_USD', yahoo: 'GBPUSD=X', source: 'real', feed: 'OANDA', dp: 5, base: 1.2778, vol: 0.0005, volume: 95000 },
  { id: 'GOLD',   label: 'XAU/GOLD', oanda: 'XAU_USD', yahoo: 'GC=F', source: 'real', feed: 'OANDA', dp: 2, base: 3626.70, vol: 0.0011, volume: 9000 },
  { id: 'USDJPY', label: 'USD/JPY', oanda: 'USD_JPY', yahoo: 'USDJPY=X', source: 'real', feed: 'OANDA', dp: 3, base: 162.783, vol: 0.00045, volume: 80000 },
  { id: 'INDEX',  label: 'NASDAQ 100 · INDEX', yahoo: '^NDX', source: 'real', feed: 'Yahoo · ^NDX', dp: 2, base: 27924.64, vol: 0.0013, volume: 3800 }
];
const OANDA_TF = { '5s': 'S', '1m': 'M1', '5m': 'M5', '15m': 'M15', '1H': 'H1' };
const YAHOO_TF = { '1m': ['1m', '5d'], '5m': ['5m', '5d'], '15m': ['15m', '1mo'], '1H': ['60m', '1mo'] };
const oandaBase = () => process.env.OANDA_ENV === 'live' ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com';
const oandaToken = () => String(process.env.OANDA_API_TOKEN || '').trim();
function aggregate(bars, period) {
  const out = []; let cur = null;
  for (const k of bars || []) {
    const b = Math.floor(k.t / period) * period;
    if (!cur || cur.t !== b) { cur = { t: b, o: k.o, h: k.h, l: k.l, c: k.c, v: k.v || 0 }; out.push(cur); }
    else { cur.h = Math.max(cur.h, k.h); cur.l = Math.min(cur.l, k.l); cur.c = k.c; cur.v += k.v || 0; }
  }
  return out;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rp(p, dp) { const f = Math.pow(10, dp); return Math.round(p * f) / f; }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function gauss() {
  let u = 0;
  do { u = Math.random(); } while (!u);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}
async function fetchJson(url, headers) {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 10000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: Object.assign({ 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) SentinelFX', Accept: 'application/json' }, headers || {}) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}

class LiveEngine extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(0);
    this.startedAt = Date.now();
    this.insts = new Map();
    for (const d of INSTRUMENTS) {
      this.insts.set(d.id, {
        ...d,
        price: d.base, sessionOpen: d.base,
        sessionHigh: d.base, sessionLow: d.base,
        change24: null, ticks: [], candles: {}, klineCache: {},
        regime: 0, volState: d.vol, tickCount: 0, lastTickAt: 0, dir: 0,
        feedNow: null, lastRealAt: 0, lastQuoteT: 0, oandaOkAt: 0, candleCache: {}, _seeded: false
      });
    }
    for (const inst of this.insts.values()) { inst.candles['5s'] = []; inst.candles['15s'] = []; }   /* tick-built live candles from boot */
    this.paperTimer = null;
    this.realTimer = null;
    this.oandaTimer = null;
    this.yahooTimer = null;
    this.oaAcct = null;
  }

  start() {
    if (this.paperTimer) return;
    this.pollReal().catch(() => {});
    this.pollOanda().catch(() => {});
    this.pollYahoo().catch(() => {});
    this.realTimer = setInterval(() => { this.pollReal().catch(() => {}); }, 2000);
    this.oandaTimer = setInterval(() => { this.pollOanda().catch(() => {}); }, 3000);
    this.yahooTimer = setInterval(() => { this.pollYahoo().catch(() => {}); }, 5000);
    this.paperTimer = setInterval(() => this.paperTickAll(), 450);
  }

  bucket(t, period) { return Math.floor(t / period) * period; }

  async pollReal() {
    const reals = [...this.insts.values()].filter(i => i.pair);
    if (!reals.length) return;
    const url = BINANCE_BASE + '/ticker/24hr?symbols=' + encodeURIComponent(JSON.stringify(reals.map(i => i.pair)));
    const data = await fetchJson(url);
    if (!Array.isArray(data)) throw new Error('bad ticker payload');
    const byPair = new Map(data.map(r => [r.symbol, r]));
    const now = Date.now();
    for (const inst of reals) {
      const row = byPair.get(inst.pair);
      if (!row) continue;
      const price = parseFloat(row.lastPrice);
      if (!isFinite(price)) continue;
      inst.change24 = parseFloat(row.priceChangePercent);
      const bp2 = parseFloat(row.bidPrice), ap2 = parseFloat(row.askPrice);
      if (bp2 > 0 && ap2 > bp2) { inst.bid = bp2; inst.ask = ap2; inst.spreadAt = now; }   /* v2.3.102 real spread */
      inst.sessionHigh = parseFloat(row.highPrice) || price;
      inst.sessionLow = parseFloat(row.lowPrice) || price;
      if (inst.tickCount === 0) inst.sessionOpen = parseFloat(row.openPrice) || price;
      this.applyTick(inst, price, inst.volume * 0.02, now, true);
    }
  }

  async pollOanda() {
    const tok = oandaToken();
    const list = [...this.insts.values()].filter(i => i.oanda);
    if (!tok || !list.length) return;
    const H = { Authorization: 'Bearer ' + tok, Accept: 'application/json' };
    const now = Date.now();
    try {
      if (!this.oaAcct) {
        const j = await fetchJson(oandaBase() + '/v3/accounts', H);
        this.oaAcct = j.accounts && j.accounts[0] && j.accounts[0].id;
      }
      if (this.oaAcct) {
        const url = oandaBase() + '/v3/accounts/' + this.oaAcct + '/pricing?instruments=' + list.map(i => i.oanda).join('%2C');
        const j = await fetchJson(url, H);
        const by = new Map((j.prices || []).map(p => [p.instrument, p]));
        let n = 0;
        for (const inst of list) {
          const p = by.get(inst.oanda); if (!p) continue;
          const b = +(p.bids && p.bids[0] && p.bids[0].price), a = +(p.asks && p.asks[0] && p.asks[0].price);
          if (!(b > 0 && a > 0)) continue;
          inst.feedNow = 'OANDA'; inst.oandaOkAt = now;
          if (a > b) { inst.bid = b; inst.ask = a; inst.spreadAt = now; }   /* v2.3.102 real spread */
          this.applyTick(inst, (b + a) / 2, inst.volume * 0.02, Date.parse(p.time) || now, true);
          n++;
        }
        if (n) return;
      }
      throw new Error('OANDA pricing empty');
    } catch (e) {
      if (/40[13]/.test('' + e.message)) this.oaAcct = null;
      await Promise.all(list.map(async inst => {
        try {
          const bars = await this.fetchOandaCandles(inst, 'M1', 1);
          const b = bars[bars.length - 1]; if (!b) return;
          inst.feedNow = 'OANDA'; inst.oandaOkAt = Date.now();
          this.applyTick(inst, b.c, inst.volume * 0.02, Date.now(), true);
        } catch (e2) {}
      }));
    }
  }

  async fetchYahooQuote(sym) {
    const path = '/v8/finance/chart/' + encodeURIComponent(sym) + '?interval=1m&range=1d&includePrePost=false';
    let lastErr = null;
    for (const h of ['query1', 'query2']) {
      try {
        const j = await fetchJson('https://' + h + '.finance.yahoo.com' + path);
        const r = j && j.chart && j.chart.result && j.chart.result[0];
        if (!r || !r.meta) throw new Error('Yahoo empty');
        const meta = r.meta;
        let price = +meta.regularMarketPrice;
        let t = (meta.regularMarketTime || 0) * 1000;
        if (!(price > 0)) {
          const q = r.indicators && r.indicators.quote && r.indicators.quote[0];
          const closes = (q && q.close) || [], ts = r.timestamp || [];
          for (let i = closes.length - 1; i >= 0; i--) { if (closes[i] != null) { price = +closes[i]; t = (ts[i] || 0) * 1000; break; } }
        }
        if (!(price > 0)) throw new Error('Yahoo no price');
        return { price, t: t || Date.now(), prevClose: +meta.chartPreviousClose || 0 };
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('Yahoo failed');
  }

  async pollYahoo() {
    const now = Date.now();
    const jobs = [];
    for (const inst of this.insts.values()) {
      if (!inst.yahoo) continue;
      if (inst.oanda && inst.lastRealAt && now - (inst.oandaOkAt || 0) < 20000) continue;   /* OANDA healthy: primary feed */
      jobs.push(inst);
    }
    await Promise.all(jobs.map(async inst => {
      try {
        const q = await this.fetchYahooQuote(inst.yahoo);
        if (!(q.price > 0)) return;
        const feedName = inst.oanda ? 'Yahoo fallback' : inst.feed;
        if (inst.lastRealAt && inst.feedNow === feedName && inst.lastQuoteT === q.t && q.price === inst.price) return;   /* closed market: no fake ticks */
        inst.lastQuoteT = q.t;
        inst.feedNow = feedName;
        if (q.prevClose > 0) inst.change24 = (q.price - q.prevClose) / q.prevClose * 100;
        this.applyTick(inst, q.price, inst.volume * 0.02, now, true);
      } catch (e) {}
    }));
  }

  paperTickAll() {
    const now = Date.now();
    for (const inst of this.insts.values()) {
      if (inst.pair || inst.oanda || inst.yahoo) continue;   /* paper engine: only for instruments with no real feed configured */
      inst.volState = clamp(inst.volState * (0.97 + Math.random() * 0.06), inst.vol * 0.4, inst.vol * 2.6);
      if (Math.random() < 0.02) inst.regime = (Math.random() - 0.5) * inst.vol * 0.5;
      inst.regime *= 0.995;
      const ret = inst.regime + gauss() * inst.volState * 0.22
        + (Math.random() < 0.004 ? (Math.random() - 0.5) * inst.vol * 2 : 0);
      const price = Math.max(inst.price * (1 + ret), inst.base * 0.05);
      this.applyTick(inst, price, inst.volume * (0.01 + Math.random() * 0.02), now, false);
    }
  }

  applyTick(inst, price, volInc, now, isReal) {
    const old = inst.price;
    if (!inst._seeded) { inst.sessionOpen = price; inst._seeded = true; }
    if (isReal) inst.lastRealAt = Date.now();
    inst.price = price;
    inst.dir = price > old ? 1 : price < old ? -1 : 0;
    inst.tickCount++;
    inst.lastTickAt = now;
    inst.sessionHigh = Math.max(inst.sessionHigh, price);
    inst.sessionLow = Math.min(inst.sessionLow, price);
    inst.ticks.push({ t: now, p: price });
    if (inst.ticks.length > 300) inst.ticks.splice(0, inst.ticks.length - 300);

    const touched = {};
    for (const tf of Object.keys(inst.candles)) {
      const arr = inst.candles[tf];
      if (!arr.length) {
        const b0 = this.bucket(now, TFS[tf]);
        const c0 = { t: b0, o: price, h: price, l: price, c: price, v: volInc };
        arr.push(c0); touched[tf] = c0; continue;
      }
      const b = this.bucket(now, TFS[tf]);
      let last = arr[arr.length - 1];
      if (last.t < b) {
        last = { t: b, o: last.c, h: Math.max(last.c, price), l: Math.min(last.c, price), c: price, v: volInc };
        arr.push(last);
        if (arr.length > 240) arr.shift();
      } else if (last.t === b) {
        last.c = price;
        last.h = Math.max(last.h, price);
        last.l = Math.min(last.l, price);
        last.v += volInc;
      }
      touched[tf] = last;
    }

    this.emit('tick', {
      type: 'tick', symbol: inst.id, at: now, price,
      dir: inst.dir, tick: inst.tickCount,
      summary: this.summary(inst), candle: touched
    });
  }

  summary(inst) {
    let spark;
    if (inst.ticks.length >= 8) {
      spark = inst.ticks.slice(-48).map(t => rp(t.p, inst.dp));
    } else if (inst.candles['1m'] && inst.candles['1m'].length) {
      spark = inst.candles['1m'].slice(-48).map(k => rp(k.c, inst.dp));
    } else {
      spark = inst.ticks.map(t => rp(t.p, inst.dp));
    }
    let mom = 0;
    if (inst.ticks.length > 20) {
      const a = inst.ticks[inst.ticks.length - 20].p;
      if (a) mom = (inst.price - a) / a * 100;
    }
    const change = inst.change24 != null && isFinite(inst.change24)
      ? inst.change24
      : (inst.price - inst.sessionOpen) / inst.sessionOpen * 100;
    const lean = clamp(mom * 8, -1, 1);
    return {
      id: inst.id, label: inst.label, source: inst.source, feed: inst.feedNow || inst.feed, feedLive: !!(inst.lastRealAt && Date.now() - inst.lastRealAt < 90000), staleMs: inst.lastRealAt ? Date.now() - inst.lastRealAt : null, dp: inst.dp,
      spreadPct: (inst.bid && inst.ask && inst.ask > inst.bid && inst.price) ? +(((inst.ask - inst.bid) / inst.price) * 100).toFixed(4) : null, spreadAt: inst.spreadAt || null,
      price: rp(inst.price, inst.dp),
      change: +change.toFixed(3),
      high: rp(inst.sessionHigh, inst.dp), low: rp(inst.sessionLow, inst.dp),
      dir: inst.dir, tick: inst.tickCount, at: inst.lastTickAt,
      mom: +mom.toFixed(4), lean: +lean.toFixed(3), spark
    };
  }

  summaries() { return [...this.insts.values()].map(i => this.summary(i)); }

  meta() {
    return {
      instruments: INSTRUMENTS.map(({ id, label, source, feed, dp }) => ({ id, label, source, feed, dp })),
      timeframes: Object.keys(TFS),
      startedAt: new Date(this.startedAt).toISOString()
    };
  }

  async fetchKlines(inst, tf) {
    const url = BINANCE_BASE + '/klines?symbol=' + inst.pair + '&interval=' + BINANCE_TF[tf] + '&limit=200';
    const data = await fetchJson(url);
    if (!Array.isArray(data) || !data.length) throw new Error('empty klines');
    return data.map(k => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] }));
  }

  async refreshKlines(inst, tf) {
    const c = inst.klineCache[tf];
    if (c && Date.now() - c.at < 8000) return;
    try {
      inst.candles[tf] = await this.fetchKlines(inst, tf);
      inst.klineCache[tf] = { at: Date.now() };
    } catch (e) { /* keep whatever series we already have */ }
  }

  async fetchOandaCandles(inst, gran, count) {
    const tok = oandaToken();
    if (!tok) throw new Error('OANDA_API_TOKEN missing');
    const url = oandaBase() + '/v3/instruments/' + inst.oanda + '/candles?granularity=' + gran + '&count=' + count + '&price=M';
    const j = await fetchJson(url, { Authorization: 'Bearer ' + tok, Accept: 'application/json' });
    if (!j || !Array.isArray(j.candles)) throw new Error('OANDA empty candles');
    return j.candles.map(x => ({ t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: +x.volume || 0 }))
      .filter(x => isFinite(x.t) && [x.o, x.h, x.l, x.c].every(isFinite)).sort((a, b) => a.t - b.t);
  }

  async fetchYahooCandles(inst, tf) {
    const m = YAHOO_TF[tf]; if (!m) throw new Error('no Yahoo tf ' + tf);
    const path = '/v8/finance/chart/' + encodeURIComponent(inst.yahoo) + '?interval=' + m[0] + '&range=' + m[1] + '&includePrePost=false';
    let j;
    try { j = await fetchJson('https://query1.finance.yahoo.com' + path); }
    catch (e) { j = await fetchJson('https://query2.finance.yahoo.com' + path); }
    const r = j && j.chart && j.chart.result && j.chart.result[0];
    if (!r || !r.timestamp) throw new Error('Yahoo empty');
    const q = r.indicators.quote[0], out = [];
    r.timestamp.forEach((ts, i) => {
      const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
      if (o == null || h == null || l == null || c == null) return;
      out.push({ t: ts * 1000, o: +o, h: +h, l: +l, c: +c, v: (q.volume && q.volume[i]) || 0 });
    });
    return out.sort((a, b) => a.t - b.t);
  }

  async fetchRealCandles(inst, tf) {
    if (inst.pair && BINANCE_TF[tf]) return this.fetchKlines(inst, tf);
    if (inst.oanda && oandaToken()) {
      try {
        if (tf === '15s') return aggregate(await this.fetchOandaCandles(inst, 'S', 600), 15000);
        const g = OANDA_TF[tf];
        if (g) return await this.fetchOandaCandles(inst, g, 200);
      } catch (e) { /* fall through to Yahoo */ }
    }
    if (inst.yahoo) return this.fetchYahooCandles(inst, tf);
    throw new Error('no real candle source for ' + inst.id);
  }

  async refreshCandles(inst, tf) {
    const tickBuiltOnly = (tf === '5s' || tf === '15s') && !(inst.oanda && oandaToken());
    if (tickBuiltOnly) return;   /* 5s/15s from the live tick stream */
    if (inst.pair && BINANCE_TF[tf]) return this.refreshKlines(inst, tf);
    const c = inst.candleCache[tf];
    if (c && Date.now() - c.at < 8000 && inst.candles[tf] && inst.candles[tf].length) return;
    try {
      const bars = await this.fetchRealCandles(inst, tf);
      if (bars && bars.length) { inst.candles[tf] = bars.slice(-240); inst.candleCache[tf] = { at: Date.now() }; }
    } catch (e) { /* keep existing/tick-built series */ }
  }

  backfill(inst, tf) {
    const period = TFS[tf];
    const curB = this.bucket(Date.now(), period);
    const rng = mulberry32(hashSeed(inst.id + ':' + tf));
    const gaussR = () => {
      let u = 0;
      do { u = rng(); } while (!u);
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
    };
    const scale = Math.sqrt(period / 60000);
    const baseVol = inst.vol * Math.max(scale, 0.12);
    let price = inst.price * (0.985 + rng() * 0.03);
    let regime = (rng() - 0.5) * baseVol * 0.3;
    let vs = baseVol;
    const out = [];
    for (let i = 0; i < 179; i++) {
      if (rng() < 0.04) regime = (rng() - 0.5) * baseVol * 0.5;
      vs = clamp(vs * (0.94 + rng() * 0.12), baseVol * 0.4, baseVol * 2.8);
      const o = price;
      const c = Math.max(o * (1 + regime + gaussR() * vs), inst.base * 0.02);
      const h = Math.max(o, c) * (1 + Math.abs(gaussR()) * vs * 0.4 + rng() * vs * 0.15);
      const l = Math.max(Math.min(o, c) * (1 - Math.abs(gaussR()) * vs * 0.4 - rng() * vs * 0.15), inst.base * 0.01);
      const v = inst.volume * (0.5 + rng() * 1.1) * (period / 60000);
      out.push({ t: curB - (179 - i) * period, o, h, l, c, v });
      price = c;
    }
    const f = inst.price / (price || inst.price);
    out.forEach(k => { k.o *= f; k.h *= f; k.l *= f; k.c *= f; });
    const last = out[out.length - 1];
    out.push({
      t: curB, o: last.c,
      h: Math.max(last.c, inst.price), l: Math.min(last.c, inst.price),
      c: inst.price, v: inst.volume * (period / 60000) * 0.2
    });
    return out;
  }

  async getCandles(id, tf) {
    const inst = this.insts.get(id);
    if (!inst) throw new Error('unknown symbol: ' + id);
    if (!TFS[tf]) throw new Error('unknown timeframe: ' + tf);

    await this.refreshCandles(inst, tf);
    if (!inst.candles[tf] || !inst.candles[tf].length) {
      try { inst.candles[tf] = (await this.fetchRealCandles(inst, tf)).slice(-240); }
      catch (e) { inst.candles[tf] = []; }   /* v2.3.101 review: NO simulated candles under a real label - empty means NO DATA */
    }

    const arr = inst.candles[tf];
    const b = this.bucket(Date.now(), TFS[tf]);
    const last = arr[arr.length - 1];
    if (last && last.t < b) {
      arr.push({ t: b, o: last.c, h: Math.max(last.c, inst.price), l: Math.min(last.c, inst.price), c: inst.price, v: 0 });
      if (arr.length > 240) arr.shift();
    } else if (last && last.t === b) {
      last.c = inst.price;
      last.h = Math.max(last.h, inst.price);
      last.l = Math.min(last.l, inst.price);
    }
    return {
      symbol: inst.id, label: inst.label, source: inst.source, feed: inst.feedNow || inst.feed,
      dp: inst.dp, tf, stale: !!(inst.lastRealAt && Date.now() - inst.lastRealAt >= 90000), serverTime: new Date().toISOString(),
      candles: arr.slice(-200)
    };
  }
}

module.exports = { LiveEngine, INSTRUMENTS, TFS };
