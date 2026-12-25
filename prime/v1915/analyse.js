// GB_FX GAP SNIPER — live analysis: gaps per lane, 4-agent panel, early gap peek (forming candle), Future Map, setups.
// Uses the same engine as the back-test (gap-engine.js). Nothing here reads future candles.
'use strict';
const GE = require('./gap-engine'), FT = require('./future-table.json');
let PT = null; try { PT = require('./peek-table.json'); } catch { }
// chance an early (still-forming) gap is still there at the candle close — by lane, how much of the candle is done, gap width now (ATR)
function surviveP(lane, frac, widthA) { const T = PT && PT.lanes[lane]; if (!T) return null; let fi = 0; for (let i = 0; i < PT.fr.length; i++) if (frac >= PT.fr[i]) fi = i; let mi = 0; for (let i = 0; i < PT.mb.length; i++) if (widthA >= PT.mb[i]) mi = i; const v = T.p[fi][mi]; return Math.round(100 * (v == null ? T.all[fi] : v)); }
const { LANES, TF } = GE;
const COMM = s => /XAU/.test(s) ? 0.06 : /XAG/.test(s) ? 0.0012 : /JPY/.test(s) ? 0.009 : 0.00006;
const NORMAL_SPREAD = { EURUSD: .00012, GBPUSD: .00016, USDJPY: .014, AUDUSD: .00014, USDCAD: .00018, USDCHF: .00018, NZDUSD: .00018, EURGBP: .00015, EURJPY: .02, GBPJPY: .03, AUDJPY: .02, CADJPY: .025, CHFJPY: .03, NZDJPY: .025,
  EURAUD: .0003, EURCAD: .0003, EURCHF: .0002, EURNZD: .0004, GBPAUD: .0004, GBPCAD: .0004, GBPCHF: .0004, GBPNZD: .0005, AUDCAD: .00025, AUDCHF: .00025, AUDNZD: .0003, NZDCAD: .0003, NZDCHF: .0003, CADCHF: .00025, XAUUSD: .40, XAGUSD: .035 };
const costOf = (s, live) => Math.max(NORMAL_SPREAD[s] || 0, live || 0) + COMM(s);
// Future Map horizons per lane (gap-timeframe bars) — same as the calibration
const HOR = { INTRADAY: { tf: 'H1', h: [6, 24], lab: ['6h', '24h'] }, SWING: { tf: 'H4', h: [6, 30], lab: ['24h', '5 days'] }, POSITION: { tf: 'D', h: [5, 20], lab: ['1 week', '4 weeks'] } };
function touchP(tf, hi, distA) {   // chance a level distA ATR away is touched within the horizon (from 6–10 years of OANDA data)
  const T = FT.tf[tf], ds = FT.ds, p = T.touch[hi]; if (distA <= ds[0]) return Math.min(0.99, p[0] + (1 - p[0]) * (1 - distA / ds[0]));
  for (let i = 1; i < ds.length; i++) if (distA <= ds[i]) { const f = (distA - ds[i - 1]) / (ds[i] - ds[i - 1]); return p[i - 1] + f * (p[i] - p[i - 1]); }
  return Math.max(0.005, p[p.length - 1] * Math.exp(-(distA - ds[ds.length - 1]) / 1.5));
}
function reachA(tf, hi, prob) {    // distance (ATR) that has `prob` chance of being touched
  const T = FT.tf[tf], ds = FT.ds, p = T.touch[hi]; for (let i = 1; i < ds.length; i++) if (p[i] <= prob) { const f = (p[i - 1] - prob) / (p[i - 1] - p[i]); return ds[i - 1] + f * (ds[i] - ds[i - 1]); }
  return ds[ds.length - 1];
}
const slim = (arr, n) => arr.length > n ? arr.slice(arr.length - n) : arr;
function prepLane(L, md) {
  const get = g => g === 'W' ? GE.weekly(md.D) : md[g];
  const E = GE.prep(slim(get(L.E), 1000), L.E), G = GE.prep(slim(get(L.G), 400), L.G), B = GE.prep(slim(get(L.B), 300), L.B);
  return { E, G, B, bGaps: GE.bGapsOf(B) };
}
// ① ② for an untouched gap (pre-signal) · ① ② ③ ④ for a confirmed setup
function agents(g, P, T, f) {
  const A = [];
  const v = [g.sizeA >= 0.3, g.disp >= 1, g.bos, g.dirOk]; const vs = v.filter(Boolean).length;
  A.push({ id: 'validator', name: 'Gap Validator', st: vs >= 3 ? 'pass' : vs === 2 ? 'warn' : 'fail', why: `size ${g.sizeA.toFixed(2)} ATR · push ${g.disp.toFixed(1)} ATR · ${g.bos ? 'broke structure' : 'no structure break'}${g.kind === 'iFVG' ? ' · inverse gap (old gap failed)' : ''}` });
  const bias = GE.trendAt(P.B, T) * g.d, biasG = GE.trendAt(P.G, T) * g.d;
  const nested = P.bGaps.some(z => z.d === g.d && z.tc <= T && z.alive(T) && z.top >= g.bot && z.bot <= g.top);
  const bs = (bias > 0) + (biasG > 0) + nested; const against = bias < 0;
  A.push({ id: 'bias', name: 'HTF Bias', st: against ? 'fail' : bs >= 2 ? 'pass' : 'warn', why: `${P.B.tf} trend ${bias > 0 ? 'agrees' : bias < 0 ? 'AGAINST' : 'flat'} · ${P.G.tf} trend ${biasG > 0 ? 'agrees' : biasG < 0 ? 'against' : 'flat'}${nested ? ' · inside a ' + P.B.tf + ' gap' : ''}` });
  if (f) {
    const traps = []; if (f.appr > 1.5) traps.push('strong push INTO the gap'); if (f.eq) traps.push('equal highs/lows just beyond (stop-hunt magnet)'); if (f.pd > 0.7) traps.push('gap sits in the wrong half of the range');
    A.push({ id: 'trap', name: 'Trap Detector', st: traps.length >= 2 ? 'fail' : traps.length === 1 ? 'warn' : 'pass', why: traps.length ? traps.join(' · ') : `no trap signs${f.sweep ? ' · liquidity swept first' : ''}` });
    const rk = []; if (f.costR > 0.1) rk.push(`spread ${Math.round(f.costR * 100)}% of stop`); if (f.room < 1) rk.push(`only ${f.room.toFixed(1)}R room to next level`); if (f.conf < 0.3) rk.push('weak confirmation candle');
    A.push({ id: 'risk', name: 'Risk & Entry', st: rk.length >= 2 ? 'fail' : rk.length === 1 ? 'warn' : 'pass', why: rk.length ? rk.join(' · ') : `clean entry · stop ${f.riskA.toFixed(2)} ATR · spread ${Math.round(f.costR * 100)}% of stop` });
  } else {
    A.push({ id: 'trap', name: 'Trap Detector', st: 'wait', why: 'judges when price reaches the gap' });
    A.push({ id: 'risk', name: 'Risk & Entry', st: 'wait', why: 'waits for a confirmation candle inside the gap' });
  }
  const sc = A.reduce((s, a) => s + (a.st === 'pass' ? 2 : a.st === 'warn' ? 1 : a.st === 'wait' ? 1 : 0), 0), fails = A.filter(a => a.st === 'fail').length;
  const grade = fails ? 'C' : sc >= 7 ? 'A' : sc >= 5 ? 'B' : 'C';
  return { list: A, grade };
}
function laneView(sym, L, md, spreadLive, dp) {
  if (!md[L.E].length || !md[L.G].length || md[L.G].length < 80) return null;
  const P = prepLane(L, md), cp = costOf(sym, spreadLive), G = P.G, E = P.E;
  const nowT = E.b[E.b.length - 1].t + E.dur, A = G.atr[G.b.length - 1];
  const evs = GE.laneEvents(L, P, cp).filter(e => e.g.tc >= E.b[0].t && e.g.tc >= nowT - L.maxAgeG * G.dur * 1.5);
  const gaps = [], setups = [];
  for (const { g, w, f } of evs) {
    const age = (nowT - g.tc) / G.dur;
    let st = w.type === 'invalid' ? 'invalid' : w.type === 'entry' ? 'setup' : w.type === 'expired' ? 'expired' : w.touched ? 'touched' : 'fresh';
    let out = null;
    if (w.type === 'entry') {   // what happened after the setup: TP 1R / SL / time stop (SL first if both in one candle)
      const tp = f.entry + g.d * f.risk, until = w.t + L.tsH * 3600e3;
      for (let q = w.j + 1; q < E.b.length; q++) { const x = E.b[q];
        if (g.d === 1 ? x.l <= f.sl : x.h >= f.sl) { out = { res: 'loss', t: x.t + E.dur }; break; }
        if (g.d === 1 ? x.h >= tp : x.l <= tp) { out = { res: 'win', t: x.t + E.dur }; break; }
        if (x.t + E.dur >= until) { out = { res: (x.c - f.entry) * g.d > 0 ? 'time+' : 'time-', t: x.t + E.dur }; break; } }
      if (out) st = 'done';
    }
    if (st === 'expired' || (st === 'invalid' && nowT - w.t > 6 * G.dur) || (st === 'done' && nowT - out.t > 4 * G.dur)) continue;
    const ag = agents(g, P, w.type === 'entry' ? w.t : nowT, f);
    const z = { id: `${sym}|${L.key}|${g.kind}|${g.tc}|${g.d}`, kind: g.kind, d: g.d, top: +g.top.toFixed(dp), bot: +g.bot.toFixed(dp), tc: g.tc, age: +age.toFixed(1), st, grade: ag.grade, agents: ag.list, sizeA: +g.sizeA.toFixed(2), invAt: st === 'invalid' ? w.t : null };
    if (w.type === 'entry') {
      const tp = f.entry + g.d * f.risk;
      z.result = out ? out.res : null; z.setup = { t: w.t, entry: +f.entry.toFixed(dp), sl: +f.sl.toFixed(dp), tp: +tp.toFixed(dp), riskA: +f.riskA.toFixed(2), costPct: Math.round(f.costR * 100), room: isFinite(f.room) ? +f.room.toFixed(1) : null, until: w.t + L.tsH * 3600e3 };
      if (st === 'setup') setups.push(z);
    }
    gaps.push(z);
  }
  // ── early peek: the gap-timeframe candle that is still forming already makes a gap with the candle two back
  let forming = null; const fb = md.form[L.G === 'W' ? 'D' : L.G];
  if (fb && G.b.length >= 2 && L.G !== 'W') {
    const b0 = G.b[G.b.length - 2], b1 = G.b[G.b.length - 1], Af = G.atr[G.b.length - 1];
    const d = fb.l > b0.h + 0.1 * Af ? 1 : fb.h < b0.l - 0.1 * Af ? -1 : 0;
    if (d) { const top = d === 1 ? fb.l : b0.l, bot = d === 1 ? b0.h : fb.h; const pct = Math.min(99, Math.round(100 * (Date.now() - fb.t) / TF[L.G]));
      const wA = (top - bot) / Af;
      forming = { d, top: +top.toFixed(dp), bot: +bot.toFixed(dp), sizeA: +wA.toFixed(2), pct, closeAt: fb.t + TF[L.G], push: +(Math.abs(b1.c - b1.o) / Af).toFixed(1), t0: fb.t, survive: surviveP(L.key, pct / 100, wA) }; }
  }
  // ── Future Map: where price can reach next, with real touch chances
  const H = HOR[L.key], px = md.form.M15 ? md.form.M15.c : E.b[E.b.length - 1].c;
  const lv = [];
  const addL = (p, type, label) => { if (!(p > 0)) return; const dA = Math.abs(p - px) / A; if (dA > 6 || dA < 0.02) return; lv.push({ p: +p.toFixed(dp), type, label, side: p > px ? 'up' : 'down', distA: +dA.toFixed(2), p1: Math.round(100 * touchP(H.tf, 0, dA)), p2: Math.round(100 * touchP(H.tf, 1, dA)) }); };
  for (const z of gaps) if (z.st === 'fresh' || z.st === 'touched') { const near = px > z.top ? z.top : px < z.bot ? z.bot : null; if (near != null) addL(near, 'gap', `${G.tf} ${z.kind} ${z.d > 0 ? 'bull' : 'bear'} gap edge`); }
  for (const z of P.bGaps) if (z.alive(nowT) && z.tc >= nowT - 120 * P.B.dur) { const near = px > z.top ? z.top : px < z.bot ? z.bot : null; if (near != null) addL(near, 'htfgap', `${P.B.tf} gap edge`); }
  const kG = G.b.length - 1; let nh = 0, nl = 0;
  for (let q = G.sh.length - 1; q >= 0 && nh < 3; q--) { const i = G.sh[q]; if (kG - i > 120) break; if (G.b[i].h > px) { addL(G.b[i].h, 'swing', `${G.tf} swing high (stops above)`); nh++; } }
  for (let q = G.sl.length - 1; q >= 0 && nl < 3; q--) { const i = G.sl[q]; if (kG - i > 120) break; if (G.b[i].l < px) { addL(G.b[i].l, 'swing', `${G.tf} swing low (stops below)`); nl++; } }
  const D1 = md.D; if (D1.length > 2) { addL(D1[D1.length - 1].h, 'pd', 'yesterday high'); addL(D1[D1.length - 1].l, 'pd', 'yesterday low'); }
  const W = GE.weekly(D1); if (W.length > 2) { addL(W[W.length - 2].h, 'pw', 'last week high'); addL(W[W.length - 2].l, 'pw', 'last week low'); }
  lv.sort((a, b) => b.p - a.p);
  const dedup = []; for (const x of lv) { const y = dedup.find(q => Math.abs(q.p - x.p) < 0.05 * A); if (y) { if (!y.label.includes(x.label)) y.label += ' + ' + x.label; } else dedup.push(x); }
  const r80 = reachA(H.tf, 1, 0.1), r50 = reachA(H.tf, 1, 0.5);
  const future = { px: +px.toFixed(dp), atr: +A.toFixed(dp), hz: H.lab, levels: dedup,
    band: { hz: H.lab[1], hi90: +(px + r80 * A).toFixed(dp), lo90: +(px - r80 * A).toFixed(dp), hi50: +(px + r50 * A).toFixed(dp), lo50: +(px - r50 * A).toFixed(dp) },
    nextBar: { tf: G.tf, lo: +(FT.tf[H.tf].range.p10 * A).toFixed(dp), mid: +(FT.tf[H.tf].range.p50 * A).toFixed(dp), hi: +(FT.tf[H.tf].range.p90 * A).toFixed(dp) } };
  const bars = G.b.slice(-250).map(b => [b.t, b.o, b.h, b.l, b.c]); if (fb) bars.push([fb.t, fb.o, fb.h, fb.l, fb.c, 1]);
  return { lane: L.key, tf: G.tf, btf: P.B.tf, etf: E.tf, gaps, setups, forming, future, bars, trendB: GE.trendAt(P.B, nowT), trendG: GE.trendAt(G, nowT), cost: cp, nowT };
}
module.exports = { laneView, LANES, HOR, costOf, touchP };
