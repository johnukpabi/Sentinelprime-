// Prime v1.9.20 🔮 projected candles (owner: "put up projected candle stick pattern").
// 1) GHOST candles: the size of the next 5 candles, measured on this market's own last 600 closed candles (no look-ahead).
//    Out-of-sample test (6 markets × H1/H4/D, last 5,000 candles each): real candle inside the ghost wicks 79–81%, close inside the ghost body ~50%, up ~50% (no direction edge).
// 2) "IF IT CLOSES HERE": which candlestick pattern the forming candle makes at each closing price (same 43-pattern library as the chart).
'use strict';
const CP = require('./cpat'); let CS = null; try { CS = require('./candle-stats.json'); } catch { }
const DUR = { M15: 9e5, H1: 36e5, H4: 144e5, D: 864e5 };
const qs = (a, p) => { if (!a.length) return 0; const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };
function atrOf(b) { const a = new Array(b.length); let v = 0; for (let i = 0; i < b.length; i++) { const tr = i ? Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)) : b[i].h - b[i].l; v = i < 14 ? (v * i + tr) / (i + 1) : v + (tr - v) / 14; a[i] = v; } return a; }
function of(arr, fb, g, dp, px) {
  if (!arr || arr.length < 80) return null;
  const b = arr.slice(-620), n = b.length, A = atrOf(b), An = A[n - 1]; if (!(An > 0)) return null;
  const r = x => +x.toFixed(dp), c0 = px > 0 ? px : (fb ? fb.c : b[n - 1].c), dur = DUR[g] || 36e5, tNext = fb ? fb.t + dur : b[n - 1].t + dur;
  const ghost = [], st = Math.max(15, n - 600);
  for (let k = 1; k <= 5; k++) { const dc = [], hu = [], ld = [];
    for (let i = st; i < n - k; i++) { const a = A[i]; dc.push((b[i + k].c - b[i].c) / a); hu.push((b[i + k].h - b[i].c) / a); ld.push((b[i + k].l - b[i].c) / a); }
    dc.sort((x, y) => x - y); hu.sort((x, y) => x - y); ld.sort((x, y) => x - y);
    ghost.push({ t: tNext + (k - 1) * dur, hi: r(c0 + qs(hu, .9) * An), lo: r(c0 + qs(ld, .1) * An), b1: r(c0 + qs(dc, .25) * An), b2: r(c0 + qs(dc, .75) * An), mid: r(c0 + qs(dc, .5) * An) }); }
  let pats = null, nowP = [];
  if (fb && fb.t > b[n - 1].t) {
    const step = An * 0.025, S = 60, bb = b.slice(); bb.push(null); const seg = {};
    for (let s = -S; s <= S; s++) { const c = fb.c + s * step; bb[n] = { t: fb.t, o: fb.o, h: Math.max(fb.h, c), l: Math.min(fb.l, c), c };
      let ps = []; try { ps = CP.patternsAt(bb, n, An); } catch { }
      for (const p of ps) { const L = seg[p.k] || (seg[p.k] = { k: p.k, name: p.name, runs: [] }); const last = L.runs[L.runs.length - 1]; if (last && last.s2 === s - 1) { last.s2 = s; last.dirs.add(p.dir); } else L.runs.push({ s1: s, s2: s, dirs: new Set([p.dir]) }); } }
    pats = [];
    for (const L of Object.values(seg)) { let best = null, bd = 1e9; for (const u of L.runs) { const dist = u.s1 <= 0 && u.s2 >= 0 ? 0 : Math.min(Math.abs(u.s1), Math.abs(u.s2)); if (dist < bd) { bd = dist; best = u; } }
      const stt = CS && CS.tf[g] ? CS.tf[g][L.k] : null, dir = stt ? stt.dir : ([...best.dirs].find(x => x) || 0);
      const x = { k: L.k, name: L.name, dir, lo: r(fb.c + best.s1 * step), hi: r(fb.c + best.s2 * step), up: best.s2 === S, down: best.s1 === -S, now: bd === 0, distA: +(bd * 0.025).toFixed(2), gap: stt ? stt.gap : null };
      if (x.now) nowP.push(x); pats.push(x); }
    pats.sort((a, b2) => a.distA - b2.distA || Math.abs(b2.dir) - Math.abs(a.dir)); pats = pats.filter(x => x.distA <= 1.5).slice(0, 10); }
  return { tf: g, atr: r(An), px: r(c0), closeAt: fb ? fb.t + dur : null, ghost, pats, nowP: nowP.map(x => x.name), base: CS && CS.base ? CS.base[g] : null,
    test: { wick: '79–81', body: '~50', up: '~50', n: '6 markets × last 5,000 candles' } };
}
module.exports = { of };
