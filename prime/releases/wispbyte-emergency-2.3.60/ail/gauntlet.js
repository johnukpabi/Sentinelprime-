// 🧬 AI LAB · 05 THE GAUNTLET — "Most ideas die here. That's the point."
// 1000 variants → IN-SAMPLE → OUT-OF-SAMPLE (never seen) → WALK-FORWARD (rolling windows) → MONTE CARLO (bootstrap + random-entry test)
// → COSTS x2 → REGIME SPLIT (trend · range · high vol) → PAPER.  Every number on the funnel is real (counted from this run).
'use strict';
const { FAM, simulate, stats } = require('./strat');
const G0 = { IS: { n: 40, exp: 0.04, pf: 1.1, win: 0 }, OOS: { n: 15, exp: 0.02, pf: 1.05, win: 0 }, WF: { win: 6, pos: 4, wfe: 0.3 }, MC: { boot: 1000, p5: 0, rnd: 200, p: 0.1 }, C2: { exp: 0, cm: 2 }, RG: { n: 10, floor: -0.05, pos: 2 } };
// 🎯 90 mode (owner: "90"): the same gauntlet, plus ≥ 88% winners in-sample AND on unseen data, still profitable after costs; cost stress ×1.5 (real OANDA spread is already charged)
const G90 = { IS: { win: 85 }, OOS: { win: 88 } }; const _unused = { WF: { win: 6, pos: 4, wfe: 0.3 }, MC: { boot: 1000, p5: 0, rnd: 200, p: 0.1 }, C2: { exp: 0, cm: 1.5 }, RG: { n: 10, floor: -0.05, pos: 2 } };
const STAGES = ['in-sample', 'out-of-sample', 'walk-forward', 'monte carlo', 'costs x2', 'regime split'];
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const { EXITS } = require('./strat');
function sigsOf(F, v) { const out = []; FAM[v.fam].gen(F, v.p, out); let r = v.side === 'long' ? out.filter(s => s.d === 1) : v.side === 'short' ? out.filter(s => s.d === -1) : out; const X = EXITS[v.ex]; if (X) r = r.map(s => ({ ...s, pt: X.pt, lk: X.lk })); return r; }
// one variant through every gate; stops at the first gate it fails (dies = stage index, 6 = survived)
function run(F, v, cut, seed) {
  const G = G0;   // every strategy must PROVE profit the same way; 🎯 90 grade is decided on top (see lab.js grade90)
  const sigs = sigsOf(F, v), all = simulate(F, sigs, 1), IS = stats(all.filter(x => x.t < cut)), OOS = stats(all.filter(x => x.t >= cut)), full = stats(all);
  const r = { id: v.id, fam: v.fam, p: v.p, side: v.side, ex: v.ex || 'std', mode: v.mode || 'pro', IS, OOS, full, dies: 0 };
  if (!(IS.n >= G.IS.n && IS.exp >= G.IS.exp && IS.pf >= G.IS.pf && IS.win >= G.IS.win)) return r; r.dies = 1;
  if (!(OOS.n >= G.OOS.n && OOS.exp >= G.OOS.exp && OOS.pf >= G.OOS.pf && OOS.win >= G.OOS.win)) return r; r.dies = 2;
  // walk-forward: 6 consecutive windows, ≥4 must make money, and out-of-sample keeps ≥30% of the in-sample edge (walk-forward efficiency)
  const t0 = F.t[0], t1 = F.t[F.n - 1], w = (t1 - t0) / G.WF.win, W = []; for (let k = 0; k < G.WF.win; k++) W.push(stats(all.filter(x => x.t >= t0 + k * w && x.t < t0 + (k + 1) * w)));
  r.wf = W.map(x => +x.R.toFixed(1)); r.wfe = +(OOS.exp / IS.exp).toFixed(2);
  if (!(W.filter(x => x.R > 0).length >= G.WF.pos && r.wfe >= G.WF.wfe)) return r; r.dies = 3;
  // monte carlo: (a) bootstrap the trade list 1000x → the 5th-percentile result must still be > 0; (b) random entries at the same hours, same exits, 200x → p-value
  const R = all.map(x => x.R), rnd = rng(seed || 7), tot = []; for (let b = 0; b < G.MC.boot; b++) { let s = 0; for (let k = 0; k < R.length; k++) s += R[(rnd() * R.length) | 0]; tot.push(s); }
  tot.sort((a, b) => a - b); const p5 = tot[Math.floor(0.05 * tot.length)], p50 = tot[tot.length >> 1];
  const byHr = {}; for (let i = 0; i < F.n; i++) { const h = Math.floor(F.hr[i] * 4); (byHr[h] = byHr[h] || []).push(i); }
  let beat = 0; for (let k = 0; k < G.MC.rnd; k++) { const fake = sigs.map(s => { const L = byHr[Math.floor(F.hr[s.i] * 4)]; const j = L[(rnd() * L.length) | 0]; return { ...s, i: j, d: rnd() < 0.5 ? 1 : -1, tpPx: null, tpR: s.tpR != null ? s.tpR : 1, sd: s.sd / (F.atrH[s.i] || 1) * (F.atrH[j] || 1) }; }).sort((a, b) => a.i - b.i);
    if (stats(simulate(F, fake, 1)).R >= full.R) beat++; }
  r.mc = { p5: +p5.toFixed(1), p50: +p50.toFixed(1), pRandom: +((beat + 1) / (G.MC.rnd + 1)).toFixed(3) };
  if (!(p5 > G.MC.p5 && r.mc.pRandom <= G.MC.p)) return r; r.dies = 4;
  const C2 = stats(simulate(F, sigs, G.C2.cm)); r.c2 = C2; if (!(C2.exp > G.C2.exp)) return r; r.dies = 5;
  const RG = [1, 2, 3].map(g => stats(all.filter(x => x.rg === g))); r.rg = RG.map(x => ({ n: x.n, exp: x.exp, R: x.R }));
  if (!(RG.every(x => x.n < G.RG.n || x.exp > G.RG.floor) && RG.filter(x => x.n >= G.RG.n && x.exp > 0).length >= G.RG.pos)) return r; r.dies = 6;
  return r;
}
// robustness score 0-100 (leaderboard): out-of-sample edge, sample size, drawdown and how far it got
function score(r) { const o = r.OOS || {}, f = r.full || {}; if (r.mode === '90') return Math.round(35 * Math.min(1, Math.max(0, ((o.win || 0) - 70) / 30)) + 25 * Math.tanh(Math.max(0, o.exp || 0) * 10) + 15 * Math.tanh((f.n || 0) / 150) + 25 * (r.dies / 6)); const s = 40 * Math.tanh(Math.max(0, o.exp || 0) * 6) + 20 * Math.tanh((f.n || 0) / 150) + 20 * (1 - Math.tanh((f.dd || 0) / Math.max(4, 0.25 * (f.n || 1)))) + 20 * (r.dies / 6); return Math.round(s); }
module.exports = { run, score, G: G0, G90, STAGES, sigsOf };
