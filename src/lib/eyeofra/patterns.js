'use strict';
/* SENTINEL PRIME · EYE OF RA — named candlestick pattern detectors (research only).
   Causal geometric detectors on closed bars. Context matters (research consensus):
   hammer-after-decline / shooting-star-after-rise etc. are judged against the prior
   4-bar close trend unless {requireContext:false}. Patterns are annotations and
   backtest subjects — they never create live signals by themselves (gate policy). */

const body = (b) => Math.abs(b.c - b.o);
const range = (b) => b.h - b.l;
const upWick = (b) => b.h - Math.max(b.o, b.c);
const loWick = (b) => Math.min(b.o, b.c) - b.l;
const bull = (b) => b.c > b.o;
const bear = (b) => b.c < b.o;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function priorTrend(bars, i) {
  if (i < 4) return 0;
  const d = bars[i - 1].c - bars[i - 4].c;
  return d > 0 ? 1 : d < 0 ? -1 : 0;
}

/* Returns every named pattern detected AT bar i (closed bar). side: +1 buy / -1 sell. */
function detectAt(bars, i, { requireContext = true } = {}) {
  const out = [];
  if (i < 0 || i >= bars.length) return out;
  const b = bars[i];
  const rng = range(b);
  if (!(rng > 0)) return out;
  const bd = body(b);
  const trend = priorTrend(bars, i);
  const afterDn = !requireContext || trend < 0;
  const afterUp = !requireContext || trend > 0;
  const push = (pattern, side, strength) => out.push({
    pattern, side, strength: +clamp01(strength).toFixed(3), index: i, t: b.t,
  });

  // ---- single-bar reversal shapes (context decides name/side) ----
  const hammerShape = bd > 0 && loWick(b) >= 2 * bd && (upWick(b) <= 0.6 * bd || upWick(b) <= 0.15 * rng);
  const starShape = bd > 0 && upWick(b) >= 2 * bd && (loWick(b) <= 0.6 * bd || loWick(b) <= 0.15 * rng);
  if (hammerShape && afterUp && requireContext) push('hangingMan', -1, loWick(b) / rng);
  else if (hammerShape && afterDn) push('hammer', 1, loWick(b) / rng);
  if (starShape && afterUp) push('shootingStar', -1, upWick(b) / rng);
  else if (starShape && afterDn) push('invertedHammer', 1, upWick(b) / rng);

  // ---- doji family ----
  if (bd <= 0.12 * rng) {
    if (loWick(b) >= 0.6 * rng && upWick(b) <= 0.15 * rng && afterDn) push('dragonflyDoji', 1, 0.7);
    if (upWick(b) >= 0.6 * rng && loWick(b) <= 0.15 * rng && afterUp) push('gravestoneDoji', -1, 0.7);
    if (loWick(b) >= 0.3 * rng && upWick(b) >= 0.3 * rng) push('longLeggedDoji', trend < 0 ? 1 : trend > 0 ? -1 : 1, 0.4);
  }

  // ---- marubozu momentum continuation ----
  if (bd >= 0.9 * rng) {
    if (bull(b) && i >= 1 && b.c > bars[i - 1].c) push('marubozuBullish', 1, 0.8);
    if (bear(b) && i >= 1 && b.c < bars[i - 1].c) push('marubozuBearish', -1, 0.8);
  }

  if (i >= 1) {
    const p = bars[i - 1];
    const pBodyHi = Math.max(p.o, p.c), pBodyLo = Math.min(p.o, p.c);
    const cBodyHi = Math.max(b.o, b.c), cBodyLo = Math.min(b.o, b.c);
    // ---- engulfing ----
    if (bear(p) && bull(b) && cBodyLo <= pBodyLo && cBodyHi >= pBodyHi) {
      push('bullishEngulfing', 1, 0.5 + 0.5 * clamp01((bd - body(p)) / (body(p) || 1)));
    }
    if (bull(p) && bear(b) && cBodyLo <= pBodyLo && cBodyHi >= pBodyHi) {
      push('bearishEngulfing', -1, 0.5 + 0.5 * clamp01((bd - body(p)) / (body(p) || 1)));
    }
    // ---- harami (inside body) ----
    if (bear(p) && bull(b) && cBodyLo >= pBodyLo && cBodyHi <= pBodyHi && body(p) > bd) push('bullishHarami', 1, 0.55);
    if (bull(p) && bear(b) && cBodyLo >= pBodyLo && cBodyHi <= pBodyHi && body(p) > bd) push('bearishHarami', -1, 0.55);
    // ---- piercing line / dark cloud cover ----
    if (bear(p) && bull(b)) {
      const mid = (p.o + p.c) / 2;
      if (b.o <= p.c && b.c > mid && b.c < p.o) push('piercingLine', 1, clamp01((b.c - mid) / (body(p) || 1)));
    }
    if (bull(p) && bear(b)) {
      const mid = (p.o + p.c) / 2;
      if (b.o >= p.c && b.c < mid && b.c > p.o) push('darkCloudCover', -1, clamp01((mid - b.c) / (body(p) || 1)));
    }
    // ---- tweezers ----
    const tol = 0.05 * (rng + range(p)) / 2;
    if (Math.abs(b.l - p.l) <= tol && bull(b) && b.c > p.c && afterDn) push('tweezersBottom', 1, 0.6);
    if (Math.abs(b.h - p.h) <= tol && bear(b) && b.c < p.c && afterUp) push('tweezersTop', -1, 0.6);
  }

  if (i >= 2) {
    const b1 = bars[i - 2], b2 = bars[i - 1];
    // ---- morning / evening star ----
    if (bear(b1) && bull(b) && body(b2) <= 0.5 * body(b1) && range(b2) <= 0.8 * range(b1) && b.c > (b1.o + b1.c) / 2) {
      push('morningStar', 1, 0.65);
    }
    if (bull(b1) && bear(b) && body(b2) <= 0.5 * body(b1) && range(b2) <= 0.8 * range(b1) && b.c < (b1.o + b1.c) / 2) {
      push('eveningStar', -1, 0.65);
    }
    // ---- three white soldiers / black crows ----
    if (bull(b1) && bull(b2) && bull(b) && b2.c > b1.c && b.c > b2.c
      && b2.c >= b2.o + 0.6 * range(b2) && b.c >= b.o + 0.6 * range(b)
      && b1.c >= b1.o + 0.5 * range(b1)) push('threeWhiteSoldiers', 1, 0.75);
    if (bear(b1) && bear(b2) && bear(b) && b2.c < b1.c && b.c < b2.c
      && b2.c <= b2.o - 0.6 * range(b2) && b.c <= b.o - 0.6 * range(b)
      && b1.c <= b1.o - 0.5 * range(b1)) push('threeBlackCrows', -1, 0.75);
  }

  return out;
}

function detectAll(bars, opts = {}) {
  const out = [];
  for (let i = 0; i < bars.length; i++) out.push(...detectAt(bars, i, opts));
  return out;
}

const PATTERNS = [
  'hammer', 'invertedHammer', 'hangingMan', 'shootingStar',
  'bullishEngulfing', 'bearishEngulfing', 'bullishHarami', 'bearishHarami',
  'piercingLine', 'darkCloudCover', 'morningStar', 'eveningStar',
  'threeWhiteSoldiers', 'threeBlackCrows',
  'dragonflyDoji', 'gravestoneDoji', 'longLeggedDoji',
  'marubozuBullish', 'marubozuBearish', 'tweezersBottom', 'tweezersTop',
];

module.exports = { detectAt, detectAll, priorTrend, PATTERNS };
