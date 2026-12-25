// Candlestick pattern library (shared by research + live app). Bars: {o,h,l,c}. Uses ONLY bars up to index j (closed).
// Returns [{k:'key', name, dir:+1 bull / -1 bear / 0 neutral}] for the pattern(s) completed at bar j.
'use strict';
function patternsAt(b, j, A) {
  if (j < 6 || !(A > 0)) return [];
  const P = [], c = b[j], p = b[j - 1], q = b[j - 2];
  const body = x => Math.abs(x.c - x.o), rng = x => (x.h - x.l) || 1e-12, up = x => x.c > x.o, dn = x => x.c < x.o;
  const uw = x => x.h - Math.max(x.o, x.c), lw = x => Math.min(x.o, x.c) - x.l, mid = x => (x.o + x.c) / 2;
  const isDoji = x => body(x) <= 0.1 * rng(x);
  const moveIn = (j - 6 >= 0) ? (b[j - 1].c - b[j - 6].c) / A : 0;   // 5-candle move BEFORE the pattern
  const afterDn = moveIn <= -1, afterUp = moveIn >= 1;
  const add = (k, name, dir) => P.push({ k, name, dir });
  const R = rng(c), Bd = body(c);
  // ── single candle
  if (isDoji(c)) {
    if (uw(c) <= 0.1 * R && lw(c) >= 0.6 * R) add('dragonfly', 'Dragonfly doji', afterDn ? 1 : 0);
    else if (lw(c) <= 0.1 * R && uw(c) >= 0.6 * R) add('gravestone', 'Gravestone doji', afterUp ? -1 : 0);
    else if (uw(c) >= 0.3 * R && lw(c) >= 0.3 * R && R >= 0.8 * A) add('longleg', 'Long-legged doji', 0);
    else add('doji', 'Doji', 0);
  }
  if (Bd > 0.1 * R && Bd <= 0.35 * R && lw(c) >= 2 * Bd && uw(c) <= 0.15 * R) { if (afterDn) add('hammer', 'Hammer', 1); else if (afterUp) add('hangman', 'Hanging man', -1); }
  if (Bd > 0.1 * R && Bd <= 0.35 * R && uw(c) >= 2 * Bd && lw(c) <= 0.15 * R) { if (afterUp) add('shootstar', 'Shooting star', -1); else if (afterDn) add('invhammer', 'Inverted hammer', 1); }
  if (Bd > 0.1 * R && Bd <= 0.3 * R && uw(c) > Bd && lw(c) > Bd && !isDoji(c)) add('spin', 'Spinning top', 0);
  if (Bd >= 0.9 * R && Bd >= 0.7 * A) add(up(c) ? 'marubozuB' : 'marubozuS', up(c) ? 'Bullish marubozu' : 'Bearish marubozu', up(c) ? 1 : -1);
  if (up(c) && lw(c) <= 0.05 * R && Bd >= 0.6 * R && Bd >= 0.6 * A && afterDn) add('beltB', 'Bullish belt hold', 1);
  if (dn(c) && uw(c) <= 0.05 * R && Bd >= 0.6 * R && Bd >= 0.6 * A && afterUp) add('beltS', 'Bearish belt hold', -1);
  if (Bd >= 1.5 * A) add(up(c) ? 'wideB' : 'wideS', up(c) ? 'Wide-range bull candle' : 'Wide-range bear candle', up(c) ? 1 : -1);
  if (lw(c) >= 0.66 * R && R >= 0.8 * A) add('pinB', 'Bullish pin bar', 1);
  if (uw(c) >= 0.66 * R && R >= 0.8 * A) add('pinS', 'Bearish pin bar', -1);
  { let nr = true; for (let k = j - 6; k < j; k++) if (rng(b[k]) <= R) { nr = false; break; } if (nr) add('nr7', 'NR7 (narrowest of 7)', 0); }
  // ── two candles
  if (c.h <= p.h && c.l >= p.l) add('inside', 'Inside bar', 0);
  if (c.h > p.h && c.l < p.l) add('outside', 'Outside bar', 0);
  if (up(c) && dn(p) && c.o <= p.c && c.c >= p.o && Bd > body(p) && afterDn) add('engB', 'Bullish engulfing', 1);
  if (dn(c) && up(p) && c.o >= p.c && c.c <= p.o && Bd > body(p) && afterUp) add('engS', 'Bearish engulfing', -1);
  if (dn(p) && body(p) >= 0.6 * A && Math.max(c.o, c.c) < p.o && Math.min(c.o, c.c) > p.c && afterDn) add(isDoji(c) ? 'hcrossB' : 'haramiB', isDoji(c) ? 'Bullish harami cross' : 'Bullish harami', 1);
  if (up(p) && body(p) >= 0.6 * A && Math.max(c.o, c.c) < p.c && Math.min(c.o, c.c) > p.o && afterUp) add(isDoji(c) ? 'hcrossS' : 'haramiS', isDoji(c) ? 'Bearish harami cross' : 'Bearish harami', -1);
  if (dn(p) && body(p) >= 0.6 * A && up(c) && c.o <= p.c && c.c > mid(p) && c.c < p.o && afterDn) add('pierce', 'Piercing line', 1);
  if (up(p) && body(p) >= 0.6 * A && dn(c) && c.o >= p.c && c.c < mid(p) && c.c > p.o && afterUp) add('darkcloud', 'Dark cloud cover', -1);
  if (Math.abs(c.l - p.l) <= 0.05 * A && dn(p) && up(c) && afterDn) add('tweezB', 'Tweezer bottom', 1);
  if (Math.abs(c.h - p.h) <= 0.05 * A && up(p) && dn(c) && afterUp) add('tweezS', 'Tweezer top', -1);
  if (dn(p) && up(c) && c.o >= p.o && Bd >= 0.5 * A) add('kickB', 'Bullish kicker', 1);
  if (up(p) && dn(c) && c.o <= p.o && Bd >= 0.5 * A) add('kickS', 'Bearish kicker', -1);
  // ── three candles
  const small = x => body(x) <= 0.3 * A;
  if (dn(q) && body(q) >= 0.6 * A && small(p) && up(c) && c.c > mid(q) && afterDn) add(isDoji(p) ? 'mdstar' : 'mstar', isDoji(p) ? 'Morning doji star' : 'Morning star', 1);
  if (up(q) && body(q) >= 0.6 * A && small(p) && dn(c) && c.c < mid(q) && afterUp) add(isDoji(p) ? 'edstar' : 'estar', isDoji(p) ? 'Evening doji star' : 'Evening star', -1);
  if (dn(q) && isDoji(p) && p.h < q.l && p.h < c.l && up(c)) add('babyB', 'Bullish abandoned baby', 1);
  if (up(q) && isDoji(p) && p.l > q.h && p.l > c.h && dn(c)) add('babyS', 'Bearish abandoned baby', -1);
  if (up(q) && up(p) && up(c) && p.c > q.c && c.c > p.c && p.o > q.o && c.o > p.o && [q, p, c].every(x => body(x) >= 0.5 * rng(x) && body(x) >= 0.4 * A)) add('soldiers', 'Three white soldiers', 1);
  if (dn(q) && dn(p) && dn(c) && p.c < q.c && c.c < p.c && p.o < q.o && c.o < p.o && [q, p, c].every(x => body(x) >= 0.5 * rng(x) && body(x) >= 0.4 * A)) add('crows', 'Three black crows', -1);
  if (dn(q) && body(q) >= 0.6 * A && Math.max(p.o, p.c) < q.o && Math.min(p.o, p.c) > q.c && up(c) && c.c > q.o) add('3inUp', 'Three inside up', 1);
  if (up(q) && body(q) >= 0.6 * A && Math.max(p.o, p.c) < q.c && Math.min(p.o, p.c) > q.o && dn(c) && c.c < q.o) add('3inDn', 'Three inside down', -1);
  if (dn(q) && up(p) && p.o <= q.c && p.c >= q.o && up(c) && c.c > p.c) add('3outUp', 'Three outside up', 1);
  if (up(q) && dn(p) && p.o >= q.c && p.c <= q.o && dn(c) && c.c < p.c) add('3outDn', 'Three outside down', -1);
  { const s3 = b[j - 3]; if (dn(s3) && dn(q) && dn(p) && q.c < s3.c && p.c < q.c && up(c) && c.o <= p.c && c.c >= s3.o) add('strikeB', 'Bullish three-line strike', 1);
    if (up(s3) && up(q) && up(p) && q.c > s3.c && p.c > q.c && dn(c) && c.o >= p.c && c.c <= s3.o) add('strikeS', 'Bearish three-line strike', -1); }
  // ── five candles: rising / falling three methods
  { const f = b[j - 4], m = [b[j - 3], b[j - 2], b[j - 1]];
    if (up(f) && body(f) >= 0.8 * A && m.every(x => x.h <= f.h && x.l >= f.l && body(x) <= 0.5 * body(f)) && up(c) && c.c > f.h && Bd >= 0.6 * A) add('rise3', 'Rising three methods', 1);
    if (dn(f) && body(f) >= 0.8 * A && m.every(x => x.h <= f.h && x.l >= f.l && body(x) <= 0.5 * body(f)) && dn(c) && c.c < f.l && Bd >= 0.6 * A) add('fall3', 'Falling three methods', -1); }
  return P;
}
module.exports = { patternsAt };
