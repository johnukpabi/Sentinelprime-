/* 🎯 SNIPER X 90 — ported VERBATIM from Sentinel FX Prime v2.0.23 (td/sniper.js: detect, atrA, swingIdx, P) for Sentinel Atlas v1.3.
   4H: liquidity sweep (≥0.2 ATR past a swing) → displacement + FVG → order block ∩ FVG limit, discount/premium, real opposite-liquidity target.
   X90 plan: stop 3× the structural stop · ½ off at +0.3× structural risk (= +0.1R) · then the stop → entry +0.15× (= +0.05R) · rest to the target.
   Gate: ADX 14 > 22 on the signal candle (Prime research/x4/sn.js). Paper only in Atlas. */
'use strict';
const H = 3600e3, H4 = 4 * H;
const P = { body: 0.8, gap: 0.1, slBuf: 0.1, minRR: 2, wait: 12, pdN: 60, K: 3, look: 8, swAge: 72, tpLook: 240, part: 0.5, partAt: 1, lock: 0.2, maxOpen: 3, maxCcy: 2, minDepth: 0.2, slx: 3, q1: 0.3, qLock: 0.15 };   // v2.0.2 X90: depth + slx/q1/qLock (× structural risk)
const CCY = s => /^XA/.test(s) ? [s.slice(0, 3), 'USD'] : /OIL/.test(s) ? ['OIL', 'USD'] : [s.slice(0, 3), s.slice(3, 6)];
const BAND = { 5: -0.75, 10: -1.16, 15: -1.17, 20: -1.13, 25: -1.24, 30: -1.18, 40: -1.04, 50: -0.81, 60: -0.77, 80: -0.26, 100: 0.26 };   // X90 research p5 of the total R after n trades (x90.js, 10,000 runs)
const MED = { 5: 0.33, 10: 0.65, 15: 0.96, 20: 1.07, 25: 1.33, 30: 1.61, 40: 1.96, 50: 2.5, 60: 2.92, 80: 3.91, 100: 4.93 };
const bandAt = (n, T) => { const ks = Object.keys(T).map(Number).sort((a, b) => a - b); let k = ks[0]; for (const x of ks) if (x <= n) k = x; return T[k]; };

function atrA(b, p = 14) { const o = new Array(b.length).fill(NaN); let a = null; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * (p - 1) + tr) / p; o[i] = a; } return o; }
function swingIdx(b, upto, K) { const H_ = [], L_ = []; for (let c = K + 1; c <= upto - K; c++) { let hi = true, lo = true; for (let j = c - K; j <= c + K; j++) { if (b[j].h > b[c].h) hi = false; if (b[j].l < b[c].l) lo = false; } if (hi) H_.push(c); if (lo) L_.push(c); } return { H: H_, L: L_ }; }
/** detect(b, i): setup confirmed at the close of candle i (the FVG is complete). Same rules as the research replay. */
function detect(b, i, A, done, ALL) {   // ALL = optional precomputed swingIdx(b, b.length-1) (research speed-up; same result)
  A = A || atrA(b); const j = i - 1, a = A[j]; if (!(a > 0) || i < 70) return null;
  const sw = ALL ? { H: ALL.H.filter(c => c <= i - P.K && c >= i - P.tpLook - 10), L: ALL.L.filter(c => c <= i - P.K && c >= i - P.tpLook - 10) } : swingIdx(b, i, P.K);
  for (const side of [1, -1]) {
    const disp = side > 0 ? b[j].c > b[j].o : b[j].c < b[j].o; if (!disp || Math.abs(b[j].c - b[j].o) < P.body * a) continue;
    const gapLo = side > 0 ? b[j - 1].h : b[i].h, gapHi = side > 0 ? b[i].l : b[j - 1].l; if (!(gapHi - gapLo >= P.gap * a)) continue;
    let s = -1, lvl = null, swT = null; const SW = side > 0 ? sw.L : sw.H;
    for (let x = j; x >= j - P.look && s < 0; x--) for (let q = SW.length - 1; q >= 0; q--) { const z = SW[q]; if (z + P.K >= x) continue; if (x - z > P.swAge) break;
      const lv = side > 0 ? b[z].l : b[z].h; if (side > 0 ? b[x].l < lv && b[x].c > lv : b[x].h > lv && b[x].c < lv) { s = x; lvl = lv; swT = b[z].t; break; } }
    if (s < 0) continue; const key = b[s].t + ':' + side; if (done && done.has(key)) continue;
    let ob = -1; for (let x = j - 1; x >= s; x--) if (side > 0 ? b[x].c < b[x].o : b[x].c > b[x].o) { ob = x; break; } if (ob < 0) continue;
    const lo = Math.max(b[ob].l, gapLo), hi = Math.min(b[ob].h, gapHi); if (!(hi > lo)) continue;
    const entry = (lo + hi) / 2; let ext = side > 0 ? Infinity : -Infinity; for (let x = s; x <= i; x++) ext = side > 0 ? Math.min(ext, b[x].l) : Math.max(ext, b[x].h);
    const sl = ext - side * P.slBuf * a, risk = Math.abs(entry - sl); if (risk < 0.3 * a || risk > 4 * a) continue;
    let rh = -Infinity, rl = Infinity; for (let x = Math.max(0, i - P.pdN); x <= i; x++) { rh = Math.max(rh, b[x].h); rl = Math.min(rl, b[x].l); } const mid = (rh + rl) / 2; if (side > 0 ? entry > mid : entry < mid) continue;
    const OP = side > 0 ? sw.H : sw.L; let tp = null; for (let q = OP.length - 1; q >= 0 && i - OP[q] <= P.tpLook; q--) { const p = side > 0 ? b[OP[q]].h : b[OP[q]].l; if ((p - entry) * side >= P.minRR * risk && (tp == null || (p - tp) * side < 0)) tp = p; }
    const liq = tp != null; if (!liq) continue;   // v2.1.0 real opposite liquidity only (helped in both test periods)
    return { key, side, entry, sl, tp, liq, rr: Math.abs(tp - entry) / risk, risk, atr: a, zone: [lo, hi], ob: [b[ob].l, b[ob].h], obT: b[ob].t, fvg: [gapLo, gapHi], dispT: b[j].t, sweep: { lvl, t: b[s].t, swT, ext }, mid, range: [rl, rh], barT: b[i].t };
  }
  return null;
}


module.exports = { P, detect, atrA, swingIdx, CCY, BAND, MED, bandAt };
