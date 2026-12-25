'use strict';
/*
  CANDLE DNA HUNTER · CLASSIFIED
  Research-only candle anatomy and motif discovery core.
  It does not use names as the signal. Every closed candle becomes measurable DNA:
  body, both wicks, close location, range, rejection, sweep, overlap and sequence.
  All functions are causal: no field at index i reads a future candle.
*/

const EPS = 1e-12;
const sign = x => x > 0 ? 1 : x < 0 ? -1 : 0;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

function atr(bars, n = 14) {
  const out = new Array(bars.length).fill(NaN);
  let a = null;
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i], p = bars[i - 1];
    const tr = Math.max(b.h - b.l, Math.abs(b.h - p.c), Math.abs(b.l - p.c));
    a = a == null ? tr : (a * (n - 1) + tr) / n;
    if (i >= n) out[i] = a;
  }
  return out;
}

function ema(values, n) {
  const out = new Array(values.length).fill(NaN), k = 2 / (n + 1);
  let e = null, sum = 0;
  for (let i = 0; i < values.length; i++) {
    if (i < n) {
      sum += values[i];
      if (i === n - 1) e = sum / n;
      else continue;
    } else e = values[i] * k + e * (1 - k);
    out[i] = e;
  }
  return out;
}

function rollingMedian(values, i, n) {
  const v = values.slice(Math.max(0, i - n + 1), i + 1).filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return NaN;
  const m = Math.floor(v.length / 2);
  return v.length & 1 ? v[m] : (v[m - 1] + v[m]) / 2;
}

function band(x, cuts, labels) {
  let i = 0;
  while (i < cuts.length && x > cuts[i]) i++;
  return labels[i] || labels[labels.length - 1];
}

function candleParts(b) {
  const range = Math.max(EPS, b.h - b.l);
  const body = Math.abs(b.c - b.o);
  const upper = Math.max(0, b.h - Math.max(b.o, b.c));
  const lower = Math.max(0, Math.min(b.o, b.c) - b.l);
  const closePos = clamp((b.c - b.l) / range, 0, 1);
  const openPos = clamp((b.o - b.l) / range, 0, 1);
  return { range, body, upper, lower, closePos, openPos, dir: sign(b.c - b.o) };
}

/* Full one-candle DNA. Numeric fields stay available for later continuous-threshold research;
   categorical fields create reproducible motifs without relying on a named-pattern dictionary. */
function candleDNA(bars, i, A, lookback = 20) {
  const b = bars[i], p = bars[i - 1];
  if (!b || !(A > 0)) return null;
  const z = candleParts(b), rangeA = z.range / A, bodyA = z.body / A, upperA = z.upper / A, lowerA = z.lower / A;
  let priorHigh = -Infinity, priorLow = Infinity;
  for (let k = Math.max(0, i - lookback); k < i; k++) {
    priorHigh = Math.max(priorHigh, bars[k].h);
    priorLow = Math.min(priorLow, bars[k].l);
  }
  const sweptHigh = b.h > priorHigh + 0.03 * A;
  const sweptLow = b.l < priorLow - 0.03 * A;
  const reclaimHigh = sweptHigh && b.c < priorHigh;
  const reclaimLow = sweptLow && b.c > priorLow;
  const wickBias = lowerA > upperA * 1.5 ? 1 : upperA > lowerA * 1.5 ? -1 : 0;
  const bodyDir = z.dir > 0 ? 'U' : z.dir < 0 ? 'D' : 'Z';
  const shape = {
    body: band(bodyA, [0.08, 0.25, 0.55, 1.0], ['zero', 'tiny', 'small', 'strong', 'impulse']),
    upper: band(upperA, [0.05, 0.16, 0.42, 0.9], ['none', 'short', 'medium', 'long', 'extreme']),
    lower: band(lowerA, [0.05, 0.16, 0.42, 0.9], ['none', 'short', 'medium', 'long', 'extreme']),
    range: band(rangeA, [0.35, 0.75, 1.3, 2.2], ['quiet', 'normal', 'wide', 'shock', 'climax']),
    close: band(z.closePos, [0.16, 0.36, 0.64, 0.84], ['floor', 'low', 'middle', 'high', 'ceiling']),
    open: band(z.openPos, [0.16, 0.36, 0.64, 0.84], ['floor', 'low', 'middle', 'high', 'ceiling'])
  };
  const rel = !p ? {} : {
    inside: b.h <= p.h && b.l >= p.l,
    outside: b.h > p.h && b.l < p.l,
    bodyEngulfUp: z.dir > 0 && p.c < p.o && b.o <= p.c && b.c >= p.o,
    bodyEngulfDown: z.dir < 0 && p.c > p.o && b.o >= p.c && b.c <= p.o,
    higherHigh: b.h > p.h,
    lowerLow: b.l < p.l,
    closeAbovePrior: b.c > p.h,
    closeBelowPrior: b.c < p.l,
    overlap: Math.max(0, Math.min(b.h, p.h) - Math.max(b.l, p.l)) / Math.max(EPS, Math.min(z.range, candleParts(p).range))
  };
  const sweep = reclaimLow ? 'low-reclaim' : reclaimHigh ? 'high-reclaim' : sweptLow ? 'low-break' : sweptHigh ? 'high-break' : 'none';
  const direction = reclaimLow ? 1 : reclaimHigh ? -1 : wickBias || z.dir;
  const relation = rel.inside ? 'inside' : rel.outside ? 'outside' : rel.bodyEngulfUp ? 'engulf-up' : rel.bodyEngulfDown ? 'engulf-down' : rel.closeAbovePrior ? 'close-through-up' : rel.closeBelowPrior ? 'close-through-down' : 'overlap';
  const wick = wickBias > 0 ? (shape.lower === 'extreme' || shape.lower === 'long' ? 'lower-rejection' : 'lower-lean') : wickBias < 0 ? (shape.upper === 'extreme' || shape.upper === 'long' ? 'upper-rejection' : 'upper-lean') : 'balanced';
  const core = [
    `D:${bodyDir}`, `B:${shape.body}`, `U:${shape.upper}`, `L:${shape.lower}`,
    `C:${shape.close}`, `R:${shape.range}`, `S:${sweep}`, `REL:${relation}`
  ];
  /* A compact family is deliberately less specific than core. It lets the discovery pass
     find a repeated wick/body behaviour before later testing its exact numerical thresholds. */
  const family = [`D:${bodyDir}`, `B:${shape.body}`, `W:${wick}`, `S:${sweep}`, `REL:${relation}`];
  return { i, t: b.t, dir: z.dir, candidateSide: direction, ...z, rangeA, bodyA, upperA, lowerA, wickBias, priorHigh, priorLow, sweptHigh, sweptLow, reclaimHigh, reclaimLow, sweep, shape, rel, relation, wick, core, family };
}

/* Market context is kept separate from candle DNA so research can prove whether a wick motif
   works everywhere or only at a specific trend/range/volatility location. */
function prepareContext(bars, ATR) {
  const closes = bars.map(b => b.c);
  const e20 = ema(closes, 20), e50 = ema(closes, 50), medATR = new Array(bars.length).fill(NaN);
  for (let i = 0; i < bars.length; i++) medATR[i] = rollingMedian(ATR, i, 80);
  return { e20, e50, medATR };
}

function contextDNA(bars, i, ATR, prepared = null) {
  if (i < 55 || !Number.isFinite(ATR[i])) return null;
  const state = prepared || prepareContext(bars, ATR);
  const e20 = state.e20[i], e50 = state.e50[i];
  const A = ATR[i], c = bars[i].c;
  let hi = -Infinity, lo = Infinity;
  for (let k = i - 20; k <= i; k++) { hi = Math.max(hi, bars[k].h); lo = Math.min(lo, bars[k].l); }
  const rangePos = (c - lo) / Math.max(EPS, hi - lo);
  const medA = state.medATR[i];
  const trend = e20 > e50 && c > e20 ? 'up' : e20 < e50 && c < e20 ? 'down' : 'mixed';
  const location = rangePos < .22 ? 'discount' : rangePos > .78 ? 'premium' : 'middle';
  const vol = !Number.isFinite(medA) ? 'normal' : A < .72 * medA ? 'compressed' : A > 1.45 * medA ? 'expanded' : 'normal';
  const move = (c - bars[i - 5].c) / A;
  const drive = move > 1.0 ? 'up-drive' : move < -1.0 ? 'down-drive' : 'balanced';
  return { trend, location, vol, drive, rangePos, moveA: move, e20, e50, tokens: [`T:${trend}`, `LOC:${location}`, `VOL:${vol}`, `DRV:${drive}`] };
}

/* The hunter studies one to four candle motifs. It produces both a compact discovery key and
   a readable explanation of the raw candle/wick story. */
function motifsAt(dna, context, maxBars = 6) {
  if (!dna.length || !dna.at(-1)) return [];
  const out = [], last = dna.length - 1;
  for (let n = 1; n <= maxBars && last - n + 1 >= 0; n++) {
    const seq = dna.slice(last - n + 1).filter(Boolean);
    if (seq.length !== n) continue;
    const path = seq.map(x => x.core.join(',')).join(' > ');
    const familyPath = seq.map(x => x.family.join(',')).join(' > ');
    const first = seq[0], end = seq.at(-1);
    const side = end.candidateSide || end.dir || first.candidateSide || 0;
    if (!side) continue;
    const story = explain(seq, context, side);
    /* Exact DNA is retained for final refinement. Family DNA is the discovery workhorse:
       every candle/wick feature remains present, but recurring behaviour can gather a real sample size. */
    out.push({ key: `EXACT|N${n}|${context.tokens.join('|')}|${path}`, kind: 'exact', n, side, dna: seq, context, story });
    out.push({ key: `FAMILY|N${n}|${context.tokens.join('|')}|${familyPath}`, kind: 'family', n, side, dna: seq, context, story });
    /* A broad family deliberately removes location/trend to prove whether a behaviour travels across regimes. */
    out.push({ key: `BROAD|N${n}|${familyPath}`, kind: 'broad', n, side, dna: seq, context, story, broad: true });
  }
  return out;
}

function explain(seq, context, side) {
  const end = seq.at(-1), parts = [];
  if (end.reclaimLow) parts.push('lower wick swept liquidity and closed back above it');
  else if (end.reclaimHigh) parts.push('upper wick swept liquidity and closed back below it');
  else if (end.wickBias > 0) parts.push('lower wick rejected lower prices');
  else if (end.wickBias < 0) parts.push('upper wick rejected higher prices');
  if (end.rel.bodyEngulfUp) parts.push('body fully engulfed the prior bearish body');
  if (end.rel.bodyEngulfDown) parts.push('body fully engulfed the prior bullish body');
  if (end.rel.inside) parts.push('price compressed inside the prior range');
  if (end.rel.outside) parts.push('price expanded through both sides of the prior range');
  parts.push(`${context.trend} trend · ${context.location} location · ${context.vol} volatility`);
  return `${side > 0 ? 'BUY' : 'SELL'} Candle DNA: ${parts.join(' · ')}`;
}

/* Chart-plan geometry used by later replay/live layers. This is the mandatory locked map:
   entry, fixed invalidation, TP1/TP2/TP3. It does not claim the motif is tradable on its own. */
function chartPlan(bars, i, side, ATR, cost = 0) {
  const b = bars[i], A = ATR[i], look = bars.slice(Math.max(0, i - 4), i + 1);
  const extreme = side > 0 ? Math.min(...look.map(x => x.l)) : Math.max(...look.map(x => x.h));
  const entry = b.c, structural = Math.abs(entry - extreme) + .12 * A;
  if (!(structural > 0)) return null;
  const sl = entry - side * structural;
  const r = Math.abs(entry - sl);
  return { side, entry, sl, tp1: entry + side * (Math.max(.35 * r, cost * 2)), tp2: entry + side * 1.0 * r, tp3: entry + side * 2.0 * r, risk: r };
}

module.exports = { atr, ema, candleParts, candleDNA, prepareContext, contextDNA, motifsAt, chartPlan };
