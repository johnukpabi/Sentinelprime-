'use strict';
/* SENTINEL PRIME · EYE OF RA — ADVANCED-2 detectors (research only).
   Second wave from professional-systems research (2026-12-26):
   - VWAP-reversion extremes: rolling-50 VWAP deviation <= -2 ATR (long) /
     >= +2 ATR (short) with a reversal close through the prior bar's extreme.
   - CVD divergence: cumulative delta from taker-buy volume (2*tb - v per bar,
     Binance spot) vs price pivots — regular divergence only.
   - Ichimoku cloud breakout: close crosses the Kumo (spans computed as
     plotted, causal by construction) with Tenkan/Kijun agreement.
   - Squeeze breakout: Bollinger width < Keltner width (1.5 ATR) was on in the
     prior 10 bars, now released + expanding, close outside the bands.
   - Donchian-20 breakout: close beyond prior-20 extreme with >=40% body.
   All causal (events at the signal bar's close; pivots only via confirm). */
const Core = require('./core');
const PivotsM = require('./pivots');
const Adv = require('./advanced');

const fin = (x) => Number.isFinite(x);
const bodyRatio = (b) => { const r = b.h - b.l; return r > 0 ? Math.abs(b.c - b.o) / r : 0; };
const hasVol = Adv.hasVol;

function swingsAll(bars) {
  const { hs, ls } = PivotsM.pivots(bars, 5);
  return [...hs, ...ls].sort((a, b) => a.idx - b.idx);
}

function bbSeries(bars) {
  const N = bars.length;
  const upper = new Array(N).fill(null), lower = new Array(N).fill(null), width = new Array(N).fill(null);
  const prefS = [0], prefS2 = [0];
  for (let i = 0; i < N; i++) { prefS.push(prefS[i] + bars[i].c); prefS2.push(prefS2[i] + bars[i].c * bars[i].c); }
  for (let i = 19; i < N; i++) {
    const mean = (prefS[i + 1] - prefS[i - 19]) / 20;
    const sd = Math.sqrt(Math.max(0, (prefS2[i + 1] - prefS2[i - 19]) / 20 - mean * mean));
    upper[i] = mean + 2 * sd; lower[i] = mean - 2 * sd; width[i] = 4 * sd;
  }
  return { upper, lower, width };
}

/* ---------- VWAP-reversion extremes ---------- */
function vwapRev(bars, atr) {
  const events = [];
  if (!hasVol(bars)) return events;
  const N = bars.length;
  let sv = 0, svp = 0, lastB = -999, lastS = -999;
  for (let i = 0; i < N; i++) {
    const b = bars[i];
    const v = fin(b.v) ? b.v : 0;
    const tp = (b.h + b.l + b.c) / 3;
    sv += v; svp += v * tp;
    if (i >= 50) {
      const vo = fin(bars[i - 50].v) ? bars[i - 50].v : 0;
      const tpo = (bars[i - 50].h + bars[i - 50].l + bars[i - 50].c) / 3;
      sv -= vo; svp -= vo * tpo;
    }
    if (i < 49 || sv <= 0 || !fin(atr[i]) || atr[i] <= 0 || i < 1) continue;
    const dev = (b.c - svp / sv) / atr[i];
    if (dev <= -2 && b.c > b.o && b.c > bars[i - 1].h && i - lastB > 5) {
      events.push({ pattern: 'vwapRevBullish', index: i, side: 1, family: 'volume' });
      lastB = i;
    } else if (dev >= 2 && b.c < b.o && b.c < bars[i - 1].l && i - lastS > 5) {
      events.push({ pattern: 'vwapRevBearish', index: i, side: -1, family: 'volume' });
      lastS = i;
    }
  }
  return events;
}

/* ---------- CVD regular divergence (taker-buy delta) ---------- */
function cvdDiv(bars) {
  const events = [];
  if (!hasVol(bars)) return events;
  const N = bars.length;
  const cvd = new Array(N).fill(0);
  for (let i = 1; i < N; i++) {
    const b = bars[i];
    let d;
    if (fin(b.tb) && fin(b.v)) d = 2 * b.tb - b.v;
    else d = (b.c > bars[i - 1].c ? 1 : b.c < bars[i - 1].c ? -1 : 0) * (fin(b.v) ? b.v : 0);
    cvd[i] = cvd[i - 1] + d;
  }
  const sw = swingsAll(bars);
  const hs = sw.filter((s) => s.kind === 'H');
  const ls = sw.filter((s) => s.kind === 'L');
  for (let k = 1; k < ls.length; k++) {
    const a = ls[k - 1], b = ls[k];
    if (b.price < a.price && cvd[b.idx] > cvd[a.idx]) {
      events.push({ pattern: 'cvdDivBullish', index: b.confirm, side: 1, family: 'volume' });
    }
  }
  for (let k = 1; k < hs.length; k++) {
    const a = hs[k - 1], b = hs[k];
    if (b.price > a.price && cvd[b.idx] < cvd[a.idx]) {
      events.push({ pattern: 'cvdDivBearish', index: b.confirm, side: -1, family: 'volume' });
    }
  }
  return events.filter((e) => e.index < N);
}

/* ---------- Ichimoku cloud breakout ---------- */
function ichiBreak(bars) {
  const N = bars.length;
  const events = [];
  const midAt = (i, w) => {
    if (i < w - 1) return null;
    let hi = -Infinity, lo = Infinity;
    for (let j = i - w + 1; j <= i; j++) { hi = Math.max(hi, bars[j].h); lo = Math.min(lo, bars[j].l); }
    return (hi + lo) / 2;
  };
  const tenkan = new Array(N).fill(null), kijun = new Array(N).fill(null);
  for (let i = 0; i < N; i++) { tenkan[i] = midAt(i, 9); kijun[i] = midAt(i, 26); }
  let lastB = -999, lastS = -999;
  for (let i = 78; i < N; i++) {
    const j = i - 26;
    if (tenkan[j] == null || kijun[j] == null) continue;
    const spanA = (tenkan[j] + kijun[j]) / 2;
    const spanB = midAt(j, 52);
    if (spanB == null || tenkan[i] == null || kijun[i] == null) continue;
    const top = Math.max(spanA, spanB), bot = Math.min(spanA, spanB);
    if (bars[i].c > top && tenkan[i] >= kijun[i] && i - lastB > 10) {
      events.push({ pattern: 'ichiBreakBullish', index: i, side: 1, family: 'geom' });
      lastB = i;
    } else if (bars[i].c < bot && tenkan[i] <= kijun[i] && i - lastS > 10) {
      events.push({ pattern: 'ichiBreakBearish', index: i, side: -1, family: 'geom' });
      lastS = i;
    }
  }
  return events;
}

/* ---------- squeeze-release breakout ---------- */
function squeezeBreak(bars, atr) {
  const N = bars.length;
  const bb = bbSeries(bars);
  const squeeze = new Array(N).fill(false);
  for (let i = 0; i < N; i++) squeeze[i] = bb.width[i] != null && fin(atr[i]) && atr[i] > 0 && bb.width[i] < 3 * atr[i];
  const events = [];
  for (let i = 20; i < N; i++) {
    let was = false;
    for (let j = i - 10; j < i; j++) if (squeeze[j]) { was = true; break; }
    if (!was || squeeze[i]) continue;
    if (bb.width[i] == null || bb.width[i - 1] == null || bb.width[i] <= bb.width[i - 1]) continue;
    if (bars[i].c > bb.upper[i]) events.push({ pattern: 'squeezeBreakBullish', index: i, side: 1, family: 'volume' });
    else if (bars[i].c < bb.lower[i]) events.push({ pattern: 'squeezeBreakBearish', index: i, side: -1, family: 'volume' });
  }
  return events;
}

/* ---------- Donchian-20 breakout ---------- */
function donchianBreak(bars) {
  const N = bars.length;
  const ph = new Array(N).fill(null), pl = new Array(N).fill(null);
  for (let i = 20; i < N; i++) {
    let hi = -Infinity, lo = Infinity;
    for (let j = i - 20; j < i; j++) { hi = Math.max(hi, bars[j].h); lo = Math.min(lo, bars[j].l); }
    ph[i] = hi; pl[i] = lo;
  }
  const events = [];
  for (let i = 21; i < N; i++) {
    if (ph[i] == null || ph[i - 1] == null) continue;
    if (bars[i].c > ph[i] && bars[i - 1].c <= ph[i - 1] && bodyRatio(bars[i]) >= 0.4) {
      events.push({ pattern: 'donchianBreakBullish', index: i, side: 1, family: 'geom' });
    } else if (bars[i].c < pl[i] && bars[i - 1].c >= pl[i - 1] && bodyRatio(bars[i]) >= 0.4) {
      events.push({ pattern: 'donchianBreakBearish', index: i, side: -1, family: 'geom' });
    }
  }
  return events;
}

function detectAll(bars) {
  const atr = Core.atr(bars, 14);
  const ev = [
    ...vwapRev(bars, atr),
    ...cvdDiv(bars),
    ...ichiBreak(bars),
    ...squeezeBreak(bars, atr),
    ...donchianBreak(bars),
  ];
  return ev.filter((e) => e.index >= 0 && e.index < bars.length).sort((x, y) => x.index - y.index);
}

module.exports = { detectAll, vwapRev, cvdDiv, ichiBreak, squeezeBreak, donchianBreak, bbSeries };
