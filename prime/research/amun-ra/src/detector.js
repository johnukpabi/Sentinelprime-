'use strict';
/* Closed-bar causal pattern detector for offline AMUN-RA research only. */
const { get } = require('./catalog');
const EPS = 1e-12;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const finite = x => Number.isFinite(+x);
function cleanBars(input) {
  if (!Array.isArray(input)) return [];
  const out = [], seen = new Set();
  for (const raw of input) {
    if (!raw || !['t', 'o', 'h', 'l', 'c'].every(k => finite(raw[k]))) continue;
    const b = { t: +raw.t, o: +raw.o, h: +raw.h, l: +raw.l, c: +raw.c, v: finite(raw.v) ? +raw.v : null };
    if (!Number.isInteger(b.t) || b.h < b.l || b.h + EPS < Math.max(b.o, b.c) || b.l - EPS > Math.min(b.o, b.c) || seen.has(b.t)) continue;
    seen.add(b.t); out.push(b);
  }
  return out.sort((a, b) => a.t - b.t);
}
function average(xs) { const v = xs.filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; }
function ema(values, period) {
  const out = Array(values.length).fill(NaN), a = 2 / (period + 1); let cur = NaN;
  for (let i = 0; i < values.length; i++) { if (i < period - 1) continue; if (i === period - 1) cur = average(values.slice(0, period)); else cur = values[i] * a + cur * (1 - a); out[i] = cur; }
  return out;
}
function atr(bars, period = 14) {
  const out = Array(bars.length).fill(NaN); let value = NaN;
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i], p = bars[i - 1], tr = Math.max(b.h - b.l, Math.abs(b.h - p.c), Math.abs(b.l - p.c));
    if (i < period) continue;
    if (i === period) value = average(Array.from({ length: period }, (_, k) => { const j = k + 1, x = bars[j], prev = bars[j - 1]; return Math.max(x.h - x.l, Math.abs(x.h - prev.c), Math.abs(x.l - prev.c)); }));
    else value = (value * (period - 1) + tr) / period;
    out[i] = value;
  }
  return out;
}
function shape(b) {
  const range = Math.max(EPS, b.h - b.l), body = Math.abs(b.c - b.o);
  return { range, body, upper: Math.max(0, b.h - Math.max(b.o, b.c)), lower: Math.max(0, Math.min(b.o, b.c) - b.l), bull: b.c > b.o + EPS, bear: b.c < b.o - EPS, bodyRatio: body / range, closePos: (b.c - b.l) / range, doji: body / range <= .1 };
}
function contextAt(bars, i, ATR, E20) {
  const a = ATR[i], e = E20[i], prior = i >= 6 ? E20[i - 6] : NaN;
  if (!(a > 0) || !finite(e) || !finite(prior)) return { trend: 'unknown', atr: a, slope: NaN, strength: 0 };
  const slope = (e - prior) / a, distance = (bars[i].c - e) / a;
  return { trend: slope > .18 ? 'uptrend' : slope < -.18 ? 'downtrend' : 'range', atr: a, slope, strength: clamp(Math.abs(slope) / 1.1 + Math.abs(distance) / 3, 0, 1) };
}
function hit(id, score, why, context) { const p = get(id); return { patternId: id, patternVersion: p.version, name: p.name, family: p.family, bias: p.bias, conflict: p.conflict, precedence: p.precedence, geometry: clamp(Math.round(score), 1, 99), why, context: context.trend }; }
function rawMatchesAt(bars, i, ATR, E20) {
  if (i < 20) return [];
  const b = bars[i], p = bars[i - 1], q = bars[i - 2], z = shape(b), zp = shape(p), zq = shape(q), ctx = contextAt(bars, i, ATR, E20), A = ctx.atr;
  if (!(A > 0)) return [];
  const out = [], tol = A * .05, rel = x => x / A, down = ctx.trend === 'downtrend', up = ctx.trend === 'uptrend', bonus = ctx.strength * 12;
  if (z.doji && z.range >= A * .45) out.push(hit('doji', 50 + Math.min(22, rel(z.range) * 9) + bonus, 'small body after meaningful range', ctx));
  if (down && z.lower >= Math.max(z.body * 2, z.range * .48) && z.upper <= Math.max(z.body, z.range * .22) && z.closePos >= .52) out.push(hit('hammer', 59 + Math.min(20, rel(z.lower) * 9) + bonus, 'lower rejection after downtrend', ctx));
  if (up && z.upper >= Math.max(z.body * 2, z.range * .48) && z.lower <= Math.max(z.body, z.range * .22) && z.closePos <= .48) out.push(hit('shooting-star', 59 + Math.min(20, rel(z.upper) * 9) + bonus, 'upper rejection after uptrend', ctx));
  if (z.bodyRatio >= .82 && z.range >= A * .7) out.push(hit(z.bull ? 'bullish-marubozu' : 'bearish-marubozu', 60 + Math.min(22, rel(z.range) * 10), 'near-full decisive body', ctx));
  if (zp.bear && z.bull && b.o <= p.c + tol && b.c >= p.o - tol && z.body >= zp.body * .85) out.push(hit('bullish-engulfing', 66 + Math.min(18, rel(z.body) * 9) + (down ? 6 : 0) + bonus, 'bullish body covers prior bearish body', ctx));
  if (zp.bull && z.bear && b.o >= p.c - tol && b.c <= p.o + tol && z.body >= zp.body * .85) out.push(hit('bearish-engulfing', 66 + Math.min(18, rel(z.body) * 9) + (up ? 6 : 0) + bonus, 'bearish body covers prior bullish body', ctx));
  if (down && zp.bear && z.bull && Math.max(b.o, b.c) <= Math.max(p.o, p.c) + tol && Math.min(b.o, b.c) >= Math.min(p.o, p.c) - tol && z.body < zp.body * .72) out.push(hit('bullish-harami', 58 + bonus, 'small bullish body inside prior bearish body', ctx));
  if (up && zp.bull && z.bear && Math.max(b.o, b.c) <= Math.max(p.o, p.c) + tol && Math.min(b.o, b.c) >= Math.min(p.o, p.c) - tol && z.body < zp.body * .72) out.push(hit('bearish-harami', 58 + bonus, 'small bearish body inside prior bullish body', ctx));
  if (b.h <= p.h + tol && b.l >= p.l - tol) out.push(hit('inside-bar', 50 + Math.min(20, rel(p.h - p.l) * 8), 'decision range inside prior range', ctx));
  if (b.h > p.h + tol && b.l < p.l - tol) out.push(hit('outside-bar', 55 + Math.min(20, rel(z.range) * 8), 'decision range exceeds both sides of prior bar', ctx));
  if (down && zp.bear && z.bull && Math.abs(b.l - p.l) <= tol) out.push(hit('tweezer-bottom', 60 + bonus, 'two-bar equal-low rejection', ctx));
  if (up && zp.bull && z.bear && Math.abs(b.h - p.h) <= tol) out.push(hit('tweezer-top', 60 + bonus, 'two-bar equal-high rejection', ctx));
  const qMid = (q.o + q.c) / 2;
  if (down && zq.bear && zq.bodyRatio > .5 && zp.bodyRatio < .34 && z.bull && b.c >= qMid) out.push(hit('morning-star', 67 + bonus, 'bearish impulse, pause, then midpoint recovery', ctx));
  if (up && zq.bull && zq.bodyRatio > .5 && zp.bodyRatio < .34 && z.bear && b.c <= qMid) out.push(hit('evening-star', 67 + bonus, 'bullish impulse, pause, then midpoint reversal', ctx));
  if (up && zq.bull && zp.bull && z.bull && q.c < p.c && p.c < b.c && zq.bodyRatio > .5 && zp.bodyRatio > .5 && z.bodyRatio > .5) out.push(hit('three-white-soldiers', 68 + bonus, 'three strong bullish closes', ctx));
  if (down && zq.bear && zp.bear && z.bear && q.c > p.c && p.c > b.c && zq.bodyRatio > .5 && zp.bodyRatio > .5 && z.bodyRatio > .5) out.push(hit('three-black-crows', 68 + bonus, 'three strong bearish closes', ctx));
  return out.sort((a, b2) => b2.geometry - a.geometry || b2.precedence - a.precedence || a.patternId.localeCompare(b2.patternId));
}
function resolveConflicts(matches) {
  const groups = new Map(); for (const m of matches) { const xs = groups.get(m.conflict) || []; xs.push(m); groups.set(m.conflict, xs); }
  const selected = [], suppressed = [];
  for (const [group, xs] of groups) { const ranked = xs.slice().sort((a, b) => b.geometry - a.geometry || b.precedence - a.precedence || a.patternId.localeCompare(b.patternId)); selected.push(ranked[0]); for (const x of ranked.slice(1)) suppressed.push({ ...x, suppression: `conflict:${group}; selected:${ranked[0].patternId}` }); }
  return { selected: selected.sort((a, b) => a.patternId.localeCompare(b.patternId)), suppressed };
}
function scan(barsInput) {
  const bars = cleanBars(barsInput), A = atr(bars), E = ema(bars.map(x => x.c), 20), events = [];
  for (let i = 20; i < bars.length; i++) { const raw = rawMatchesAt(bars, i, A, E); const resolved = resolveConflicts(raw); events.push({ index: i, decisionAt: bars[i].t, context: contextAt(bars, i, A, E), raw, selected: resolved.selected, suppressed: resolved.suppressed }); }
  return { bars, atr: A, ema20: E, events };
}
module.exports = { cleanBars, atr, ema, contextAt, rawMatchesAt, resolveConflicts, scan };
