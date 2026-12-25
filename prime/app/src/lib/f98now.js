'use strict';
/* v2.0.46 ⏳ OBSIDIAN 98 · FORMING NOW — owner: "Forming is supposed to be active always" → "Forming on obsidian 98".
   Shows the SNIPER X 98 set-ups that are being BUILT on every Obsidian market, before they fire, closest first.
   Watch-list only: nothing here is a trade. A trade is sent only when the full setup completes on a closed candle
   and passes the lane's own filter — exactly the original rules, so the win rate of the signals is unchanged.
   Stages (same pieces as sniper90.detect):
     1. liquidity sweep: a candle pierced a swing high/low by ≥0.2 ATR and closed back       → 30–66 %
     2. + displacement: a candle with a body ≥ 0.8 ATR in the trade direction (last closed)   → 75–95 %  (fires when the next candle leaves a fair-value gap) */
const SN = require('../d98/sniper90'), CC = require('./chartcheck'), P = SN.P, O98 = require('./o98plan');   /* v2.2.17 */

function one(C, o) { try {
  const n = C.length - 1; if (n < 120) return null; const A = SN.atrA(C), a = A[n]; if (!(a > 0)) return null;
  const sw = SN.swingIdx(C, n, P.K), out = []; const done = SN.detect(C, n, A, null);   /* a setup that completed on this candle is a signal, not forming */
  for (const side of [1, -1]) {
    /* v2.0.49 ⭐ A+ READY (owner: "Locked forming with highest quality scores"): every 98 rule already passes except the last one —
       add a hypothetical next candle that leaves only the MINIMUM fair-value gap and run the real detector. If it fires, the set-up is A+ READY:
       the next closed candle decides. Checked BEFORE the watch-list's own rough filters (those use the close, the real signal uses the order block). */
    if (!(done && done.side === side) && (C[n].c - C[n].o) * side >= P.body * a && n >= 2) { try { const e0 = side > 0 ? C[n - 1].h + 0.12 * a : C[n - 1].l - 0.12 * a, op = side > 0 ? Math.max(C[n].c, e0) : Math.min(C[n].c, e0), dt = C[n].t - C[n - 1].t;
        const fk = side > 0 ? { t: C[n].t + dt, o: op, l: e0, h: op + 0.3 * a, c: op + 0.15 * a } : { t: C[n].t + dt, o: op, h: e0, l: op - 0.3 * a, c: op - 0.15 * a };
        const C2 = C.slice(-420).concat([fk]), gR = SN.detect(C2, C2.length - 1, SN.atrA(C2), null), entry = C[n].c;
        if (gR && gR.side === side && Math.abs(gR.sweep.ext - gR.sweep.lvl) / gR.atr >= P.minDepth) { const rk2 = (entry - gR.sl) * side;
          const DX2 = o.adx ? (CC.adx(C).ADX[n] || 0) : 0, E2 = o.ema ? CC.ema(C.map(b => b.c), o.ema)[n] : null;
          const lg = { side, adx: DX2, rr: gR.rr, chase: 0, tr800: E2 != null && o.ema === 800 ? Math.sign(entry - E2) : 0, tr50: E2 != null && o.ema === 50 ? Math.sign(entry - E2) : 0 };
          if (rk2 > 0 && (gR.tp - entry) * side > 0 && (!o.ok || o.ok(lg))) { const _fx = o.sym ? O98.fix(o.sym, entry, side, rk2, o.slx, o.q1, O98.costFrac(o.sym, entry) * entry) : null; const ready = { entry, sl: _fx ? _fx.sl : entry - side * o.slx * rk2, p1: _fx ? _fx.p1 : entry + side * o.q1 * rk2, tp: gR.tp, rr: +gR.rr.toFixed(2) };   /* v2.2.17 */
            out.push({ side, pct: 95, grade: 'A+', ready, stage: 'sweep ✓ · displacement ✓ · every rule ✓ except the last gap', wait: ['the next candle to leave a fair-value gap' + (/4 agents/.test(o.lane || '') ? ' · the 4 agents say GO' : '')], swept: gR.sweep.lvl, sweptT: gR.sweep.t, entry, sl: ready.sl, p1: ready.p1, tp: gR.tp, t: C[n].t }); continue; } } } catch (e) { } }
    const SW = side > 0 ? sw.L : sw.H; let s = -1, lvl = null;
    for (let x = n; x >= n - P.look + 1 && s < 0; x--) for (let q = SW.length - 1; q >= 0; q--) { const z = SW[q]; if (z + P.K >= x) continue; if (x - z > P.swAge) break;
      const lv = side > 0 ? C[z].l : C[z].h, ax = A[x] || a; if (side > 0 ? C[x].l < lv && C[x].c > lv && (lv - C[x].l) >= P.minDepth * ax : C[x].h > lv && C[x].c < lv && (C[x].h - lv) >= P.minDepth * ax) { s = x; lvl = lv; break; } }
    if (s < 0 || (done && done.side === side)) continue;
    let ext = side > 0 ? Infinity : -Infinity; for (let x = s; x <= n; x++) ext = side > 0 ? Math.min(ext, C[x].l) : Math.max(ext, C[x].h);
    if (side > 0 ? C[n].c < lvl : C[n].c > lvl) continue;   /* price fell back through the swept level: setup gone */
    const body = x => (C[x].c - C[x].o) * side; let best = 0; for (let x = s; x <= n; x++) best = Math.max(best, body(x) / (A[x] || a));
    const dispNow = body(n) >= P.body * a;
    const entry = C[n].c, slS = ext - side * P.slBuf * a, risk = Math.abs(entry - slS); if (!(risk > 0.3 * a) || risk > 4 * a) continue;
    let rh = -Infinity, rl = Infinity; for (let x = Math.max(0, n - P.pdN); x <= n; x++) { rh = Math.max(rh, C[x].h); rl = Math.min(rl, C[x].l); } const pdOk = side > 0 ? entry <= (rh + rl) / 2 : entry >= (rh + rl) / 2;
    const OP = side > 0 ? sw.H : sw.L; let tp = null; for (let q = OP.length - 1; q >= 0 && n - OP[q] <= P.tpLook; q--) { const p = side > 0 ? C[OP[q]].h : C[OP[q]].l; if ((p - entry) * side >= P.minRR * risk && (tp == null || (p - tp) * side < 0)) tp = p; }
    const DX = o.adx ? (CC.adx(C).ADX[n] || 0) : null, E = o.ema ? CC.ema(C.map(b => b.c), o.ema)[n] : null;
    const g = { side, adx: DX || 0, rr: tp != null ? Math.abs(tp - entry) / risk : 0, chase: 0, tr800: E != null && o.ema === 800 ? Math.sign(entry - E) : 0, tr50: E != null && o.ema === 50 ? Math.sign(entry - E) : 0 };
    if (o.ok && !o.ok(g)) continue;   /* the lane would skip it anyway → not shown */
    const pct = dispNow ? 75 + (pdOk ? 10 : 0) + (tp != null ? 10 : 0) : 30 + Math.round(20 * Math.min(1, best / P.body)) + (pdOk ? 8 : 0) + (tp != null ? 8 : 0);   /* stage 1: 30–66 % · stage 2: 75–95 % */
    const wait = []; if (!dispNow) wait.push(`a strong ${side > 0 ? 'bullish' : 'bearish'} candle (body ≥ ${(P.body * a).toFixed(o.dp)})`); wait.push(dispNow ? 'the next candle to leave a fair-value gap' : 'then a fair-value gap');
    if (!pdOk) wait.push(side > 0 ? 'price back in the discount half' : 'price back in the premium half'); if (tp == null) wait.push('a liquidity target ≥ 2R away');
    const _fx2 = o.sym ? O98.fix(o.sym, entry, side, risk, o.slx, o.q1, O98.costFrac(o.sym, entry) * entry) : null; const sl = _fx2 ? _fx2.sl : entry - side * o.slx * risk, p1 = _fx2 ? _fx2.p1 : entry + side * o.q1 * risk;   /* v2.2.17 */
    out.push({ side, pct, grade: dispNow ? 'B' : 'C', ready: null, stage: dispNow ? 'sweep ✓ · displacement ✓' : 'sweep ✓', wait, swept: lvl, sweptT: C[s].t, entry, sl, p1, tp, t: C[n].t });
  }
  return out.sort((x, y) => (y.ready ? 1000 : 0) + y.pct - ((x.ready ? 1000 : 0) + x.pct))[0] || null; } catch (e) { return null; } }

module.exports = { one };
