'use strict';
/* SENTINEL PRIME · EYE OF RA — harmonic XABCD detectors (research only).
   Causal: the event index is the D-pivot CONFIRMATION bar (D.idx + L), the first
   moment the full XABCD geometry is known. Ratios predeclared (Bulkowski-style):
   Gartley B.618 D.786 · Bat B.382-.50 D.886 · Butterfly B.786 D1.272 ·
   Crab B.382-.618 D1.618, with fixed tolerances. One event per D pivot. */
const { pivots } = require('./pivots');

function altSeq(bars, L = 5) {
  const { hs, ls } = pivots(bars, L);
  const all = [...hs, ...ls].sort((a, b) => a.idx - b.idx);
  const seq = [];
  for (const p of all) {
    const last = seq[seq.length - 1];
    if (last && last.kind === p.kind) {
      if ((p.kind === 'H' && p.price > last.price) || (p.kind === 'L' && p.price < last.price)) seq[seq.length - 1] = p;
    } else seq.push(p);
  }
  return seq;
}

const inRng = (v, a, b, t = 0) => v >= a - t && v <= b + t;

/* bullish geometry prices (negate all prices for bearish): X low, A high, B low, C high, D low */
function classifyBull(X, A, B, C, D) {
  const XA = A - X, AB = A - B;
  if (!(XA > 0 && AB > 0)) return null;
  const ab = (A - B) / XA;          // AB retracement of XA
  const bc = (C - B) / AB;          // BC extension of AB
  const ad = (A - D) / XA;          // AD retracement of XA
  if (inRng(ab, 0.382, 0.618, 0.05) && inRng(bc, 2.24, 3.618, 0.15) && Math.abs(ad - 1.618) <= 0.08) return 'crab';
  if (Math.abs(ab - 0.786) <= 0.05 && inRng(bc, 1.272, 1.618, 0.08) && Math.abs(ad - 1.272) <= 0.06) return 'butterfly';
  if (inRng(ab, 0.382, 0.5, 0.04) && inRng(bc, 1.618, 2.618, 0.1) && Math.abs(ad - 0.886) <= 0.04) return 'bat';
  if (Math.abs(ab - 0.618) <= 0.05 && inRng(bc, 1.272, 1.618, 0.08) && Math.abs(ad - 0.786) <= 0.05) return 'gartley';
  return null;
}

function detectAll(bars, L = 5) {
  const seq = altSeq(bars, L);
  const out = [];
  let lastD = -1;
  for (let i = 4; i < seq.length; i++) {
    const w = seq.slice(i - 4, i + 1);
    const bull = w[0].kind === 'L';
    if (bull !== (w[4].kind === 'L')) continue;
    const P = bull ? w.map((p) => p.price) : w.map((p) => -p.price);
    const name = classifyBull(P[0], P[1], P[2], P[3], P[4]);
    if (name && w[4].idx > lastD) {
      out.push({
        pattern: name + (bull ? 'Bullish' : 'Bearish'),
        side: bull ? 1 : -1,
        index: w[4].confirm,
        dIdx: w[4].idx,
        t: bars[w[4].confirm] ? bars[w[4].confirm].t : null,
      });
      lastD = w[4].idx;
    }
  }
  return out;
}

module.exports = { detectAll, altSeq, classifyBull };
