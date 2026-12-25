// v1.9.48 🏦 INSTITUTIONAL SUPPLY & DEMAND PRO (owner Nov 15: "build an advanced institutional supply and demand key levels with it components").
// A full smart-money zone map: formation (RBR · DBR · DBD · RBD), leg-out strength, time at base, freshness, imbalance, liquidity sweep,
// break of structure, volume, session, premium/discount curve, trend, multi-timeframe nesting, CFTC big money, OANDA crowd,
// profit margin to the opposing zone, liquidity in front (inducement), round numbers, Key-Level confluence, zone type (Extreme · Flip · Decisional).
// 16 components → score 0-100 → grade A+ / A / B / C.
// DISPLAY ONLY: never makes a signal, never trades, never changes a Prime rule.
// No look-ahead: only CLOSED candles; swings count after 2 more candles; a zone dies when a candle CLOSES beyond its distal line.
// Honest research (prime/research/ISD_RESULTS.md + ISD_PROOF.md, 41 markets, 2025-03 → 2026-11): trading every zone on its own did NOT pay.
'use strict';
const TFMS = { D: 864e5, H4: 4 * 3600e3, H1: 3600e3 };
const W = { dep: 12, base: 8, fresh: 13, fvg: 6, sweep: 7, bos: 7, vol: 4, sess: 3, curve: 8, trend: 6, htf: 7, money: 5, margin: 6, idm: 2, round: 1, kl: 1, wy: 4 };
const LABEL = { dep: 'Strong leg-out (departure)', base: 'Short time at base', fresh: 'Freshness (untested)', fvg: 'Imbalance left (FVG)', sweep: 'Liquidity swept before', bos: 'Broke structure (BOS)',
  vol: 'Big volume on the move', sess: 'London / New York origin', curve: 'Premium / discount (curve)', trend: 'With the trend', htf: 'Nested in a higher-TF zone', money: 'Big money (CFTC) + crowd',
  margin: 'Profit margin (room)', idm: 'Liquidity in front (inducement)', round: 'Round number inside', kl: 'Key Level confluence', wy: 'Wyckoff Spring / LPS area' };
// what the deep test found for each component (win-rate change WITH vs WITHOUT, limit at proximal, 2R, 41 markets 2025-03 → 2026-11)
const TESTED = { fvg: '−0.3% win', sweep: '−1.5% win', bos: '−0.5% win', vol: '−0.6% win', sess: '−2.9% win', curve: '+2.0% win (only one that helped)', trend: '−1.2% win', money: '−1.3% win (COT)' };
const RESEARCH = {
  period: '2025-03 → 2026-11 · 41 markets · after spread · no look-ahead · rules picked on 2025, checked on unseen 2026',
  regular: 'Regular S&D (any order block, 2R): 5,199 trades · 30.7% win · −415R',
  best: 'Best institutional setting (sweep + BOS, CHoCH entry, liquidity target): 2025 +15.3R → unseen 2026 +0.8R (break-even)',
  proof: 'A first run showed +628R — a bug paid "wins" with targets behind the entry. Fixed and re-run: −504R for that setting.',
  verdict: 'Use the zones as a MAP and for confluence with PRIME X / Lone Gap. Do not trade every zone on its own.' };
const r6 = v => (v == null || !isFinite(v) ? null : +(+v).toPrecision(7));
function atrArr(cs, n = 14) { const o = new Array(cs.length).fill(null); let a = null; for (let i = 1; i < cs.length; i++) { const p = cs[i - 1], c = cs[i], tr = Math.max(c.h - c.l, Math.abs(c.h - p.c), Math.abs(c.l - p.c)); a = a == null ? tr : (a * (n - 1) + tr) / n; o[i] = i >= n ? a : null; } return o; }
function emaArr(v, n) { const k = 2 / (n + 1), o = []; let e = null; for (const x of v) { e = e == null ? x : x * k + e * (1 - k); o.push(e); } return o; }
function roundStep(p) { const d = Math.floor(Math.log10(Math.abs(p) || 1)); return d >= 3 ? Math.pow(10, d - 2) * 5 : Math.pow(10, d - 2) * 0.5; }
const body = c => Math.abs(c.c - c.o), rng = c => c.h - c.l, dirOf = c => (c.c > c.o ? 1 : c.c < c.o ? -1 : 0);

// ctx: { htf: [zones of higher TFs], money: { big, crowd } (+ = backs buyers), kl: [key levels same TF], cost }
function detect(raw, tf, now, price, ctx = {}) {
  const ms = TFMS[tf]; if (!ms || !raw || raw.length < 60) return null;
  const cs = raw.filter(c => c && isFinite(c.h) && isFinite(c.l) && c.t + ms <= now).slice(-400).map(c => ({ t: c.t, o: +c.o, h: +c.h, l: +c.l, c: +c.c, v: +c.v || 0 }));
  const n = cs.length; if (n < 60) return null;
  const A = atrArr(cs), E = emaArr(cs.map(c => c.c), 50), px = isFinite(price) && price > 0 ? +price : cs[n - 1].c, atrNow = A[n - 1] || A[n - 2];
  // confirmed fractal swings (2 left / 2 right) → known at bar j+2
  const SH = [], SL = [];
  for (let j = 2; j < n - 2; j++) {
    if (cs[j].h > cs[j - 1].h && cs[j].h > cs[j - 2].h && cs[j].h >= cs[j + 1].h && cs[j].h >= cs[j + 2].h) SH.push({ k: j + 2, j, p: cs[j].h });
    if (cs[j].l < cs[j - 1].l && cs[j].l < cs[j - 2].l && cs[j].l <= cs[j + 1].l && cs[j].l <= cs[j + 2].l) SL.push({ k: j + 2, j, p: cs[j].l });
  }
  const lastSw = (arr, k) => { let v = null; for (const s of arr) { if (s.k <= k) v = s; else break; } return v; };
  const raw0 = [];
  for (let i = 25; i < n - 1; i++) {
    const a = A[i - 1]; if (!(a > 0)) continue; const c = cs[i], d = dirOf(c); if (!d || rng(c) <= 0 || body(c) / rng(c) < 0.5) continue;
    if (dirOf(cs[i - 1]) === d && body(cs[i - 1]) / (rng(cs[i - 1]) || 1) >= 0.5 && rng(cs[i - 1]) >= 0.8 * a) continue;   // not the first candle of the move
    let e = i; while (e + 1 < n - 1 && e - i < 2 && dirOf(cs[e + 1]) === d && body(cs[e + 1]) / (rng(cs[e + 1]) || 1) >= 0.5) e++;   // leg-out = 1-3 strong candles
    const move = (cs[e].c - c.o) * d, mult = move / a; if (mult < 1.5) continue;
    // base: small candles (body ≤ 50% or range ≤ 0.8 ATR) just before the leg-out, max 6
    let b0 = i; while (b0 - 1 >= i - 6 && (body(cs[b0 - 1]) <= 0.5 * rng(cs[b0 - 1]) || rng(cs[b0 - 1]) <= 0.8 * a) && b0 - 1 > 10) b0--;
    if (b0 === i) { let q = -1; for (let k = i - 1; k >= i - 3; k--) if (dirOf(cs[k]) === -d) { q = k; break; } if (q < 0) continue; b0 = q; }   // no base → last opposite candle (order block)
    const base = cs.slice(b0, i), baseN = base.length;
    let prox, dist;
    if (d > 0) { prox = Math.max(...base.map(x => Math.max(x.o, x.c))); dist = Math.min(...cs.slice(b0, i + 1).map(x => x.l)); }
    else { prox = Math.min(...base.map(x => Math.min(x.o, x.c))); dist = Math.max(...cs.slice(b0, i + 1).map(x => x.h)); }
    const hgt = Math.abs(prox - dist); if (hgt < 0.05 * a || hgt > 1.8 * a) continue;
    // leg-in → formation
    const li = cs[Math.max(0, b0 - 6)], lo = cs[b0 - 1], legIn = (lo.c - li.c) / a;
    const inD = legIn > 0.5 ? 1 : legIn < -0.5 ? -1 : dirOf(lo) || -d;
    const form = (inD > 0 ? 'R' : 'D') + 'B' + (d > 0 ? 'R' : 'D');
    // components known at the close of the leg-out (bar e)
    let fvg = false; for (let k = i; k <= e + 1 && k + 1 < n; k++) { if (k - 1 < 0) continue; if (d > 0 ? cs[k + 1].l > cs[k - 1].h : cs[k + 1].h < cs[k - 1].l) { fvg = true; break; } }
    const pri = cs.slice(Math.max(0, b0 - 20), b0), pl = Math.min(...pri.map(x => x.l)), ph = Math.max(...pri.map(x => x.h));
    const sweep = d > 0 ? dist < pl : dist > ph;
    const sw = lastSw(d > 0 ? SH : SL, b0), ext = d > 0 ? Math.max(...cs.slice(i, e + 1).map(x => x.h)) : Math.min(...cs.slice(i, e + 1).map(x => x.l));
    const bos = sw ? (d > 0 ? ext > sw.p : ext < sw.p) : false;
    const vAvg = cs.slice(i - 20, i).reduce((s, x) => s + x.v, 0) / 20, vol = vAvg > 0 && Math.max(...cs.slice(i, e + 1).map(x => x.v)) >= 1.5 * vAvg;
    const hr = new Date(c.t).getUTCHours(), sess = tf === 'D' ? null : (hr >= 7 && hr <= 10) || (hr >= 12 && hr <= 15);
    const trend = E[e] != null && E[e - 5] != null ? (d > 0 ? cs[e].c > E[e] && E[e] > E[e - 5] : cs[e].c < E[e] && E[e] < E[e - 5]) : false;
    const dup = raw0.find(o => o.d === d && Math.abs(o.prox - prox) < 0.02 * a && Math.abs(o.dist - dist) < 0.02 * a); if (dup) continue;   // same zone found twice
    raw0.push({ d, i, e, b0, made: e + 1, prox, dist, a, mult, baseN, form, fvg, sweep, bos, vol, sess, trend, t: cs[b0].t, tOut: cs[e].t });
  }
  // life of each zone after it is made: tests, deepest penetration, broken?
  const alive = [], dead = [];
  for (const z of raw0) {
    let tests = 0, inside = false, pen = 0, broken = false, brokeAt = null;
    for (let q = z.made; q < n; q++) { const b = cs[q];
      if (z.d > 0 ? b.c < z.dist : b.c > z.dist) { broken = true; brokeAt = q; break; }
      const touch = z.d > 0 ? b.l <= z.prox : b.h >= z.prox;
      if (touch && !inside) tests++; inside = touch;
      if (touch) pen = Math.max(pen, Math.min(1, (z.d > 0 ? z.prox - b.l : b.h - z.prox) / (Math.abs(z.prox - z.dist) || 1)));
    }
    if (q0(z, px)) { /* live price beyond distal = broken now */ broken = true; brokeAt = n; }
    (broken ? dead : alive).push(Object.assign(z, { tests, pen, brokeAt }));
  }
  function q0(z, p) { return z.d > 0 ? p < z.dist : p > z.dist; }
  // curve: where the zone sits in the last 60 candles' range
  const win = cs.slice(-60), cHi = Math.max(...win.map(x => x.h)), cLo = Math.min(...win.map(x => x.l)), cSpan = cHi - cLo || 1;
  const posOf = p => (p - cLo) / cSpan;
  // opposing liquidity: nearest unbroken opposite zone, else nearest unswept swing on the profit side
  const unsweptSwing = (d, from) => { const arr = d > 0 ? SH : SL; let best = null;
    for (const s of arr) { if (s.k > n - 1) continue; let taken = false; for (let q = s.j + 1; q < n; q++) if (d > 0 ? cs[q].h > s.p : cs[q].l < s.p) { taken = true; break; } if (taken) continue;
      if (d > 0 ? s.p > from : s.p < from) { if (!best || Math.abs(s.p - from) < Math.abs(best - from)) best = s.p; } } return best; };
  const step = roundStep(px), out = [];
  const extremeD = alive.filter(z => z.d > 0).reduce((m, z) => (m == null || z.dist < m ? z.dist : m), null), extremeS = alive.filter(z => z.d < 0).reduce((m, z) => (m == null || z.dist > m ? z.dist : m), null);
  for (const z of alive) {
    const top = Math.max(z.prox, z.dist), bot = Math.min(z.prox, z.dist), hgt = top - bot, a = z.a;
    const stop = z.d > 0 ? z.dist - 0.05 * a - (ctx.cost || 0) : z.dist + 0.05 * a + (ctx.cost || 0), risk = Math.abs(z.prox - stop) || 1e-9;
    const opps = alive.filter(o => o.d === -z.d && (z.d > 0 ? o.prox > z.prox : o.prox < z.prox)).map(o => o.prox);
    const oppZ = opps.length ? (z.d > 0 ? Math.min(...opps) : Math.max(...opps)) : null, oppL = unsweptSwing(z.d, z.prox);
    const oppR = z.d > 0 ? (cHi > z.prox ? cHi : null) : (cLo < z.prox ? cLo : null);   // fallback: the 60-candle old high / low
    let opp = oppZ != null && oppL != null ? (z.d > 0 ? Math.min(oppZ, oppL) : Math.max(oppZ, oppL)) : (oppZ != null ? oppZ : oppL); if (opp == null) opp = oppR;
    const rr = opp != null ? (opp - z.prox) * z.d / risk : null;
    const pos = posOf((top + bot) / 2), curve = z.d > 0 ? pos <= 0.5 : pos >= 0.5;
    const flip = dead.some(o => o.d === -z.d && o.brokeAt != null && o.brokeAt <= z.made && Math.max(o.prox, o.dist) >= bot && Math.min(o.prox, o.dist) <= top);
    const htfZ = (ctx.htf || []).find(h => h.d === z.d && h.top >= bot && h.bot <= top), htf = !!htfZ;
    const mo = ctx.money || {}, big = mo.big != null ? mo.big * z.d >= 10 : null, crowd = mo.crowd != null ? mo.crowd * z.d >= 10 : null;
    // inducement: a swing (stops) between price and the zone, outside it, that has not been taken yet
    const idm = (z.d > 0 ? SL : SH).some(s => s.k > z.made && (z.d > 0 ? s.p > top && s.p < px : s.p < bot && s.p > px) && !cs.slice(s.j + 1).some(b => (z.d > 0 ? b.l < s.p : b.h > s.p)));
    const rnd = Math.floor(top / step) * step >= bot - 1e-12;
    const wy = ctx.wy, wh = wy ? wy.res - wy.sup : 0, wyOk = !!(wy && wy.d === z.d && 'BCD'.includes(wy.phase) && (z.d > 0
      ? top >= Math.min(wy.spring ? wy.spring.p : wy.sup, wy.sup) - 0.2 * a && bot <= wy.sup + 0.35 * wh
      : bot <= Math.max(wy.spring ? wy.spring.p : wy.res, wy.res) + 0.2 * a && top >= wy.res - 0.35 * wh));
    const kl = (ctx.kl || []).some(k => (k.k === 'FVG' || k.k === 'OB') && k.d === z.d && k.top >= bot && k.bot <= top);
    const P = {}, ok = {};
    P.dep = Math.round(W.dep * Math.max(0, Math.min(1, (z.mult - 1.5) / 2.5 + 0.25))); ok.dep = z.mult >= 2.2;
    P.base = z.baseN <= 2 ? W.base : z.baseN <= 3 ? Math.round(W.base * 0.6) : z.baseN <= 4 ? Math.round(W.base * 0.3) : 0; ok.base = z.baseN <= 3;
    P.fresh = z.tests === 0 ? W.fresh : z.tests === 1 ? Math.round(W.fresh * 0.45) : 0; ok.fresh = z.tests === 0;
    P.fvg = z.fvg ? W.fvg : 0; ok.fvg = z.fvg; P.sweep = z.sweep ? W.sweep : 0; ok.sweep = z.sweep; P.bos = z.bos ? W.bos : 0; ok.bos = z.bos; P.vol = z.vol ? W.vol : 0; ok.vol = z.vol;
    P.sess = z.sess == null ? Math.round(W.sess / 2) : z.sess ? W.sess : 0; ok.sess = z.sess;
    P.curve = curve ? W.curve : 0; ok.curve = curve; P.trend = z.trend ? W.trend : 0; ok.trend = z.trend; P.htf = htf ? W.htf : 0; ok.htf = htf;
    P.money = (big ? 3 : 0) + (crowd ? 2 : 0); ok.money = big == null && crowd == null ? null : !!(big || crowd);
    P.margin = rr == null ? 0 : rr >= 3 ? W.margin : rr >= 2 ? Math.round(W.margin / 2) : 0; ok.margin = rr != null && rr >= 2;
    P.idm = idm ? W.idm : 0; ok.idm = idm; P.round = rnd ? W.round : 0; ok.round = rnd; P.kl = kl ? W.kl : 0; ok.kl = kl; P.wy = wyOk ? W.wy : 0; ok.wy = wy ? wyOk : null;
    const score = Math.max(0, Math.min(100, Object.values(P).reduce((s, v) => s + v, 0)));
    const grade = score >= 80 ? 'A+' : score >= 70 ? 'A' : score >= 55 ? 'B' : 'C';
    const type = flip ? 'Flip' : (z.d > 0 ? z.dist === extremeD : z.dist === extremeS) ? 'Extreme' : 'Decisional';
    const inZ = px <= top && px >= bot, distA = inZ ? 0 : Math.min(Math.abs(px - top), Math.abs(px - bot)) / (atrNow || a), side = z.d > 0 ? px >= bot : px <= top;
    const txt = { dep: `${z.mult.toFixed(1)}× ATR in ${z.e - z.i + 1} candle${z.e > z.i ? 's' : ''}`, base: `${z.baseN} base candle${z.baseN > 1 ? 's' : ''}`, fresh: z.tests === 0 ? 'never tested' : `tested ${z.tests}× · ${Math.round(z.pen * 100)}% deep`,
      fvg: z.fvg ? 'gap left in the move' : 'no gap', sweep: z.sweep ? `took the ${z.d > 0 ? 'lows' : 'highs'} of 20 candles first` : 'no sweep', bos: z.bos ? `broke the last swing ${z.d > 0 ? 'high' : 'low'}` : 'no break',
      vol: z.vol ? '≥ 1.5× average volume' : 'normal volume', sess: z.sess == null ? 'Daily (n/a)' : z.sess ? 'London / NY hours' : 'Asian / quiet hours', curve: `${z.d > 0 ? 'discount' : 'premium'} test: zone at ${Math.round(pos * 100)}% of the 60-candle range`,
      trend: z.trend ? 'EMA50 agrees' : 'EMA50 against / flat', htf: htf ? `inside a ${htfZ.tf} ${htfZ.grade || ''} zone` : 'no higher-TF zone here', money: big == null && crowd == null ? 'no CFTC / crowd data for this market' : `big money ${big ? '✓' : '✗'} · crowd ${crowd ? '✓' : '✗'}`,
      margin: rr == null ? 'no opposing level found' : `${rr.toFixed(1)}R to the opposing ${opp === oppZ ? 'zone' : opp === oppL ? 'liquidity' : 'old ' + (z.d > 0 ? 'high' : 'low')}`, idm: idm ? 'stops resting in front of the zone' : 'none', round: rnd ? 'round number inside' : 'no', kl: kl ? '🔑 FVG / OB overlaps' : 'no', wy: !wy ? 'no Wyckoff range on this chart' : wyOk ? `inside the ${wy.type === 'ACC' ? 'accumulation Spring/LPS' : 'distribution UTAD/LPSY'} area (Phase ${wy.phase})` : `Wyckoff ${wy.type === 'ACC' ? 'accumulation' : 'distribution'} Phase ${wy.phase} — zone not in its key area` };
    out.push({ id: tf + ':' + z.d + ':' + z.t, tf, d: z.d, form: z.form, type, prox: r6(z.prox), dist: r6(z.dist), top: r6(top), bot: r6(bot), t: z.t, tOut: z.tOut, age: n - 1 - z.e,
      tests: z.tests, pen: +z.pen.toFixed(2), st: inZ ? 'in' : z.tests ? 'tested' : 'fresh', dist_atr: +distA.toFixed(2), side, mult: +z.mult.toFixed(2), score, grade,
      stop: r6(stop), opp: r6(opp), rr: rr == null ? null : +rr.toFixed(2), comps: Object.keys(W).map(k => ({ k, l: LABEL[k], ok: ok[k], pts: P[k], max: W[k], txt: txt[k], test: TESTED[k] || null })) });
  }
  // keep the useful ones: price on the right side, nearest 7 per side, then any A/A+ further away (max 16)
  const dem = out.filter(z => z.d > 0 && z.side).sort((a, b) => a.dist_atr - b.dist_atr), sup = out.filter(z => z.d < 0 && z.side).sort((a, b) => a.dist_atr - b.dist_atr);
  const pick = [...dem.slice(0, 7), ...sup.slice(0, 7)];
  for (const z of out) if (pick.length < 16 && !pick.includes(z) && z.side && z.score >= 70) pick.push(z);
  const e = E[n - 1], e5 = E[n - 6], tr = cs[n - 1].c > e && e > e5 ? 1 : cs[n - 1].c < e && e < e5 ? -1 : 0;
  return { tf, price: px, atr: atrNow, trend: tr, curve: { hi: cHi, lo: cLo, eq: (cHi + cLo) / 2, pos: +posOf(px).toFixed(2) }, zones: pick.sort((a, b) => a.dist_atr - b.dist_atr),
    all: out.length, broken: dead.length, candles: cs.slice(-140).map(c => [c.t, c.o, c.h, c.l, c.c]) };
}
module.exports = { detect, TFMS, W, LABEL, TESTED, RESEARCH };
