// TOP-DOWN agent (owner's method): 4H = direction · 1H = market analysis · 15m = entry.
// 4H direction : EMA20 vs EMA50 on 4H, with the 4H close on the same side of EMA50.
// 1H analysis  : price has tapped a fresh, unbroken with-trend 1H FVG or order block, in discount (buy) / premium (sell) of the 48h 1H range.
// 15m entry    : after the tap, a 15m candle CLOSES past the last 15m swing in the 4H direction (BOS / CHoCH) → entry at that close.
// Stop         : beyond the pull-back extreme since the tap (+0.1 × 15m ATR), at least 1 × 1H ATR, at most 2 × 1H ATR. Locked.
// Targets      : TP1 0.5R (half closes) · TP2 1R.  Tested on metals 84 days: 27 trades · 81.5% TP1 · PF 1.81 (research/mtf.js).
// Also gives the "4H / 1H / 15m aligned" badge for any signal (direction d at time t).
const TF15 = 15 * 60e3, TF1 = 3600e3, TF4 = 4 * 3600e3;
const TD_DEF = { disc: 0.5, fvgAge: 48, tapWin: 16, sw15: 2, buf: 0.1, minSl: 1, maxSl: 2, tp1: 0.5, tp2: 1, cap: 5, cls: ['metals'] };
const ema = (a, n) => { const k = 2 / (n + 1), o = []; let e = a[0]; for (let i = 0; i < a.length; i++) { e = i ? a[i] * k + e * (1 - k) : a[i]; o.push(e); } return o; };
const atrF = (b, n = 14) => { const o = []; let s = 0; for (let i = 0; i < b.length; i++) { const tr = i ? Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)) : b[i].h - b[i].l; s = i < n ? (s * i + tr) / (i + 1) : (s * (n - 1) + tr) / n; o.push(s); } return o; };
function agg(m5, ms) { const o = []; let cur = null; for (const x of m5) { const t = Math.floor(x.t / ms) * ms; if (!cur || cur.t !== t) { if (cur) o.push(cur); cur = { t, o: x.o, h: x.h, l: x.l, c: x.c, last: x.t }; } else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c; cur.last = x.t; } } if (cur) o.push(cur); return o; }
function swings(b, n) { const H = [], L = []; for (let k = n; k < b.length - n; k++) { let hi = true, lo = true; for (let q = 1; q <= n; q++) { if (b[k - q].h >= b[k].h || b[k + q].h > b[k].h) hi = false; if (b[k - q].l <= b[k].l || b[k + q].l < b[k].l) lo = false; } if (hi) H.push({ k, p: b[k].h, known: k + n }); if (lo) L.push({ k, p: b[k].l, known: k + n }); } return { H, L }; }
const lastClosed = (arr, tf, t) => { let lo = 0, hi = arr.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m].t + tf <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; };

// build the multi-timeframe context once per analysis (m5 = closed 5m bars)
function build(m5, h1, h4, o = {}) {
  const { now: _n, ...oo } = o; const P = { ...TD_DEF, ...oo };
  const now = o.now || Infinity; m5 = m5.filter(x => (x.h > x.l || x.o !== x.c) && x.t + 300e3 <= now);   // closed 5m bars only
  let m15 = agg(m5, TF15); const lastM5 = m5.length ? m5[m5.length - 1].t : 0;
  if (m15.length && m15[m15.length - 1].t + TF15 > lastM5 + 300e3) m15 = m15.slice(0, -1);   // drop the unfinished 15m candle
  const c4 = h4.map(x => x.c);
  return { P, m5, m15, h1, h4, e20: ema(c4, 20), e50: ema(c4, 50), a1: atrF(h1), a15: atrF(m15), s15: swings(m15, P.sw15) };
}
function dir4(C, t) {
  const k = lastClosed(C.h4, TF4, t); if (k < 55) return 0;
  const { e20, e50, h4 } = C;
  return e20[k] > e50[k] && h4[k].c > e50[k] ? 1 : e20[k] < e50[k] && h4[k].c < e50[k] ? -1 : 0;
}
function pois(C, k, d) {
  const { h1, a1, P } = C, out = [];
  for (let i = Math.max(2, k - P.fvgAge); i <= k; i++) {
    if (d === 1 && h1[i].l > h1[i - 2].h) out.push({ top: h1[i].l, bot: h1[i - 2].h, i, kind: 'FVG' });
    if (d === -1 && h1[i].h < h1[i - 2].l) out.push({ top: h1[i - 2].l, bot: h1[i].h, i, kind: 'FVG' });
    const x = h1[i], pv = h1[i - 1];
    if ((x.c - x.o) * d >= 1.2 * (a1[i] || 1e-9) && (pv.c - pv.o) * d < 0) out.push({ top: pv.h, bot: pv.l, i, kind: 'OB' });
  }
  return out.filter(z => { for (let q = z.i + 1; q <= k; q++) { if (d === 1 && h1[q].c < z.bot) return false; if (d === -1 && h1[q].c > z.top) return false; } return true; });
}
// 1H analysis at 15m bar j for direction d → { ok, disc, zone, tapJ }
function h1Check(C, j, d) {
  const { m15, h1, P } = C, x = m15[j], tClose = x.t + TF15, k1 = lastClosed(h1, TF1, tClose);
  if (k1 < 50) return { ok: false };
  let hi = -Infinity, lo = Infinity; for (let q = Math.max(0, k1 - 47); q <= k1; q++) { hi = Math.max(hi, h1[q].h); lo = Math.min(lo, h1[q].l); }
  const pos = (x.c - lo) / (hi - lo || 1e-9), disc = (d === 1 ? pos : 1 - pos) <= P.disc;
  const zs = pois(C, k1, d); let tapJ = -1, zone = null;
  for (let q = j; q >= Math.max(1, j - P.tapWin); q--) { const b = m15[q]; const z = zs.find(z => b.l <= z.top && b.h >= z.bot); if (z) { tapJ = q; zone = z; break; } }
  return { ok: disc && tapJ >= 0, disc, zone, tapJ, k1, pos };
}
// full entry check on 15m bar j → null or { d, entry, sl, tp1, tp2, dist, zone, t }
function entryAt(C, j) {
  const { m15, s15, a1, a15, P } = C; if (j < 30) return null;
  const x = m15[j], tClose = x.t + TF15, d = dir4(C, tClose); if (!d) return null;
  const h = h1Check(C, j, d); if (!h.ok) return null;
  const sw = d === 1 ? s15.H.filter(s => s.known < j && s.k >= h.tapJ - 6).slice(-1)[0] : s15.L.filter(s => s.known < j && s.k >= h.tapJ - 6).slice(-1)[0];
  if (!sw) return null;
  const brk = d === 1 ? x.c > sw.p && m15[j - 1].c <= sw.p : x.c < sw.p && m15[j - 1].c >= sw.p; if (!brk) return null;
  let ext = d === 1 ? Infinity : -Infinity; for (let q = h.tapJ; q <= j; q++) ext = d === 1 ? Math.min(ext, m15[q].l) : Math.max(ext, m15[q].h);
  const A1 = a1[h.k1] || 1e-9, entry = x.c; let sl = ext - d * P.buf * (a15[j] || 0), dist = (entry - sl) * d;
  if (dist < P.minSl * A1) { dist = P.minSl * A1; sl = entry - d * dist; }
  if (dist > P.maxSl * A1) return null;
  return { d, t: tClose, j, entry, sl, dist, tp1: entry + d * P.tp1 * dist, tp2: entry + d * P.tp2 * dist, zone: h.zone, a1: A1, swing: sw.p };
}
// 15m structure bias at bar j: direction of the latest close past a known 15m swing
function m15Bias(C, j) {
  const { m15, s15 } = C;
  for (let q = j; q >= Math.max(1, j - 40); q--) {
    const H = s15.H.filter(s => s.known < q).slice(-1)[0], L = s15.L.filter(s => s.known < q).slice(-1)[0];
    if (H && m15[q].c > H.p && m15[q - 1].c <= H.p) return 1;
    if (L && m15[q].c < L.p && m15[q - 1].c >= L.p) return -1;
  }
  return 0;
}
// "4H / 1H / 15m aligned" badge for a signal in direction d at time t
function badge(C, t, d) {
  try {
    const j = lastClosed(C.m15, TF15, t); if (j < 30) return null;
    const h4 = dir4(C, t) === d, h = h1Check(C, j, d), m15 = m15Bias(C, j) === d;
    return { h4, h1: !!h.ok, m15, all: h4 && !!h.ok && m15 };
  } catch { return null; }
}
module.exports = { TD_DEF, build, dir4, h1Check, entryAt, badge, m15Bias, lastClosed, TF15 };
