'use strict';
/* v2.2.17 🖤 OBSIDIAN 98 · PLAN GEOMETRY GATE — the one authority for the levels every 98 desk, the forming scan
   and the win history use. Owner (14 Dec): "There is no tp 2 and yet is it reproducing an old alert claiming today"
   and "Whatever you are doing shouldn't repeat on any instruments l lost money because of that".
   Root cause: every plan was built from the raw structural risk rk = |entry − structural stop|:
     stop = entry ∓ slx·rk       → slx 40 on metals 15m turned a small structural risk into a 34–70 % stop
                                   (live XAGUSD: entry 42.696, stop 57.3446 = +34.3 % — 60+ ATR away)
     T1   = entry ± (q1·rk + cp) → when rk was small next to the cost, T1 sat INSIDE the cost
                                   (0.035 % vs 0.14 % round trip — a 'win' that is a loss after the spread)
   and a plan with NO liquidity target (tp null) was still alerted, pushed and later written into WIN HISTORY as a win.
   This module makes the geometry sane for every market class and refuses a plan that has no real target:
     • the stop may never be further than the class cap
       (metals 8 % · energy 6 % · crypto 15 % · indices 8 % · forex 3 % · stocks 10 % · other 10 %)
     • T1 must clear at least 2× the round-trip cost — it is raised to that floor, never left inside the cost
     • TP2 must exist and must sit BEYOND T1 — no target, no trade, no alert, no win.
   Nothing about the entry rule changed: the setup is still the 98 sweep + displacement + FVG on the closed candle. */
const CAP = { metals: 8, energy: 6, crypto: 15, indices: 8, stocks: 10, forex: 3, synthetic: 10, other: 10 };
const CF = { XAUUSD: 0.0004, XAGUSD: 0.0012, XPTUSD: 0.003, XPDUSD: 0.0045, USOIL: 0.0012, UKOIL: 0.0012 };
/* round-trip cost as a fraction of the price — the same tables the desks carry (d98/plan.js SPR, m98 COINS, c98 0.14 %) */
const SPR = { EURUSD: .00012, GBPUSD: .00016, USDJPY: .014, AUDUSD: .00014, USDCAD: .00018, USDCHF: .00018, NZDUSD: .00018, EURGBP: .00015, EURJPY: .02, GBPJPY: .03, AUDJPY: .02, CADJPY: .025, CHFJPY: .03, NZDJPY: .025, EURAUD: .0003, EURCAD: .0003, EURCHF: .0002, EURNZD: .0004, GBPAUD: .0004, GBPCAD: .0004, GBPCHF: .0004, GBPNZD: .0005, AUDCAD: .00025, AUDCHF: .00025, AUDNZD: .0003, NZDCAD: .0003, NZDCHF: .0003, CADCHF: .00025, USDSGD: .00019, XAUUSD: .40, XAGUSD: .035, USOIL: .05, UKOIL: .05 };
function clsOf(sym) {
  const s = String(sym || '');
  if (/^X(AU|AG|PT|PD|CU)USD$/.test(s)) return 'metals';
  if (/^(USOIL|UKOIL|NATGAS)$/.test(s)) return 'energy';
  if (/^(BTC|ETH|SOL|XRP|LTC|BNB|DOGE|ADA)USD$/.test(s)) return 'crypto';
  if (/^(US30|NAS100|SPX500|GER40|UK100|JP225|HK50)$/.test(s)) return 'indices';
  if (/^[A-Z]{6}$/.test(s) && !/^X/.test(s)) return 'forex';
  return 'other';
}
const capOf = sym => CAP[clsOf(sym)] || 10;
function costFrac(sym, e) {
  const s = String(sym || ''), c = clsOf(s), p = (+e > 0 ? +e : 1);
  if (c === 'crypto') return 0.0014;
  if (CF[s] != null) return CF[s];
  return ((SPR[s] != null ? SPR[s] : p * 0.0003) / p) + 0.0001;
}
/* fix(sym, e, side, rk, slx, q1, cp) → { slx, q1, sl, p1, slPct, t1Pct } with the stop inside the class cap and
   T1 at least 2× the cost away. Returns null when there is no usable geometry at all. */
function fix(sym, e, side, rk, slx, q1, cp) {
  if (!(+e > 0) || !(+rk > 0) || !(+slx > 0) || !(+q1 > 0)) return null;
  cp = +cp > 0 ? +cp : 0;
  const cap = capOf(sym), maxSl = cap * e / 100;
  let s = +slx, slDist = s * rk;
  if (slDist > maxSl) { slDist = maxSl; s = maxSl / rk; }
  let d1 = +q1 * rk + cp, q = +q1;
  const need = 2 * cp;                       /* T1 must clear twice the round-trip cost */
  if (d1 < need) { d1 = need; q = Math.max(q, cp / rk); }
  return { slx: s, q1: q, sl: e - side * slDist, p1: e + side * d1, slPct: 100 * slDist / e, t1Pct: 100 * d1 / e };
}
/* ok(sym, e, side, sl, p1, tp) → the plan is publishable: a real TP2 beyond T1, T1 on the right side of entry,
   the stop on the other side and inside the class cap. */
function ok(sym, e, side, sl, p1, tp) {
  e = +e; sl = +sl; p1 = +p1; tp = tp == null ? null : +tp;
  if (!(e > 0) || !(sl > 0) || !(p1 > 0) || tp == null || !isFinite(tp)) return false;
  if (!((tp - p1) * side > 0)) return false;
  if (!((p1 - e) * side > 0)) return false;
  if (!((e - sl) * side > 0)) return false;
  return (100 * Math.abs(e - sl) / e) <= capOf(sym) + 1e-9;
}
module.exports = { CAP, SPR, CF, clsOf, capOf, costFrac, fix, ok };
