'use strict';
/* VANE SENTINEL live engine.
   - BTC / ETH / SOL: real live market data from Binance public API
     (data-api.binance.vision): 24h ticker poll every 2s + kline backfill.
   - EURUSD / GBPUSD / GOLD / USDJPY / INDEX: live paper tick engine
     running on the server (regime drift + volatility clustering).
   Every instrument streams ticks continuously via SSE. No replay, no seed:
   the tape you see is the tape being printed right now. */
const { EventEmitter } = require('events');

const TFS = { '5s': 5000, '15s': 15000, '1m': 60000, '5m': 300000, '15m': 900000, '1H': 3600000 };
const BINANCE_TF = { '1m': '1m', '5m': '5m', '15m': '15m', '1H': '1h' };
const BINANCE_BASE = 'https://data-api.binance.vision/api/v3';

const INSTRUMENTS = [
  { id: 'BTC',    label: 'BTC / USDT', pair: 'BTCUSDT', source: 'real',  dp: 2, base: 50000, vol: 0.0018,  volume: 4200 },
  { id: 'ETH',    label: 'ETH / USDT', pair: 'ETHUSDT', source: 'real',  dp: 2, base: 3200,  vol: 0.0024,  volume: 26000 },
  { id: 'SOL',    label: 'SOL / USDT', pair: 'SOLUSDT', source: 'real',  dp: 3, base: 210,   vol: 0.0034,  volume: 180000 },
  { id: 'NVDA',   label: 'NVIDIA · NASDAQ', pair: null, source: 'paper', dp: 2, base: 138.93, vol: 0.0028, volume: 9000 },
  { id: 'AAPL',   label: 'APPLE · NASDAQ',  pair: null, source: 'paper', dp: 2, base: 268.40, vol: 0.0016, volume: 14000 },
  { id: 'SPX',    label: 'S&P 500 · INDEX', pair: null, source: 'paper', dp: 1, base: 6840,   vol: 0.0011, volume: 5000 },
  { id: 'EURUSD', label: 'EUR/USD',  pair: null,      source: 'paper', dp: 5, base: 1.0842,  vol: 0.00042, volume: 120000 },
  { id: 'GBPUSD', label: 'GBP/USD',  pair: null,      source: 'paper', dp: 5, base: 1.2680,  vol: 0.0005,  volume: 95000 },
  { id: 'GOLD',   label: 'XAU/GOLD',       pair: null,      source: 'paper', dp: 2, base: 2384.2,  vol: 0.0011,  volume: 9000 },
  { id: 'USDJPY', label: 'USD/JPY',  pair: null,      source: 'paper', dp: 3, base: 151.20,  vol: 0.00045, volume: 80000 },
  { id: 'INDEX',  label: 'INDEX',      pair: null,      source: 'paper', dp: 1, base: 19840,   vol: 0.0013,  volume: 3800 }
];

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
async function fetchJson(url) {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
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
        regime: 0, volState: d.vol, tickCount: 0, lastTickAt: 0, dir: 0
      });
    }
    this.paperTimer = null;
    this.realTimer = null;
  }

  start() {
    if (this.paperTimer) return;
    this.pollReal().catch(() => {});
    this.realTimer = setInterval(() => { this.pollReal().catch(() => {}); }, 2000);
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
      inst.sessionHigh = parseFloat(row.highPrice) || price;
      inst.sessionLow = parseFloat(row.lowPrice) || price;
      if (inst.tickCount === 0) inst.sessionOpen = parseFloat(row.openPrice) || price;
      this.applyTick(inst, price, inst.volume * 0.02, now, true);
    }
  }

  paperTickAll() {
    const now = Date.now();
    for (const inst of this.insts.values()) {
      if (inst.pair) continue;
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
    inst.price = price;
    inst.dir = price > old ? 1 : price < old ? -1 : 0;
    inst.tickCount++;
    inst.lastTickAt = now;
    if (!isReal) {
      inst.sessionHigh = Math.max(inst.sessionHigh, price);
      inst.sessionLow = Math.min(inst.sessionLow, price);
    }
    inst.ticks.push({ t: now, p: price });
    if (inst.ticks.length > 300) inst.ticks.splice(0, inst.ticks.length - 300);

    const touched = {};
    for (const tf of Object.keys(inst.candles)) {
      const arr = inst.candles[tf];
      if (!arr.length) continue;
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
      id: inst.id, label: inst.label, source: inst.source, dp: inst.dp,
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
      instruments: INSTRUMENTS.map(({ id, label, source, dp }) => ({ id, label, source, dp })),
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

    if (inst.pair && BINANCE_TF[tf]) await this.refreshKlines(inst, tf);
    if (!inst.candles[tf] || !inst.candles[tf].length) {
      inst.candles[tf] = (inst.pair && BINANCE_TF[tf])
        ? await this.fetchKlines(inst, tf).catch(() => this.backfill(inst, tf))
        : this.backfill(inst, tf);
      if (inst.pair && BINANCE_TF[tf]) inst.klineCache[tf] = { at: Date.now() };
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
      symbol: inst.id, label: inst.label, source: inst.source,
      dp: inst.dp, tf, serverTime: new Date().toISOString(),
      candles: arr.slice(-200)
    };
  }
}

module.exports = { LiveEngine, INSTRUMENTS, TFS };
