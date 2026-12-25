'use strict';
/*
  AMUN-RA · SOVEREIGN CANDLE INTELLIGENCE CORE
  Owner-only, read-only candlestick research scanner.

  This module detects repeatable OHLC geometry. A pattern match is never a
  performance claim, a trade instruction, or an execution request. Pattern
  geometry must pass a separate, pre-registered, out-of-sample evidence gate
  before it can be considered for any future alert policy.
*/

const VERSION = '0.1.0';
const EPS = 1e-12;
const FRAME_ORDER = ['M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'];
const FRAME_MS = { M5: 300000, M15: 900000, M30: 1800000, H1: 3600000, H4: 14400000, D1: 86400000, W1: 604800000 };

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const finite = n => Number.isFinite(+n);
const round = (n, d = 2) => { const k = 10 ** d; return Math.round(n * k) / k; };

function cleanBars(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set(), out = [];
  for (const x of input) {
    if (!x || !finite(x.o) || !finite(x.h) || !finite(x.l) || !finite(x.c) || !finite(x.t)) continue;
    const b = { t: +x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: finite(x.v) ? +x.v : 0 };
    if (b.h < b.l || b.h + EPS < Math.max(b.o, b.c) || b.l - EPS > Math.min(b.o, b.c) || seen.has(b.t)) continue;
    seen.add(b.t); out.push(b);
  }
  return out.sort((a, b) => a.t - b.t);
}

function average(values) {
  const xs = values.filter(Number.isFinite);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
}

function ema(values, period) {
  const out = new Array(values.length).fill(NaN), alpha = 2 / (period + 1);
  let cur = NaN;
  for (let i = 0; i < values.length; i++) {
    const x = values[i];
    if (!Number.isFinite(x)) continue;
    if (i < period - 1) continue;
    if (i === period - 1) cur = average(values.slice(0, period));
    else cur = x * alpha + cur * (1 - alpha);
    out[i] = cur;
  }
  return out;
}

function atr(bars, period = 14) {
  const out = new Array(bars.length).fill(NaN);
  let value = NaN;
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i], p = bars[i - 1];
    const tr = Math.max(b.h - b.l, Math.abs(b.h - p.c), Math.abs(b.l - p.c));
    if (i < period) continue;
    if (i === period) value = average(Array.from({ length: period }, (_, k) => {
      const j = k + 1, q = bars[j], prev = bars[j - 1];
      return Math.max(q.h - q.l, Math.abs(q.h - prev.c), Math.abs(q.l - prev.c));
    }));
    else value = (value * (period - 1) + tr) / period;
    out[i] = value;
  }
  return out;
}

function candle(b) {
  const range = Math.max(EPS, b.h - b.l), body = Math.abs(b.c - b.o);
  return {
    range, body,
    upper: Math.max(0, b.h - Math.max(b.o, b.c)),
    lower: Math.max(0, Math.min(b.o, b.c) - b.l),
    bull: b.c > b.o + EPS,
    bear: b.c < b.o - EPS,
    doji: body / range <= 0.1,
    closePos: (b.c - b.l) / range,
    bodyRatio: body / range
  };
}

function environment(bars, i, ATR, E20) {
  const a = ATR[i], e = E20[i], p = i >= 6 ? E20[i - 6] : NaN, c = bars[i] && bars[i].c;
  if (!(a > 0) || !finite(e) || !finite(p) || !finite(c)) return { trend: 'unknown', strength: 0, atr: a || NaN };
  const slope = (e - p) / a, distance = (c - e) / a;
  const strength = clamp(Math.abs(slope) / 1.1 + Math.abs(distance) / 3, 0, 1);
  return { trend: slope > 0.18 ? 'uptrend' : slope < -0.18 ? 'downtrend' : 'range', strength, atr: a, slope: round(slope, 3) };
}

function result(spec, quality, detail) {
  return { ...spec, geometry: clamp(Math.round(quality), 1, 99), ...detail };
}

function detectAt(bars, i, ATR, E20) {
  if (i < 3 || !bars[i]) return [];
  const b = bars[i], p = bars[i - 1], q = bars[i - 2], z = candle(b), zp = candle(p), zq = candle(q);
  const env = environment(bars, i, ATR, E20), A = env.atr;
  if (!(A > 0)) return [];
  const out = [], rel = n => n / Math.max(A, EPS);
  const down = env.trend === 'downtrend', up = env.trend === 'uptrend';
  const context = env.strength * 15;
  const tag = (name, family, bias, base, why) => out.push(result({ name, family, bias }, base + context, { why, context: env.trend }));

  // Single-candle geometry. Context decides whether a shape is a reversal,
  // continuation, or merely an observation.
  if (z.doji && z.range >= A * 0.45) tag('Doji', 'indecision', 'neutral', 55 + Math.min(18, rel(z.range) * 8), 'small real body after a meaningful range');
  if (z.lower >= Math.max(z.body * 2, z.range * 0.48) && z.upper <= Math.max(z.body, z.range * 0.22) && z.closePos >= 0.52) {
    tag(down ? 'Hammer' : 'Lower-wick rejection', 'reversal', 'bullish', 60 + Math.min(20, rel(z.lower) * 10) + (down ? 8 : 0), 'long lower rejection wick with a high close');
  }
  if (z.upper >= Math.max(z.body * 2, z.range * 0.48) && z.lower <= Math.max(z.body, z.range * 0.22) && z.closePos <= 0.48) {
    tag(up ? 'Shooting star' : 'Upper-wick rejection', 'reversal', 'bearish', 60 + Math.min(20, rel(z.upper) * 10) + (up ? 8 : 0), 'long upper rejection wick with a low close');
  }
  if (z.bodyRatio >= 0.82 && z.range >= A * 0.7) tag(z.bull ? 'Bullish marubozu' : 'Bearish marubozu', 'continuation', z.bull ? 'bullish' : 'bearish', 62 + Math.min(20, rel(z.range) * 10), 'near-full body closes decisively');

  // Two-candle geometry. Tolerances are volatility-relative rather than tied
  // to a particular decimal format, so FX, crypto, metals and indices behave alike.
  const tol = A * 0.05;
  if (zp.bear && z.bull && b.o <= p.c + tol && b.c >= p.o - tol && z.body >= zp.body * 0.85) {
    tag('Bullish engulfing', 'reversal', 'bullish', 68 + Math.min(16, rel(z.body) * 8) + (down ? 6 : 0), 'bullish body engulfs the prior bearish body');
  }
  if (zp.bull && z.bear && b.o >= p.c - tol && b.c <= p.o + tol && z.body >= zp.body * 0.85) {
    tag('Bearish engulfing', 'reversal', 'bearish', 68 + Math.min(16, rel(z.body) * 8) + (up ? 6 : 0), 'bearish body engulfs the prior bullish body');
  }
  if (zp.bear && z.bull && Math.max(b.o, b.c) <= Math.max(p.o, p.c) + tol && Math.min(b.o, b.c) >= Math.min(p.o, p.c) - tol && z.body < zp.body * 0.72) {
    tag('Bullish harami', 'reversal', 'bullish', 61 + (down ? 9 : 0), 'small bullish body is contained by the prior bearish body');
  }
  if (zp.bull && z.bear && Math.max(b.o, b.c) <= Math.max(p.o, p.c) + tol && Math.min(b.o, b.c) >= Math.min(p.o, p.c) - tol && z.body < zp.body * 0.72) {
    tag('Bearish harami', 'reversal', 'bearish', 61 + (up ? 9 : 0), 'small bearish body is contained by the prior bullish body');
  }
  if (b.h <= p.h + tol && b.l >= p.l - tol) tag('Inside bar', 'compression', 'neutral', 52 + Math.min(18, rel(p.h - p.l) * 8), 'current range is contained by the prior range');
  if (b.h > p.h + tol && b.l < p.l - tol) tag('Outside bar', 'expansion', z.bull ? 'bullish' : z.bear ? 'bearish' : 'neutral', 57 + Math.min(16, rel(z.range) * 7), 'current range exceeds both sides of the prior range');
  if (Math.abs(b.l - p.l) <= tol && z.bull && zp.bear) tag('Tweezer bottom', 'reversal', 'bullish', 63 + (down ? 8 : 0), 'two candles reject approximately the same low');
  if (Math.abs(b.h - p.h) <= tol && z.bear && zp.bull) tag('Tweezer top', 'reversal', 'bearish', 63 + (up ? 8 : 0), 'two candles reject approximately the same high');

  // Three-candle structures.
  const qMid = (q.o + q.c) / 2;
  if (zq.bear && zq.bodyRatio > 0.5 && zp.bodyRatio < 0.34 && z.bull && b.c >= qMid) {
    tag('Morning star', 'reversal', 'bullish', 70 + (down ? 8 : 0), 'bearish impulse, pause, then recovery beyond the first body midpoint');
  }
  if (zq.bull && zq.bodyRatio > 0.5 && zp.bodyRatio < 0.34 && z.bear && b.c <= qMid) {
    tag('Evening star', 'reversal', 'bearish', 70 + (up ? 8 : 0), 'bullish impulse, pause, then reversal beyond the first body midpoint');
  }
  if (zq.bull && zp.bull && z.bull && q.c < p.c && p.c < b.c && q.bodyRatio > 0.5 && zp.bodyRatio > 0.5 && z.bodyRatio > 0.5) {
    tag('Three white soldiers', 'continuation', 'bullish', 72 + (up ? 6 : 0), 'three consecutive strong bullish closes');
  }
  if (zq.bear && zp.bear && z.bear && q.c > p.c && p.c > b.c && q.bodyRatio > 0.5 && zp.bodyRatio > 0.5 && z.bodyRatio > 0.5) {
    tag('Three black crows', 'continuation', 'bearish', 72 + (down ? 6 : 0), 'three consecutive strong bearish closes');
  }
  return out.sort((a, b2) => b2.geometry - a.geometry || a.name.localeCompare(b2.name));
}

function closedOnly(bars, frame, now) {
  const width = FRAME_MS[frame] || 0;
  if (!width) return bars;
  return bars.filter(b => b.t + width <= now);
}

function scanSeries(bars, { frame = 'H1', now = Date.now() } = {}) {
  const clean = closedOnly(cleanBars(bars), frame, now);
  if (clean.length < 60) return { frame, bars: clean.length, state: 'warming', matches: [] };
  const tail = clean.slice(-180), A = atr(tail, 14), E20 = ema(tail.map(b => b.c), 20), i = tail.length - 1;
  const env = environment(tail, i, A, E20);
  return { frame, bars: clean.length, at: tail[i].t, state: env.trend === 'unknown' ? 'warming' : 'ready', trend: env.trend, matches: detectAt(tail, i, A, E20) };
}

const CATALOG = [
  ['Doji', 'Indecision'], ['Hammer / lower-wick rejection', 'Reversal'], ['Shooting star / upper-wick rejection', 'Reversal'],
  ['Marubozu', 'Continuation'], ['Engulfing', 'Reversal'], ['Harami', 'Reversal'], ['Inside / outside bar', 'Compression / expansion'],
  ['Tweezer top / bottom', 'Reversal'], ['Morning / evening star', 'Reversal'], ['Three soldiers / crows', 'Continuation']
].map(([name, family]) => ({ name, family }));

function evidenceGate() {
  return {
    status: 'NOT ELIGIBLE',
    label: 'Observation and validation required',
    rules: [
      'No pattern becomes an alert from geometry alone.',
      'A candidate must be tested on a pre-registered outcome definition with spread, fees and slippage.',
      'In-sample, walk-forward and untouched out-of-sample results must remain separate.',
      'Coverage must span instruments, volatility regimes and timeframes; a high win rate alone is insufficient.',
      'No automated order placement is connected to this research module.'
    ]
  };
}

function create({ markets, seriesFor, now = () => Date.now() } = {}) {
  if (typeof markets !== 'function' || typeof seriesFor !== 'function') throw new Error('Candle Atlas needs market and candle adapters');
  function ownerView({ scope = 'all' } = {}) {
    const at = now(), universe = (markets() || []).filter(m => m && m.sym);
    const allowed = new Set(['all', 'forex', 'crypto', 'metals', 'energy', 'indices', 'stocks', 'synthetic']);
    scope = allowed.has(scope) ? scope : 'all';
    const selected = scope === 'all' ? universe : universe.filter(m => m.cls === scope);
    const coverage = Object.fromEntries(FRAME_ORDER.map(tf => [tf, { ready: 0, warming: 0, unavailable: 0, bars: 0 }]));
    const candidates = [];
    for (const m of selected) for (const frame of FRAME_ORDER) {
      let bars = null;
      try { bars = seriesFor(m, frame, at); } catch (_) { bars = null; }
      const one = scanSeries(bars, { frame, now: at }), c = coverage[frame];
      c.bars += one.bars || 0;
      if (one.state === 'ready') c.ready++;
      else if (one.state === 'warming') c.warming++;
      else c.unavailable++;
      for (const hit of one.matches) candidates.push({
        sym: String(m.sym), instrument: String(m.name || m.sym), assetClass: String(m.cls || 'other'), frame,
        at: one.at, bars: one.bars, trend: one.trend, ...hit
      });
    }
    candidates.sort((a, b) => b.geometry - a.geometry || String(b.at).localeCompare(String(a.at)) || a.sym.localeCompare(b.sym));
    return {
      version: VERSION, generatedAt: at, ownerOnly: true, mode: 'READ-ONLY RESEARCH',
      universe: { selected: selected.length, total: universe.length, scope, frames: FRAME_ORDER, adapter: 'Sentinel in-memory OHLC adapter' },
      coverage, candidates: candidates.slice(0, 160), catalog: CATALOG, gate: evidenceGate(),
      disclosure: 'Geometry score measures how closely the latest completed candles fit a structural definition. It is not a win probability, forecast, recommendation or guarantee.'
    };
  }
  return { ownerView, scanSeries, cleanBars, catalog: () => CATALOG.slice(), version: VERSION };
}

module.exports = { create, scanSeries, cleanBars, detectAt, evidenceGate, FRAME_ORDER, FRAME_MS, VERSION };
