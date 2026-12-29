import { liveSeries, livePrice } from "./livefeed";   /* v2.3.107 Prime port: real live feeds */

export type AssetClass = "fx" | "crypto";
export type Side = "buy" | "sell";
export type Timeframe = "1m" | "5m" | "15m" | "1H" | "4H";
export type Call =
  | "COUNTER-TREND BUY"
  | "COUNTER-TREND SELL"
  | "WITH-TREND BUY"
  | "WITH-TREND SELL"
  | "STAND ASIDE";
export type Regime = "compressed" | "normal" | "expanded";
export type HtfBias = "bullish" | "bearish";

export type Candle = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
};

export type Instrument = {
  symbol: string;
  name: string;
  class: AssetClass;
  base: string;
  quote: string;
  digits: number;
  anchor: number;
  atr: number;
  vol: number;
};

export const TIMEFRAMES: Timeframe[] = ["1m", "5m", "15m", "1H", "4H"];
export const ATR_PERIOD = 14;
export const ST_MULT = 3;
export const BAR_MS = 5 * 60 * 1000;
export const ANCHOR_END = Date.UTC(2026, 9, 23, 15, 20, 0);
export const SIGNAL_SENT = Date.UTC(2026, 9, 23, 13, 10, 0);
export const SERIES_LEN = 1536;

export const EUR_ENTRY = 1.1165;
export const EUR_TP: [number, number, number] = [1.11735, 1.1182, 1.1199];
export const EUR_INITIAL_STOP = 1.11523;
export const EUR_LAST = 1.11886;

export const UNIVERSE: Instrument[] = [
  { symbol: "EURUSD", name: "Euro / US Dollar", class: "fx", base: "EUR", quote: "USD", digits: 5, anchor: 1.1165, atr: 0.00085, vol: 1400 },
  { symbol: "GBPUSD", name: "Sterling / US Dollar", class: "fx", base: "GBP", quote: "USD", digits: 5, anchor: 1.3184, atr: 0.00068, vol: 1100 },
  { symbol: "USDJPY", name: "US Dollar / Yen", class: "fx", base: "USD", quote: "JPY", digits: 3, anchor: 149.24, atr: 0.078, vol: 1250 },
  { symbol: "USDCHF", name: "US Dollar / Swiss", class: "fx", base: "USD", quote: "CHF", digits: 5, anchor: 0.8642, atr: 0.00048, vol: 860 },
  { symbol: "AUDUSD", name: "Aussie / US Dollar", class: "fx", base: "AUD", quote: "USD", digits: 5, anchor: 0.6584, atr: 0.00042, vol: 900 },
  { symbol: "USDCAD", name: "US Dollar / Canadian", class: "fx", base: "USD", quote: "CAD", digits: 5, anchor: 1.3924, atr: 0.00055, vol: 820 },
  { symbol: "NZDUSD", name: "Kiwi / US Dollar", class: "fx", base: "NZD", quote: "USD", digits: 5, anchor: 0.5921, atr: 0.00038, vol: 640 },
  { symbol: "EURGBP", name: "Euro / Sterling", class: "fx", base: "EUR", quote: "GBP", digits: 5, anchor: 0.8472, atr: 0.00032, vol: 700 },
  { symbol: "EURJPY", name: "Euro / Yen", class: "fx", base: "EUR", quote: "JPY", digits: 3, anchor: 166.62, atr: 0.095, vol: 980 },
  { symbol: "GBPJPY", name: "Sterling / Yen", class: "fx", base: "GBP", quote: "JPY", digits: 3, anchor: 196.78, atr: 0.14, vol: 760 },
  { symbol: "AUDJPY", name: "Aussie / Yen", class: "fx", base: "AUD", quote: "JPY", digits: 3, anchor: 98.26, atr: 0.072, vol: 540 },
  { symbol: "EURAUD", name: "Euro / Aussie", class: "fx", base: "EUR", quote: "AUD", digits: 5, anchor: 1.6964, atr: 0.0009, vol: 480 },
  { symbol: "BTCUSD", name: "Bitcoin", class: "crypto", base: "BTC", quote: "USD", digits: 1, anchor: 97240, atr: 74, vol: 520 },
  { symbol: "ETHUSD", name: "Ether", class: "crypto", base: "ETH", quote: "USD", digits: 2, anchor: 3524, atr: 5.6, vol: 2400 },
  { symbol: "SOLUSD", name: "Solana", class: "crypto", base: "SOL", quote: "USD", digits: 2, anchor: 178.4, atr: 1.15, vol: 3200 },
  { symbol: "XRPUSD", name: "XRP", class: "crypto", base: "XRP", quote: "USD", digits: 4, anchor: 0.6124, atr: 0.0036, vol: 8600 },
  { symbol: "BNBUSD", name: "BNB", class: "crypto", base: "BNB", quote: "USD", digits: 2, anchor: 612.5, atr: 2.4, vol: 680 },
  { symbol: "ADAUSD", name: "Cardano", class: "crypto", base: "ADA", quote: "USD", digits: 4, anchor: 0.4582, atr: 0.0028, vol: 5400 },
  { symbol: "DOGEUSD", name: "Dogecoin", class: "crypto", base: "DOGE", quote: "USD", digits: 5, anchor: 0.1682, atr: 0.00115, vol: 9100 },
  { symbol: "AVAXUSD", name: "Avalanche", class: "crypto", base: "AVAX", quote: "USD", digits: 2, anchor: 28.46, atr: 0.22, vol: 1800 },
  { symbol: "LINKUSD", name: "Chainlink", class: "crypto", base: "LINK", quote: "USD", digits: 2, anchor: 15.82, atr: 0.11, vol: 1600 },
  { symbol: "LTCUSD", name: "Litecoin", class: "crypto", base: "LTC", quote: "USD", digits: 2, anchor: 92.4, atr: 0.48, vol: 900 },
  { symbol: "DOTUSD", name: "Polkadot", class: "crypto", base: "DOT", quote: "USD", digits: 3, anchor: 4.82, atr: 0.028, vol: 2100 },
  { symbol: "ATOMUSD", name: "Cosmos", class: "crypto", base: "ATOM", quote: "USD", digits: 3, anchor: 6.15, atr: 0.034, vol: 1400 },
];

const bySymbol = new Map(UNIVERSE.map((inst) => [inst.symbol, inst]));

export function instrument(symbol: string): Instrument {
  const inst = bySymbol.get(symbol);
  if (!inst) throw new Error(`Unknown symbol ${symbol}`);
  return inst;
}

export function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function wilderAtr(candles: Candle[], period = ATR_PERIOD): { tr: number[]; atr: number[] } {
  const tr: number[] = [];
  const atr: number[] = new Array(candles.length).fill(Number.NaN);
  for (let i = 0; i < candles.length; i++) {
    const bar = candles[i];
    if (!bar) continue;
    if (i === 0) tr.push(bar.h - bar.l);
    else {
      const prev = candles[i - 1]?.c ?? bar.c;
      tr.push(Math.max(bar.h - bar.l, Math.abs(bar.h - prev), Math.abs(bar.l - prev)));
    }
  }
  if (candles.length < period) return { tr, atr };
  let seed = 0;
  for (let i = 0; i < period; i++) seed += tr[i] ?? 0;
  atr[period - 1] = seed / period;
  for (let i = period; i < candles.length; i++) {
    const prev = atr[i - 1] ?? 0;
    atr[i] = (prev * (period - 1) + (tr[i] ?? 0)) / period;
  }
  return { tr, atr };
}

export type Supertrend = {
  line: number[];
  dir: number[];
  atr: number[];
  upper: number[];
  lower: number[];
};

export function supertrend(candles: Candle[], period = ATR_PERIOD, mult = ST_MULT): Supertrend {
  const { atr } = wilderAtr(candles, period);
  const line = new Array<number>(candles.length).fill(Number.NaN);
  const dir = new Array<number>(candles.length).fill(0);
  const upper = new Array<number>(candles.length).fill(Number.NaN);
  const lower = new Array<number>(candles.length).fill(Number.NaN);
  let prevUpper = Number.NaN;
  let prevLower = Number.NaN;
  let prevDir = 0;

  for (let i = 0; i < candles.length; i++) {
    const bar = candles[i];
    const a = atr[i];
    if (!bar || !Number.isFinite(a)) continue;
    const hl2 = (bar.h + bar.l) / 2;
    let bu = hl2 + mult * a;
    let bl = hl2 - mult * a;
    const prevClose = candles[i - 1]?.c ?? bar.c;
    if (Number.isFinite(prevUpper) && Number.isFinite(prevLower)) {
      bu = bu < prevUpper || prevClose > prevUpper ? bu : prevUpper;
      bl = bl > prevLower || prevClose < prevLower ? bl : prevLower;
    }
    let d = prevDir || (bar.c >= bl ? 1 : -1);
    if (prevDir === 1) d = bar.c < bl ? -1 : 1;
    else if (prevDir === -1) d = bar.c > bu ? 1 : -1;
    else d = bar.c >= hl2 ? 1 : -1;
    upper[i] = bu;
    lower[i] = bl;
    dir[i] = d;
    line[i] = d === 1 ? bl : bu;
    prevUpper = bu;
    prevLower = bl;
    prevDir = d;
  }
  return { line, dir, atr, upper, lower };
}

export function heikinAshi(candles: Candle[]): Candle[] {
  const out: Candle[] = [];
  for (let i = 0; i < candles.length; i++) {
    const bar = candles[i];
    if (!bar) continue;
    const c = (bar.o + bar.h + bar.l + bar.c) / 4;
    const prev = out[i - 1];
    const o = prev ? (prev.o + prev.c) / 2 : (bar.o + bar.c) / 2;
    out.push({
      t: bar.t,
      o,
      h: Math.max(bar.h, o, c),
      l: Math.min(bar.l, o, c),
      c,
      v: bar.v,
    });
  }
  return out;
}

export function resample(candles: Candle[], factor: number): Candle[] {
  if (factor <= 1) return candles;
  const out: Candle[] = [];
  for (let i = 0; i < candles.length; i += factor) {
    const slice = candles.slice(i, Math.min(candles.length, i + factor));
    const first = slice[0];
    const last = slice[slice.length - 1];
    if (!first || !last || slice.length === 0) continue;
    let h = first.h;
    let l = first.l;
    let v = 0;
    for (const bar of slice) {
      if (bar.h > h) h = bar.h;
      if (bar.l < l) l = bar.l;
      v += bar.v;
    }
    out.push({ t: first.t, o: first.o, h, l, c: last.c, v });
  }
  return out;
}

function explode1m(candles: Candle[]): Candle[] {
  const out: Candle[] = [];
  for (const bar of candles) {
    const rng = mulberry32((hashString(String(bar.t)) ^ 0x51ed) >>> 0);
    let prev = bar.o;
    let printedHigh = false;
    let printedLow = false;
    for (let i = 0; i < 5; i++) {
      const o = prev;
      const c = i === 4 ? bar.c : bar.o + ((bar.c - bar.o) * (i + 1)) / 5 + (rng() - 0.5) * (bar.h - bar.l) * 0.08;
      let h = Math.max(o, c);
      let l = Math.min(o, c);
      const roomUp = Math.max(0, bar.h - h);
      const roomDn = Math.max(0, l - bar.l);
      h = Math.min(bar.h, h + roomUp * rng() * 0.85);
      l = Math.max(bar.l, l - roomDn * rng() * 0.85);
      if (i === 2 && !printedHigh) {
        h = bar.h;
        printedHigh = true;
      }
      if (i === 1 && !printedLow) {
        l = bar.l;
        printedLow = true;
      }
      h = Math.max(h, o, c);
      l = Math.min(l, o, c);
      const close = i === 4 ? bar.c : clamp(c, l, h);
      out.push({ t: bar.t + i * 60_000, o, h, l, c: close, v: bar.v / 5 });
      prev = close;
    }
  }
  return out;
}

function pushBar(out: Candle[], t: number, o: number, c: number, range: number, wickBias: number, vol: number): void {
  const top = Math.max(o, c);
  const bot = Math.min(o, c);
  const body = top - bot;
  const span = Math.max(range, body);
  const extra = Math.max(0, span - body);
  const up = extra * clamp(wickBias, 0.02, 0.98);
  const dn = extra - up;
  out.push({ t, o, c, h: top + up, l: bot - dn, v: vol });
}

function buildGeneric(inst: Instrument): Candle[] {
  const rng = mulberry32(hashString(inst.symbol + ":tape"));
  const out: Candle[] = [];
  let price = inst.anchor * (0.99 + rng() * 0.02);
  let drift = (rng() - 0.45) * inst.atr * 0.08;
  let hold = 0;
  for (let i = 0; i < SERIES_LEN; i++) {
    if (hold <= 0) {
      hold = 40 + Math.floor(rng() * 90);
      const roll = rng();
      const dir = roll < 0.38 ? -1 : roll < 0.78 ? 1 : 0;
      drift = dir * inst.atr * (0.04 + rng() * 0.1);
    }
    hold -= 1;
    const revert = (inst.anchor - price) * 0.012;
    const shock = (rng() - 0.5) * inst.atr * 0.55;
    const o = price;
    let c = o + drift + revert + shock;
    const floor = inst.anchor * 0.45;
    const cap = inst.anchor * 1.7;
    c = clamp(c, floor, cap);
    const range = inst.atr * (0.72 + rng() * 0.5);
    const wickBias = c >= o ? 0.28 + rng() * 0.35 : 0.4 + rng() * 0.4;
    pushBar(out, ANCHOR_END - (SERIES_LEN - 1 - i) * BAR_MS, o, c, range, wickBias, inst.vol * (0.55 + rng()));
    price = c;
  }
  return out;
}

function forceRange(o: number, c: number, range: number, lowerShare: number): { h: number; l: number } {
  const body = Math.abs(c - o);
  const span = Math.max(range, body);
  const extra = span - body;
  const down = extra * clamp(lowerShare, 0, 1);
  const up = extra - down;
  const top = Math.max(o, c);
  const bot = Math.min(o, c);
  return { h: top + up, l: bot - down };
}

function buildEurUsd(): Candle[] {
  const rng = mulberry32(0xe5115d);
  const out: Candle[] = [];
  const n = SERIES_LEN;
  const finale = [
    1.11905, 1.11855, 1.11805, 1.1175, 1.11695, 1.1164, 1.11585, 1.11535, 1.11498, 1.11542, 1.11605, 1.11658,
    1.11705, 1.11752, 1.11795, 1.11836, 1.1187, 1.11832, 1.11788, 1.1174, 1.11696, 1.11736, 1.11784, 1.1182,
    1.11784, 1.11746, 1.11712, 1.11766, 1.1182, 1.11886,
  ];
  const scripted = 168;
  const lead = scripted - finale.length;
  let price = 1.1574;
  for (let i = 0; i < n - scripted; i++) {
    const u = i / (n - scripted - 1);
    const target = 1.1574 + (1.1218 - 1.1574) * u ** 0.88;
    const wobble = Math.sin(i / 21) * 0.00026 + Math.sin(i / 9) * 0.0001;
    const noise = (rng() - 0.5) * 0.00018;
    const o = price;
    const c = clamp(target + wobble + noise, 1.114, 1.168);
    const span = forceRange(o, c, 0.00085, c <= o ? 0.34 : 0.64);
    out.push({
      t: ANCHOR_END - (n - 1 - i) * BAR_MS,
      o,
      c,
      h: span.h,
      l: span.l,
      v: 860 + rng() * 640,
    });
    price = c;
  }

  const closes: number[] = [];
  let cursor = 1.1187;
  for (let i = 0; i < lead; i++) {
    cursor = clamp(cursor - 0.000012 + (rng() - 0.46) * 0.00024, 1.1164, 1.11895);
    closes.push(cursor);
  }
  closes.push(...finale);

  const cap = 1.11908;
  let prev = out[out.length - 1]?.c ?? 1.1204;
  closes.forEach((close, idx) => {
    const fromEnd = closes.length - 1 - idx;
    const o = prev;
    const c = close;
    let lowerShare = c >= o ? 0.14 : 0.82;
    if (fromEnd < 3) lowerShare = 0.05;
    let span = forceRange(o, c, 0.00085, lowerShare);
    let h = span.h;
    let l = span.l;
    if (h > cap) {
      l -= h - cap;
      h = cap;
    }
    if (Math.abs(c - 1.11498) < 1e-8) l = 1.1148;
    if (Math.abs(c - 1.1187) < 1e-8) h = cap;
    h = Math.max(h, o, c);
    l = Math.min(l, o, c);
    if (h > cap) h = Math.max(o, c);
    out.push({
      t: ANCHOR_END - (scripted - 1 - idx) * BAR_MS,
      o,
      h,
      l,
      c,
      v: 980 + (c >= o ? 860 : 220),
    });
    prev = c;
  });

  for (let pass = 0; pass < 5; pass++) {
    const { atr } = wilderAtr(out, ATR_PERIOD);
    const got = atr[atr.length - 1] ?? 0.00085;
    const factor = 0.00085 / got;
    if (!Number.isFinite(factor) || Math.abs(factor - 1) < 0.006) break;
    const protect = 8;
    for (let i = 0; i < out.length - protect; i++) {
      const bar = out[i];
      if (!bar) continue;
      const mid = (bar.h + bar.l) / 2;
      let h = mid + (bar.h - mid) * factor;
      let l = mid - (mid - bar.l) * factor;
      h = Math.max(h, bar.o, bar.c);
      l = Math.min(l, bar.o, bar.c);
      if (i >= out.length - scripted && h > cap) {
        l -= h - cap;
        h = Math.max(cap, bar.o, bar.c);
        if (h > cap) h = Math.max(bar.o, bar.c);
      }
      bar.h = h;
      bar.l = Math.min(l, bar.o, bar.c);
    }
  }

  const pivot = out[out.length - scripted + lead + finale.indexOf(1.11498)];
  if (pivot) pivot.l = Math.min(pivot.l, 1.1148);
  const last = out[out.length - 1];
  if (last) {
    last.c = EUR_LAST;
    last.h = Math.min(cap, Math.max(last.h, last.o, EUR_LAST));
    last.l = Math.min(last.l, last.o, EUR_LAST);
    if (last.h < Math.max(last.o, last.c)) last.h = Math.max(last.o, last.c);
  }
  return out;
}

const seriesCache = new Map<string, Candle[]>();

export function baseSeries(symbol: string): Candle[] {
  const live = liveSeries(symbol, "5m");
  if (live.length >= 30) return live;   /* v2.3.107 Prime port: REAL live 5m candles replace the seeded simulator */
  return seriesCache.get(symbol) ?? [];
}

const viewCache = new Map<string, Candle[]>();

export function viewSeries(symbol: string, tf: Timeframe): Candle[] {
  const live = liveSeries(symbol, tf);
  if (live.length >= 30) return live;   /* v2.3.107 real candles for the viewed timeframe */
  const key = `${symbol}:${tf}`;
  const base = baseSeries(symbol);   /* v2.3.107 no stale view cache on live data */
  let view = base;
  if (tf === "1m") view = explode1m(base);
  else if (tf === "15m") view = resample(base, 3);
  else if (tf === "1H") view = resample(base, 12);
  else if (tf === "4H") view = resample(base, 48);
  viewCache.set(key, view);
  return view;
}

export function withLive(candles: Candle[], live: number | undefined): Candle[] {
  if (live === undefined || candles.length === 0) return candles;
  const next = candles.slice();
  const last = next[next.length - 1];
  if (!last) return candles;
  const bar: Candle = { ...last, c: live, h: Math.max(last.h, live), l: Math.min(last.l, live) };
  next[next.length - 1] = bar;
  return next;
}

export type HaRead = { bull: boolean; bear: boolean; streak: number };

function strongHa(bar: Candle, dir: 1 | -1): boolean {
  const body = bar.c - bar.o;
  if (dir === 1 && body <= 0) return false;
  if (dir === -1 && body >= 0) return false;
  const range = bar.h - bar.l || 1e-12;
  const adverse = dir === 1 ? Math.min(bar.o, bar.c) - bar.l : bar.h - Math.max(bar.o, bar.c);
  return Math.abs(body) / range >= 0.5 && adverse <= Math.abs(body) * 0.45;
}

export function readHa(candles: Candle[]): HaRead {
  const ha = heikinAshi(candles);
  let streak = 0;
  for (let i = ha.length - 1; i >= 0; i--) {
    const bar = ha[i];
    if (!bar) break;
    const body = bar.c - bar.o;
    if (streak === 0) {
      if (body > 0) streak = 1;
      else if (body < 0) streak = -1;
      else break;
    } else if (streak > 0 && body > 0) streak += 1;
    else if (streak < 0 && body < 0) streak -= 1;
    else break;
    if (Math.abs(streak) >= 8) break;
  }
  const last = ha[ha.length - 1];
  const prev = ha[ha.length - 2];
  return {
    bull: !!last && !!prev && strongHa(last, 1) && strongHa(prev, 1),
    bear: !!last && !!prev && strongHa(last, -1) && strongHa(prev, -1),
    streak,
  };
}

export function orderFlow(candles: Candle[]): number {
  const slice = candles.slice(-12);
  let buy = 0;
  let sell = 0;
  for (const bar of slice) {
    const range = bar.h - bar.l || 1e-12;
    const loc = clamp((bar.c - bar.l) / range, 0, 1);
    const w = bar.v > 0 ? bar.v : 1;   /* v2.3.108 Prime port: volume-less feeds (FX v=0 via /api/s3) use equal-weight close-location - with all-zero volume flow was always 0 and FX could never signal */
    buy += w * loc;
    sell += w * (1 - loc);
  }
  const total = buy + sell || 1;
  return (buy - sell) / total;
}

export function decideCall(htf: HtfBias, trend: number, ha: HaRead, flow: number): Call {
  if (htf === "bearish" && trend === 1 && ha.bull && flow > 0.05) return "COUNTER-TREND BUY";
  if (htf === "bullish" && trend === -1 && ha.bear && flow < -0.05) return "COUNTER-TREND SELL";
  if (htf === "bullish" && trend === 1 && (ha.bull || ha.streak >= 2) && flow > 0) return "WITH-TREND BUY";
  if (htf === "bearish" && trend === -1 && (ha.bear || ha.streak <= -2) && flow < 0) return "WITH-TREND SELL";
  if (htf === "bullish" && trend === 1 && flow > 0.08) return "WITH-TREND BUY";
  if (htf === "bearish" && trend === -1 && flow < -0.08) return "WITH-TREND SELL";
  return "STAND ASIDE";
}

export type Snapshot = {
  symbol: string;
  last: number;
  prev: number;
  change24: number;
  tr: number;
  atr: number;
  atrSma: number;
  regime: Regime;
  multiplier: number;
  supertrend: number;
  trend: 1 | -1;
  haBull: boolean;
  haBear: boolean;
  haStreak: number;
  htf: HtfBias;
  flow: number;
  call: Call;
  supportLow: number;
  resistHigh: number;
  swingLow50: number;   /* v2.3.109 stronger stop: previous-50-bar swing extreme (excl. forming bar) */
  swingHigh50: number;
  flipAt: number;
};

function lastFinite(values: number[], fallback: number): number {
  for (let i = values.length - 1; i >= 0; i--) {
    const v = values[i];
    if (v !== undefined && Number.isFinite(v)) return v;
  }
  return fallback;
}

function swing(candles: Candle[], lookback: number, mode: "low" | "high"): { price: number; index: number } {
  const start = Math.max(0, candles.length - lookback);
  let index = start;
  for (let i = start; i < candles.length; i++) {
    const bar = candles[i];
    const best = candles[index];
    if (!bar || !best) continue;
    if (mode === "low" ? bar.l < best.l : bar.h > best.h) index = i;
  }
  const bar = candles[index];
  return { price: bar ? (mode === "low" ? bar.l : bar.h) : 0, index };
}

function swingPrev(candles: Candle[], lookback: number, mode: "low" | "high"): number {
  const end = Math.max(0, candles.length - 1);   /* exclude forming/last bar - mirrors research replay */
  const start = Math.max(0, end - lookback);
  let index = start;
  for (let i = start; i < end; i++) {
    const bar = candles[i]; const best = candles[index];
    if (!bar || !best) continue;
    if (mode === "low" ? bar.l < best.l : bar.h > best.h) index = i;
  }
  const bar = candles[index];
  return bar ? (mode === "low" ? bar.l : bar.h) : 0;
}

export function snapshotOf(symbol: string, live?: number): Snapshot {
  const base = withLive(baseSeries(symbol), live);
  const { tr, atr } = wilderAtr(base, ATR_PERIOD);
  const st = supertrend(base, ATR_PERIOD, ST_MULT);
  const h4 = resample(base, 48);
  const h4st = supertrend(h4, 10, ST_MULT);
  const h4dir = lastFinite(h4st.dir, -1);
  const htf: HtfBias = h4dir >= 0 ? "bullish" : "bearish";
  const ha = readHa(base);
  const flow = orderFlow(base);
  const last = base[base.length - 1]?.c ?? instrument(symbol).anchor;
  const prev = base[base.length - 2]?.c ?? last;
  const dayAgo = base[Math.max(0, base.length - 1 - 288)]?.c ?? prev;
  const trendRaw = lastFinite(st.dir, 1);
  const trend: 1 | -1 = trendRaw >= 0 ? 1 : -1;
  const atrNow = lastFinite(atr, instrument(symbol).atr);
  let atrSum = 0;
  let atrN = 0;
  for (let i = Math.max(0, atr.length - 50); i < atr.length; i++) {
    const v = atr[i];
    if (v !== undefined && Number.isFinite(v)) {
      atrSum += v;
      atrN += 1;
    }
  }
  const atrSma = atrN ? atrSum / atrN : atrNow;
  const ratio = atrNow / (atrSma || atrNow);
  const regime: Regime = ratio < 0.82 ? "compressed" : ratio > 1.28 ? "expanded" : "normal";
  let flipAt = base[0]?.t ?? ANCHOR_END;
  const dirs = st.dir;
  for (let i = dirs.length - 1; i > 0; i--) {
    if (dirs[i] !== 0 && dirs[i] !== dirs[i - 1] && dirs[i - 1] !== 0) {
      flipAt = base[i]?.t ?? flipAt;
      break;
    }
  }
  const low = swing(base, 120, "low");
  const high = swing(base, 120, "high");
  return {
    symbol,
    last,
    prev,
    change24: dayAgo ? (last - dayAgo) / dayAgo : 0,
    tr: tr[tr.length - 1] ?? 0,
    atr: atrNow,
    atrSma,
    regime,
    multiplier: ST_MULT,
    supertrend: lastFinite(st.line, last),
    trend,
    haBull: ha.bull,
    haBear: ha.bear,
    haStreak: ha.streak,
    htf,
    flow,
    call: decideCall(htf, trend, ha, flow),
    supportLow: low.price,
    resistHigh: high.price,
    swingLow50: swingPrev(base, 50, "low"),
    swingHigh50: swingPrev(base, 50, "high"),
    flipAt,
  };
}

export type ChartPack = {
  snap: Snapshot;
  candles: Candle[];
  ha: Candle[];
  st: number[];
  dir: number[];
  htf: HtfBias;
  book: Snapshot;
};

export function chartPack(symbol: string, tf: Timeframe, live?: number): ChartPack {
  const book = snapshotOf(symbol, live);
  const five = withLive(baseSeries(symbol), live);
  const viewed =
    tf === "5m"
      ? five
      : tf === "1m"
        ? explode1m(five)
        : tf === "15m"
          ? resample(five, 3)
          : tf === "1H"
            ? resample(five, 12)
            : resample(five, 48);
  const packCandles = viewed.slice(-120);
  const stFull = supertrend(viewed, ATR_PERIOD, ST_MULT);
  const haFull = heikinAshi(viewed);
  const offset = viewed.length - packCandles.length;
  const snap = tf === "5m" ? book : snapshotFromView(symbol, viewed, book);
  return {
    snap,
    candles: packCandles,
    ha: haFull.slice(offset),
    st: stFull.line.slice(offset),
    dir: stFull.dir.slice(offset),
    htf: book.htf,
    book,
  };
}

function snapshotFromView(symbol: string, candles: Candle[], book: Snapshot): Snapshot {
  const { tr, atr } = wilderAtr(candles, ATR_PERIOD);
  const st = supertrend(candles, ATR_PERIOD, ST_MULT);
  const ha = readHa(candles);
  const flow = orderFlow(candles);
  const last = candles[candles.length - 1]?.c ?? book.last;
  const prev = candles[candles.length - 2]?.c ?? last;
  const trendRaw = lastFinite(st.dir, book.trend);
  const trend: 1 | -1 = trendRaw >= 0 ? 1 : -1;
  const atrNow = lastFinite(atr, book.atr);
  const low = swing(candles, Math.min(80, candles.length), "low");
  const high = swing(candles, Math.min(80, candles.length), "high");
  return {
    ...book,
    last,
    prev,
    tr: tr[tr.length - 1] ?? book.tr,
    atr: atrNow,
    supertrend: lastFinite(st.line, book.supertrend),
    trend,
    haBull: ha.bull,
    haBear: ha.bear,
    haStreak: ha.streak,
    flow,
    call: decideCall(book.htf, trend, ha, flow),
    supportLow: low.price,
    resistHigh: high.price,
  };
}

export type Plan = {
  side: Side;
  entry: number;
  stop: number;
  tp: [number, number, number];
  rMultiple: number;
};

export function roundPx(symbol: string, value: number): number {
  const d = instrument(symbol).digits;
  const f = 10 ** d;
  return Math.round(value * f) / f;
}

export function formatPx(symbol: string, value: number): string {
  const inst = instrument(symbol);
  return value.toLocaleString("en-US", {
    minimumFractionDigits: inst.digits,
    maximumFractionDigits: inst.digits,
    useGrouping: inst.anchor >= 1000,
  });
}

export function formatAtr(symbol: string, value: number): string {
  const digits = instrument(symbol).digits;
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: instrument(symbol).anchor >= 1000,
  });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatStamp(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${hh}:${mm}`;
}

export function formatClock(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  const ss = String(d.getUTCSeconds()).padStart(2, "0");
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${hh}:${mm}:${ss} UTC`;
}

export function quoteToUsd(quote: string): number {
  if (quote === "USD") return 1;
  if (quote === "JPY") return 1 / instrument("USDJPY").anchor;
  if (quote === "CHF") return 1 / instrument("USDCHF").anchor;
  if (quote === "CAD") return 1 / instrument("USDCAD").anchor;
  if (quote === "GBP") return instrument("GBPUSD").anchor;
  if (quote === "AUD") return instrument("AUDUSD").anchor;
  if (quote === "EUR") return instrument("EURUSD").anchor;
  if (quote === "NZD") return instrument("NZDUSD").anchor;
  return 1;
}

export function pnlUsd(symbol: string, entry: number, exit: number, side: Side, qty: number): number {
  const inst = instrument(symbol);
  const dir = side === "buy" ? 1 : -1;
  const delta = (exit - entry) * dir;
  if (inst.class === "crypto") return delta * qty;
  const units = qty * 100_000;
  if (inst.quote === "USD") return delta * units;
  if (inst.base === "USD") return (delta * units) / (exit || entry || 1);
  return delta * units * quoteToUsd(inst.quote);
}

export function lotStep(symbol: string): number {
  const inst = instrument(symbol);
  if (inst.class === "fx") return 0.01;
  if (inst.anchor >= 1000) return 0.001;
  if (inst.anchor >= 50) return 0.01;
  if (inst.anchor >= 1) return 0.1;
  return 1;
}

export function roundQty(symbol: string, qty: number): number {
  const step = lotStep(symbol);
  const rounded = Math.round(qty / step) * step;
  const places = step < 1 ? Math.ceil(-Math.log10(step)) : 0;
  return Math.max(step, Number(rounded.toFixed(places)));
}

export function sizeQty(symbol: string, equity: number, riskPct: number, entry: number, stop: number): number {
  const risk = equity * riskPct;
  const dist = Math.abs(entry - stop);
  if (dist <= 0 || risk <= 0) return lotStep(symbol);
  const side: Side = entry > stop ? "buy" : "sell";
  const lossPerQty = Math.abs(pnlUsd(symbol, entry, stop, side, 1));
  if (lossPerQty <= 0) return lotStep(symbol);
  return roundQty(symbol, risk / lossPerQty);
}

export function planFrom(snap: Snapshot): Plan | null {
  if (snap.call === "STAND ASIDE") return null;
  const side: Side = snap.call.endsWith("BUY") ? "buy" : "sell";
  const entry = roundPx(snap.symbol, snap.last);
  const atrStop = snap.atr * 1.5;
  const structural = Math.abs(entry - snap.supertrend);
  const swingDist = side === "buy"
    ? (snap.swingLow50 > 0 ? entry - snap.swingLow50 + snap.atr * 0.1 : 0)
    : (snap.swingHigh50 > 0 ? snap.swingHigh50 - entry + snap.atr * 0.1 : 0);
  /* v2.3.109: 50-bar swing stop (research: net -0.4137R -> -0.1241R, gross positive both halves; damage reduction, not proven edge) - replaces structural*0.85 term exactly as tested */
  const dist = swingDist > 0 ? Math.max(atrStop, swingDist) : Math.max(atrStop, structural * 0.85);
  const stop = roundPx(snap.symbol, side === "buy" ? entry - dist : entry + dist);
  const r = Math.abs(entry - stop) || snap.atr;
  const tp: [number, number, number] =
    side === "buy"
      ? [roundPx(snap.symbol, entry + r), roundPx(snap.symbol, entry + 2 * r), roundPx(snap.symbol, entry + 3 * r)]
      : [roundPx(snap.symbol, entry - r), roundPx(snap.symbol, entry - 2 * r), roundPx(snap.symbol, entry - 3 * r)];
  return { side, entry, stop, tp, rMultiple: 3 };
}

export function stepLive(symbol: string, price: number, tick: number): number {
  void tick;
  return livePrice(symbol) ?? price;   /* v2.3.107 Prime port: real live price, never a random walk */
}

export function sessions(ms: number): { name: string; open: boolean }[] {
  const hour = new Date(ms).getUTCHours() + new Date(ms).getUTCMinutes() / 60;
  const inWindow = (start: number, end: number) => hour >= start && hour < end;
  return [
    { name: "Tokyo", open: inWindow(0, 9) },
    { name: "London", open: inWindow(7, 16) },
    { name: "New York", open: inWindow(12, 21) },
  ];
}

export function money(value: number, signed = true): string {
  const abs = Math.abs(value);
  const body = abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!signed) return `$${body}`;
  if (value > 0) return `+$${body}`;
  if (value < 0) return `-$${body}`;
  return `$${body}`;
}

export function pct(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${(value * 100).toFixed(2)}%`;
}

export function qtyLabel(symbol: string, qty: number): string {
  const inst = instrument(symbol);
  const places = inst.class === "fx" ? 2 : lotStep(symbol) >= 1 ? 0 : lotStep(symbol) >= 0.1 ? 1 : lotStep(symbol) >= 0.01 ? 2 : 3;
  const n = qty.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });
  return inst.class === "fx" ? `${n} lots` : `${n} ${inst.base}`;
}
