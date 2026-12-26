'use strict';
/* SENTINEL PRIME · EYE OF RA — liquidity sweep + FVG detectors (research only).
   Sweep: wick beyond the last CONFIRMED swing extreme by <= 1xATR with the close
   back inside (the trap-and-reverse tell). FVG: 3-candle gap (low[i] > high[i-2])
   with a displacement middle candle (body >= 50% of range, directional); touch =
   first later bar wicking into the zone within 50 bars before invalidation close. */
const { pivots } = require('./pivots');
const Core = require('./core');

const body = (b) => Math.abs(b.c - b.o);
const range = (b) => b.h - b.l;

function detectAll(bars, L = 5) {
  const { hs, ls } = pivots(bars, L);
  const atr = Core.atr(bars, 14);
  const out = [];

  /* ---- sweeps ---- */
  let li = 0, hi = 0, lastLow = null, lastHigh = null;
  for (let i = 0; i < bars.length; i++) {
    while (li < ls.length && ls[li].confirm <= i) { lastLow = ls[li]; li++; }
    while (hi < hs.length && hs[hi].confirm <= i) { lastHigh = hs[hi]; hi++; }
    const a = atr[i];
    if (!Number.isFinite(a) || !(a > 0)) continue;
    if (lastLow && i > lastLow.confirm && bars[i].l < lastLow.price && bars[i].c > lastLow.price && (lastLow.price - bars[i].l) <= a) {
      out.push({ pattern: 'sweepBullish', side: 1, index: i, t: bars[i].t });
    }
    if (lastHigh && i > lastHigh.confirm && bars[i].h > lastHigh.price && bars[i].c < lastHigh.price && (bars[i].h - lastHigh.price) <= a) {
      out.push({ pattern: 'sweepBearish', side: -1, index: i, t: bars[i].t });
    }
  }

  /* ---- FVG formation + first touch ---- */
  let zones = [];
  for (let i = 2; i < bars.length; i++) {
    for (const z of zones) {
      if (z.done || z.touched) continue;
      if (i > z.deadline) { z.done = true; continue; }
      if (z.side > 0) {
        if (bars[i].l <= z.top && bars[i].l >= z.bottom - 1e-9) { out.push({ pattern: 'fvgTouchBullish', side: 1, index: i, t: bars[i].t }); z.touched = true; }
        else if (bars[i].c < z.bottom) z.done = true;
      } else {
        if (bars[i].h >= z.bottom && bars[i].h <= z.top + 1e-9) { out.push({ pattern: 'fvgTouchBearish', side: -1, index: i, t: bars[i].t }); z.touched = true; }
        else if (bars[i].c > z.top) z.done = true;
      }
    }
    if (i % 500 === 0) zones = zones.filter((z) => !z.done);
    const mid = bars[i - 1];
    if (range(mid) > 0 && body(mid) >= 0.5 * range(mid)) {
      if (bars[i].l > bars[i - 2].h && mid.c > mid.o) {
        zones.push({ side: 1, bottom: bars[i - 2].h, top: bars[i].l, touched: false, done: false, deadline: i + 50 });
        out.push({ pattern: 'fvgFormBullish', side: 1, index: i, t: bars[i].t });
      } else if (bars[i].h < bars[i - 2].l && mid.c < mid.o) {
        zones.push({ side: -1, bottom: bars[i].h, top: bars[i - 2].l, touched: false, done: false, deadline: i + 50 });
        out.push({ pattern: 'fvgFormBearish', side: -1, index: i, t: bars[i].t });
      }
    }
  }

  return out.sort((a, b) => a.index - b.index);
}

module.exports = { detectAll };
