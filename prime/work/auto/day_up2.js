// Day UPGRADE v2 — same Day signal (time, side) from the path runs; NEW entry timing on real 15m candles:
// wait for a pullback (>= pb ATR against), then a 15m close that breaks the last N-bar high/low (micro BOS) → enter at
// that close, stop just past the pullback extreme (+0.15 ATR), target R× risk, hold H bars, optional BE at 1R. Spread in.
const fs = require('fs'), SPLIT = 1780585200000, M15 = 900e3;
const SIG = []; for (const fn of ['/tmp/ab/pathA.jsonl', '/tmp/ab/pathB.jsonl']) for (const ln of fs.readFileSync(fn, 'utf8').split('\n')) { if (!ln) continue; const r = JSON.parse(ln); for (const t of r.T || []) SIG.push({ s: r.s, cls: r.cls, at: t.at, d: t.d, sd: t.sd }); }
const C = {}, D1 = {}, ld = (s, g) => JSON.parse(fs.readFileSync(`/tmp/ab/${s}_${g}.json`)).map(a => ({ t: a[0], o: a[1], h: a[2], l: a[3], c: a[4] }));
for (const s of new Set(SIG.map(x => x.s))) { C[s] = ld(s, 'M15'); const d = ld(s, 'D'); let e = d[0].c; for (const b of d) { e += (b.c - e) * 2 / 51; b.e = e; } D1[s] = d; }
const cls = s => /^(XAU|XAG|XPT|XPD)/.test(s) ? 'metal' : /^(WTICO|BCO|NATGAS)/.test(s) ? 'energy' : /^(SPX|NAS|US30|UK100|DE30|JP225)/.test(s) ? 'index' : /^(BTC|ETH)/.test(s) ? 'crypto' : 'fx';
const spr = (s, px) => px * (cls(s) === 'crypto' ? 0.0006 : cls(s) === 'energy' ? 0.0004 : cls(s) === 'fx' ? 0.00012 : 0.00015);
const bs = (A, t) => { let lo = 0, hi = A.length; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m].t < t) lo = m + 1; else hi = m; } return lo; };
for (const g of SIG) { const A = C[g.s]; g.i = bs(A, g.at - M15 + 1); let a = 0; for (let q = g.i - 14; q < g.i; q++) a += A[q].h - A[q].l; g.atr = a / 14;
  const D = D1[g.s], k = bs(D, g.at) - 2; g.dtr = k >= 0 ? Math.sign(D[k].c - D[k].e) : 0; }
function trade(g, P) { const { pb, N, W, R, H, be } = P, A = C[g.s], d = g.d, atr = g.atr; if (!(atr > 0)) return null;
  const e0 = A[g.i] ? A[g.i].o : null; if (e0 == null) return null; let ext = e0, pulled = false;
  for (let j = g.i; j < Math.min(A.length, g.i + W); j++) { const b = A[j];
    ext = d > 0 ? Math.min(ext, b.l) : Math.max(ext, b.h); if ((e0 - ext) * d >= pb * atr) pulled = true;
    if (!pulled || j - g.i < N) continue;
    let hh = d > 0 ? -1e18 : 1e18; for (let q = j - N; q < j; q++) hh = d > 0 ? Math.max(hh, A[q].h) : Math.min(hh, A[q].l);
    if ((b.c - hh) * d <= 0) continue;
    const sp = spr(g.s, b.c), en = b.c + d * sp / 2, sl = ext - d * 0.15 * atr, risk = (en - sl) * d; if (!(risk > 0.2 * atr) || risk > 4 * atr) return null;
    const tp = en + d * R * risk; let stop = sl, k = j + 1;
    for (; k < Math.min(A.length, j + 1 + H); k++) { const x = A[k], adv = d > 0 ? x.l - sp / 2 : x.h + sp / 2, fav = d > 0 ? x.h - sp / 2 : x.l + sp / 2;
      if ((adv - stop) * d <= 0) return { at: b.t, r: (stop - en) * d / risk, k: k - j };
      if ((fav - tp) * d >= 0) return { at: b.t, r: R, k: k - j };
      if (be && (fav - en) * d >= be * risk) stop = d > 0 ? Math.max(stop, en) : Math.min(stop, en); }
    const x = A[Math.min(A.length - 1, k - 1)]; return { at: b.t, r: ((x.c - d * sp / 2) - en) * d / risk, k: k - j }; }
  return null; }
function run(P, flt) { const o = [[], []], busy = {};
  for (const g of SIG) { if (flt && !flt(g)) continue; if (busy[g.s] && g.at < busy[g.s]) continue; const r = trade(g, P); if (!r) continue; busy[g.s] = r.at + r.k * M15; o[r.at >= SPLIT ? 1 : 0].push(r.r); }
  return o.map(L => { let eq = 0, pk = 0, dd = 0, w = 0; for (const r of L) { eq += r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); if (r > 0) w++; } return [L.length, +(100 * w / (L.length || 1)).toFixed(1), +eq.toFixed(1), +dd.toFixed(1)]; }); }
module.exports = { SIG, run, trade };
if (require.main === module) { const rows = [], F = { all: null, dtr: g => g.dtr === g.d, metal: g => g.cls === 'metal', nofx: g => g.cls !== 'fx' };
  for (const f of Object.keys(F)) for (const pb of [0, 0.5, 1, 2]) for (const N of [3, 6, 12]) for (const W of [16, 48]) for (const R of [1, 1.5, 2, 3]) for (const H of [96, 400]) for (const be of [0, 1]) {
    const P = { pb, N, W, R, H, be }, [a, b] = run(P, F[f]); rows.push({ m: Math.min(a[2], b[2]), f, P, a, b }); }
  rows.sort((x, y) => y.m - x.m); console.log('signals', SIG.length);
  rows.slice(0, 30).forEach(r => console.log(r.f, JSON.stringify(r.P), JSON.stringify(r.a), JSON.stringify(r.b)));
  console.log('--- all-signal rows'); rows.filter(r => r.f === 'all').slice(0, 10).forEach(r => console.log(JSON.stringify(r.P), JSON.stringify(r.a), JSON.stringify(r.b))); }
