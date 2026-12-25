// DAY FVG PRO — research engine (v2.3.50, John: "make Day super advanced, increase the credibility of the FVG / iFVG").
// Builds every 15m FVG and iFVG setup on 48 OANDA markets (1 year), scores it with institutional context, then simulates
// many entry / stop / target plans. Everything closes inside the day (Day trader). Spread charged on every trade.
// node dayfvg.js build            → /tmp/ab/fvg_setups.json (all candidate setups with features + forward bars index)
// require('./dayfvg.js')          → { S, sim, run }
const fs = require('fs'), H = 3600e3, D = 864e5, TF = process.env.TF || 'M15', M15 = TF === 'H1' ? H : 900e3, HOLD = +(process.env.HOLD || 24), SUF = TF === 'M15' ? '' : '_' + TF + '_' + HOLD;
const LIST = fs.readdirSync('/tmp/ab').filter(f => /_M15\.json$/.test(f)).map(f => f.replace('_M15.json', ''));
const cls = s => /^(XAU|XAG|XPT|XPD)/.test(s) ? 'metal' : /^(WTICO|BCO|NATGAS)/.test(s) ? 'energy' : /^(SPX|NAS|US30|UK100|DE30|JP225)/.test(s) ? 'index' : /^(BTC|ETH)/.test(s) ? 'crypto' : 'fx';
const sprOf = (s, px) => px * (cls(s) === 'crypto' ? 0.0006 : cls(s) === 'energy' ? 0.0004 : cls(s) === 'fx' ? 0.00012 : 0.00015);
const ld = (s, g) => JSON.parse(fs.readFileSync(`/tmp/ab/${s}_${g}.json`)).map(a => ({ t: a[0], o: a[1], h: a[2], l: a[3], c: a[4] }));
const agg = (cs, ms) => { const o = []; let cur = null; for (const c of cs) { const b = Math.floor(c.t / ms) * ms; if (!cur || cur.t !== b) { cur = { t: b, o: c.o, h: c.h, l: c.l, c: c.c }; o.push(cur); } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; } } return o; };
const ema = (A, n) => { let e = A.length ? A[0].c : 0; const k = 2 / (n + 1); return A.map(b => (e += (b.c - e) * k)); };
// structure bias: direction of the last break of a 3-bar pivot (BOS) on a bar series, known at each bar's close
function msBias(A) { const out = new Array(A.length).fill(0); let lastH = null, lastL = null, b = 0;
  for (let i = 0; i < A.length; i++) { if (i >= 6) { const k = i - 3; let ph = true, pl = true; for (let q = k - 3; q <= k + 3; q++) { if (q === k) continue; if (A[q].h >= A[k].h) ph = false; if (A[q].l <= A[k].l) pl = false; } if (ph) lastH = A[k].h; if (pl) lastL = A[k].l; }
    if (lastH != null && A[i].c > lastH) { b = 1; lastH = null; } else if (lastL != null && A[i].c < lastL) { b = -1; lastL = null; } out[i] = b; } return out; }
const bsT = (A, t) => { let lo = 0, hi = A.length; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m].t < t) lo = m + 1; else hi = m; } return lo; };   // first index with A.t >= t

function build() {
  const S = [], BARS = {};
  for (const s of LIST) {
    const m = ld(s, TF), h1 = ld(s, 'H1'), d1 = ld(s, 'D'); if (m.length < 2000) continue;
    const h4 = agg(h1, 4 * H), e4 = ema(h4, 50), e1 = ema(h1, 50), ed = ema(d1, 20), ms1 = msBias(h1), ms4 = msBias(h4), msm = msBias(m);
    const atr = new Array(m.length).fill(0); for (let i = 14; i < m.length; i++) { let a = 0; for (let q = i - 13; q <= i; q++) a += Math.max(m[q].h, m[q - 1].c) - Math.min(m[q].l, m[q - 1].c); atr[i] = a / 14; }
    const h1atr = new Array(h1.length).fill(0); for (let i = 14; i < h1.length; i++) { let a = 0; for (let q = i - 13; q <= i; q++) a += h1[q].h - h1[q].l; h1atr[i] = a / 14; }
    BARS[s] = m.map(b => [b.t, b.o, b.h, b.l, b.c]);
    const open = [];   // live FVGs for iFVG detection: {d, top, bot, i}
    const ctx = t => {   // higher-timeframe context known at time t (only fully closed bars)
      const k1 = bsT(h1, t - H + 1) - 1, k4 = bsT(h4, t - 4 * H + 1) - 1, kd = bsT(d1, t - D + 1) - 1;
      const pd = kd >= 0 ? d1[kd] : null;
      return { h1: k1 >= 0 ? Math.sign(h1[k1].c - e1[k1]) : 0, h4: k4 >= 0 ? Math.sign(h4[k4].c - e4[k4]) : 0, h4s: k4 >= 3 ? Math.sign(e4[k4] - e4[k4 - 3]) : 0, d1: kd >= 0 ? Math.sign(d1[kd].c - ed[kd]) : 0,
        ms1: k1 >= 0 ? ms1[k1] : 0, ms4: k4 >= 0 ? ms4[k4] : 0, pdH: pd ? pd.h : null, pdL: pd ? pd.l : null, h1atr: k1 >= 0 ? h1atr[k1] : 0 }; };
    for (let i = 40; i < m.length - 2; i++) {
      const A = atr[i]; if (!(A > 0)) continue; const t = m[i].t + M15;   // decision time = close of bar i
      const dayEnd = TF === 'M15' ? Math.floor(m[i].t / D) * D + 20 * H : t + HOLD * M15;                     // Day trader: flat by 20:00 UTC (21:00 Lagos)
      if (t >= dayEnd) continue;
      const add = (d, type, top, bot, legI, extra) => {
        let ext = d > 0 ? 1e18 : -1e18; for (let q = legI; q <= i; q++) ext = d > 0 ? Math.min(ext, m[q].l) : Math.max(ext, m[q].h);
        let pre = d > 0 ? 1e18 : -1e18; for (let q = Math.max(0, legI - 24); q < legI; q++) pre = d > 0 ? Math.min(pre, m[q].l) : Math.max(pre, m[q].h);
        let liq = d > 0 ? -1e18 : 1e18; for (let q = Math.max(0, i - 48); q <= i; q++) liq = d > 0 ? Math.max(liq, m[q].h) : Math.min(liq, m[q].l);
        const c = ctx(t), px = m[i].c, mid = c.pdH != null ? (c.pdH + c.pdL) / 2 : null;
        S.push(Object.assign({ s, cls: cls(s), i, t, d, type, top, bot, ext, A, spr: sprOf(s, px), dayEnd,
          sweep: (d > 0 ? ext < pre : ext > pre) ? 1 : 0, liqR: Math.abs(liq - (d > 0 ? top : bot)) / A,
          gap: (top - bot) / A, hr: new Date(t).getUTCHours(), dsc: mid == null ? 0 : (d > 0 ? (px < mid ? 1 : 0) : (px > mid ? 1 : 0)),
          ms15: msm[i], h1: c.h1, h4: c.h4, h4s: c.h4s, d1: c.d1, ms1: c.ms1, ms4: c.ms4, pdx: c.pdH != null ? (d > 0 ? (m[i].h > c.pdH ? 1 : 0) : (m[i].l < c.pdL ? 1 : 0)) : 0 }, extra));
      };
      // 1) fresh FVG made by a displacement candle (i-1)
      const b0 = m[i - 2], b1 = m[i - 1], b2 = m[i], body = Math.abs(b1.c - b1.o) / A, rng = (b1.h - b1.l) || 1e-12;
      if (b2.l > b0.h && b1.c > b1.o) { const g = { d: 1, top: b2.l, bot: b0.h, i }; open.push(g); if (body >= 0.8) add(1, 'fvg', g.top, g.bot, i - 6, { disp: body, cq: (b1.c - b1.l) / rng }); }
      if (b2.h < b0.l && b1.c < b1.o) { const g = { d: -1, top: b0.l, bot: b2.h, i }; open.push(g); if (body >= 0.8) add(-1, 'fvg', g.top, g.bot, i - 6, { disp: body, cq: (b1.h - b1.c) / rng }); }
      // 2) iFVG: an opposite FVG (≤ 32 bars old) that bar i CLOSES through with a body → it flips into support / resistance
      for (let k = open.length - 1; k >= 0; k--) { const g = open[k]; if (i - g.i > 32) { open.splice(k, 1); continue; } if (g.i >= i) continue;
        if (g.d < 0 && b2.c > g.top && b2.o < g.top && (b2.c - b2.o) / A >= 0.5) { add(1, 'ifvg', g.top, g.bot, g.i - 4, { disp: (b2.c - b2.o) / A, cq: 1 }); open.splice(k, 1); }
        else if (g.d > 0 && b2.c < g.bot && b2.o > g.bot && (b2.o - b2.c) / A >= 0.5) { add(-1, 'ifvg', g.top, g.bot, g.i - 4, { disp: (b2.o - b2.c) / A, cq: 1 }); open.splice(k, 1); }
        else if ((g.d > 0 && b2.c < g.bot) || (g.d < 0 && b2.c > g.top)) open.splice(k, 1); }
    }
    console.error(s, S.length);
  }
  fs.writeFileSync('/tmp/ab/fvg_setups' + SUF + '.json', JSON.stringify(S)); fs.writeFileSync('/tmp/ab/fvg_bars' + SUF + '.json', JSON.stringify(BARS));
}

let S = null, B = null;
function load() { if (!S) { S = JSON.parse(fs.readFileSync('/tmp/ab/fvg_setups' + SUF + '.json')); B = JSON.parse(fs.readFileSync('/tmp/ab/fvg_bars' + SUF + '.json')); S.sort((a, b) => a.t - b.t); } return S; }
// P: ent 'edge'|'ce' · stp 'leg'|'zone' (+sb ATR) · R target in R or 'liq' · W fill window bars · be at x R → stop to entry
function sim(x, P) {
  const m = B[x.s], d = x.d, A = x.A;
  const en = P.ent === 'ce' ? (x.top + x.bot) / 2 : d > 0 ? x.top : x.bot;
  const sl = P.stp === 'leg' ? x.ext - d * (P.sb || 0.1) * A : (d > 0 ? x.bot : x.top) - d * (P.sb || 0.3) * A;
  const risk = (en - sl) * d; if (!(risk >= 0.25 * A) || risk > (P.maxR || 4) * A) return null;
  let tp; if (P.R === 'liq') { const liq = x.liqR * A; if (liq < risk * (P.minLiq || 1)) return null; tp = (d > 0 ? x.top : x.bot) + d * liq; } else tp = en + d * P.R * risk;
  const cost = x.spr / risk; let fill = -1, stop = sl;
  for (let j = x.i + 1; j < m.length; j++) { const [t, o, h, l, c] = m[j];
    if (t + M15 > x.dayEnd) { if (fill < 0) return null; return { t: m[fill][0], r: ((m[j - 1][4] - en) * d) / risk - cost, k: j - x.i }; }
    if (fill < 0) { if (j - x.i > (P.W || 16)) return null;
      if ((d > 0 ? h >= tp : l <= tp) && !(d > 0 ? l <= en : h >= en)) return null;                // ran to target without us
      if (d > 0 ? l <= en : h >= en) { fill = j; if (d > 0 ? l <= stop : h >= stop) return { t, r: -1 - cost, k: j - x.i }; continue; }
      if (d > 0 ? c < (P.stp === 'leg' ? x.ext : x.bot) : c > (P.stp === 'leg' ? x.ext : x.top)) return null;   // invalidated before fill
      continue; }
    if (d > 0 ? l <= stop : h >= stop) return { t, r: (stop - en) * d / risk - cost, k: j - x.i };
    if (d > 0 ? h >= tp : l <= tp) return { t, r: (tp - en) * d / risk - cost, k: j - x.i };
    if (P.be && (d > 0 ? h - en : en - l) >= P.be * risk) stop = d > 0 ? Math.max(stop, en) : Math.min(stop, en);
  }
  return null;
}
const SPLIT = 1780585200000;
const SPL = TF === 'H1' ? [1734739200000, 1766275200000] : [SPLIT];
function run(P, flt) { load(); const o = SPL.map(() => []).concat([[]]), busy = {};
  for (const x of S) { if (flt && !flt(x)) continue; if (busy[x.s] && x.t < busy[x.s]) continue; const r = sim(x, P); if (!r) continue; busy[x.s] = x.t + r.k * M15; o[SPL.filter(v => x.t >= v).length].push(r.r); }
  return o.map(L => { let eq = 0, pk = 0, dd = 0, w = 0; for (const r of L) { eq += r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); if (r > 0) w++; } return [L.length, +(100 * w / (L.length || 1)).toFixed(1), +eq.toFixed(1), +dd.toFixed(1)]; }); }
module.exports = { load, sim, run, get S() { return load(); } };
if (require.main === module && process.argv[2] === 'build') build();
