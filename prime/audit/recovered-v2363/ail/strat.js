// 🧬 AI LAB · STRATEGY COMPILER — idea → SPEC → CODE (a compiled signal function) → TESTS → PARAM GRID.
// Every family reads only CLOSED bars (index ≤ i) and enters at the NEXT bar's open → no look-ahead by construction (the Critic re-checks it).
// Costs: the bar's real OANDA spread + slippage (10% of spread each side) are charged on every trade; cost stress = x2.
'use strict';
const H1 = 36e5;
const inWin = (F, i, from, hrs) => { const hr = F.hr[i], s = from === 'lo' ? F.lo[i] : from === 'ny' ? F.ny[i] : from; return hr >= s && hr < s + hrs; };
const grid = o => Object.entries(o).reduce((acc, [k, vs]) => acc.flatMap(a => vs.map(v => ({ ...a, [k]: v }))), [{}]);
const trendOk = (F, i, d, m) => m === 'any' || (m === 'with' ? F.hTr[i] === d : F.hTr[i] === -d);
const regOk = (F, i, m) => m === 'any' || (m === 'trend' ? F.rg[i] === 1 : m === 'range' ? F.rg[i] === 2 : m === 'calm' ? F.rg[i] !== 3 : true);

const FAM = {
  ASIA_BRK: { name: 'Asia range breakout', idea: 'Buy/sell when price breaks the Asia range after the London open and volatility is expanding.',
    grid: { trend: ['any', 'with'], atrX: [0, 1, 1.2], stop: ['range', 1, 1.5], tp: [1, 1.5, 2, 3], win: [3, 5], ts: [8, 16] },
    gen(F, p, out) { let day = -1; for (let i = 2; i < F.n; i++) { const dd = Math.floor(F.t[i] / 864e5); if (dd === day || !inWin(F, i, 'lo', p.win) || !(F.asH[i] > F.asL[i])) continue;
      for (const d of [1, -1]) { const L = d === 1 ? F.asH[i] : F.asL[i]; if (!(d === 1 ? F.c[i] > L && F.c[i - 1] <= L : F.c[i] < L && F.c[i - 1] >= L)) continue;
        if (p.atrX && F.atr[i] < p.atrX * F.atrL[i]) continue; if (!trendOk(F, i, d, p.trend)) continue;
        const sd = p.stop === 'range' ? Math.abs(F.c[i] - (d === 1 ? F.asL[i] : F.asH[i])) : p.stop * F.atrH[i]; out.push({ i, d, sd, tpR: p.tp, ts: p.ts }); day = dd; break; } } } },
  ASIA_FADE: { name: 'Asia range fade', idea: 'Fade a false break of the Asia range: wick through, close back inside → back to the range.',
    grid: { buf: [0.2, 0.5, 1], tp: ['mid', 'opp', 1, 1.5], reg: ['any', 'range'], win: [3, 5], ts: [6, 12] },
    gen(F, p, out) { let day = -1; for (let i = 2; i < F.n; i++) { const dd = Math.floor(F.t[i] / 864e5); if (dd === day || !inWin(F, i, 'lo', p.win) || !(F.asH[i] > F.asL[i]) || !regOk(F, i, p.reg)) continue;
      for (const d of [-1, 1]) { const L = d === -1 ? F.asH[i] : F.asL[i]; if (!(d === -1 ? F.h[i] > L && F.c[i] < L : F.l[i] < L && F.c[i] > L)) continue;
        const ext = d === -1 ? F.h[i] : F.l[i], sd = Math.abs(F.c[i] - ext) + p.buf * F.atr[i], mid = (F.asH[i] + F.asL[i]) / 2, opp = d === -1 ? F.asL[i] : F.asH[i];
        out.push({ i, d, sd, tpPx: p.tp === 'mid' ? mid : p.tp === 'opp' ? opp : null, tpR: typeof p.tp === 'number' ? p.tp : null, ts: p.ts }); day = dd; break; } } } },
  LONDON_ORB: { name: 'London opening-range breakout', idea: 'Trade the break of the first minutes of London.',
    grid: { orb: [2, 4, 8], trend: ['any', 'with'], stop: ['or', 1], tp: [1, 1.5, 2, 3], win: [2, 4], ts: [6, 12] },
    gen(F, p, out) { orb(F, p, out, 'lo'); } },
  NY_ORB: { name: 'New York opening-range breakout', idea: 'Trade the break of the first minutes of the New York open.',
    grid: { orb: [2, 4, 8], trend: ['any', 'with'], stop: ['or', 1], tp: [1, 1.5, 2, 3], win: [2, 4], ts: [4, 8] },
    gen(F, p, out) { orb(F, p, out, 'ny'); } },
  PDHL_BRK: { name: "Yesterday's high/low breakout", idea: "Trade a close through yesterday's high/low, with the 1H trend.",
    grid: { trend: ['with', 'any'], reg: ['any', 'trend'], stop: [1, 1.5, 2], tp: [1, 2, 3], ts: [12, 24] },
    gen(F, p, out) { let day = -1; for (let i = 2; i < F.n; i++) { const dd = Math.floor(F.t[i] / 864e5); if (dd === day || !(F.pdH[i] > 0) || !regOk(F, i, p.reg)) continue;
      for (const d of [1, -1]) { const L = d === 1 ? F.pdH[i] : F.pdL[i]; if (!(d === 1 ? F.c[i] > L && F.c[i - 1] <= L : F.c[i] < L && F.c[i - 1] >= L) || !trendOk(F, i, d, p.trend)) continue;
        out.push({ i, d, sd: p.stop * F.atrH[i], tpR: p.tp, ts: p.ts }); day = dd; break; } } } },
  EMA_PULL: { name: 'Trend pullback to the EMA', idea: '1H trend up/down; price pulls back to the 15m EMA and closes back with the trend.',
    grid: { ema: [20, 50], stop: [1, 1.5, 2], tp: [1, 1.5, 2, 3], ses: ['all', 'lonny'], ts: [8, 24] },
    gen(F, p, out) { const E = p.ema === 20 ? F.ema20 : F.ema50; let last = -1e9; for (let i = 2; i < F.n; i++) { const d = F.hTr[i]; if (!d || i - last < 8) continue;
      if (p.ses === 'lonny' && !(F.hr[i] >= F.lo[i] && F.hr[i] < F.ny[i] + 3)) continue;
      if (d === 1 ? F.l[i] <= E[i] && F.c[i] > E[i] && F.c[i] > F.o[i] : F.h[i] >= E[i] && F.c[i] < E[i] && F.c[i] < F.o[i]) { out.push({ i, d, sd: p.stop * F.atrH[i], tpR: p.tp, ts: p.ts }); last = i; } } } },
  MR_BAND: { name: 'Bollinger mean reversion', idea: 'In a range, fade a close outside the band back to the mean.',
    grid: { k: [2, 2.5, 3], reg: ['any', 'range', 'calm'], tp: ['mean', 1], stop: [1, 1.5, 2, 3], ts: [8, 24] },
    gen(F, p, out) { let last = -1e9; for (let i = 21; i < F.n; i++) { if (i - last < 8 || !regOk(F, i, p.reg) || !(F.bbs[i] > 0)) continue;
      const z = (F.c[i] - F.bbm[i]) / F.bbs[i]; if (Math.abs(z) < p.k) continue; const d = z > 0 ? -1 : 1;
      out.push({ i, d, sd: p.stop * F.atrH[i], tpPx: p.tp === 'mean' ? F.bbm[i] : null, tpR: p.tp === 'mean' ? null : p.tp, ts: p.ts }); last = i; } } },
  DONCH: { name: 'Donchian channel breakout', idea: 'Classic trend following: buy an N-hour high, sell an N-hour low.',
    grid: { N: [20, 55, 100], reg: ['any', 'trend'], stop: [1.5, 2, 3], tp: [2, 3, 4], ts: [48, 120] },
    gen(F, p, out) { const H = F.H; let lastK = -1; for (let i = 1; i < F.n; i++) { const k = F.hIdx[i]; if (k < p.N + 1 || k === lastK || !regOk(F, i, p.reg)) continue;
      if (F.hIdx[i - 1] === k) continue;   // only on the first 15m bar after a 1H close
      let hi = -Infinity, lo = Infinity; for (let j = k - p.N; j < k; j++) { hi = Math.max(hi, H.h[j]); lo = Math.min(lo, H.l[j]); }
      const d = H.c[k] > hi ? 1 : H.c[k] < lo ? -1 : 0; if (!d) continue; out.push({ i, d, sd: p.stop * H.atr[k], tpR: p.tp, ts: p.ts }); lastK = k; } } },
  RSI2: { name: 'RSI(2) pullback in trend', idea: "Connors: buy a 1H RSI(2) dip in an uptrend, sell a spike in a downtrend.",
    grid: { lo: [5, 10, 15], stop: [1.5, 2, 3], tp: [0.5, 1, 1.5], ts: [12, 24, 48] },
    gen(F, p, out) { let lastK = -1; for (let i = 1; i < F.n; i++) { const k = F.hIdx[i]; if (k < 10 || k === lastK || F.hIdx[i - 1] === k) continue; const d = F.hTr[i]; if (!d) continue;
      const r = F.H.rsi2[k]; if (d === 1 ? r < p.lo : r > 100 - p.lo) { out.push({ i, d, sd: p.stop * F.H.atr[k], tpR: p.tp, ts: p.ts }); lastK = k; } } } },
  SQUEEZE: { name: 'Volatility squeeze breakout', idea: 'After the 1H Bollinger width is in its lowest percentile, trade the break of the band.',
    grid: { pct: [0.1, 0.2], trend: ['any', 'with'], stop: [1, 1.5, 2], tp: [1.5, 2, 3], ts: [24, 48] },
    gen(F, p, out) { let lastK = -1; for (let i = 21; i < F.n; i++) { const k = F.hIdx[i]; if (k < 205 || k === lastK || F.hIdx[i - 1] === k) continue; if (F.H.bbwP[k - 1] > p.pct) continue;
      const c = F.H.c, m = c.slice(k - 19, k + 1).reduce((s, x) => s + x, 0) / 20, sd = Math.sqrt(c.slice(k - 19, k + 1).reduce((s, x) => s + (x - m) ** 2, 0) / 20), d = c[k] > m + 2 * sd ? 1 : c[k] < m - 2 * sd ? -1 : 0;
      if (!d || !trendOk(F, i, d, p.trend)) continue; out.push({ i, d, sd: p.stop * F.H.atr[k], tpR: p.tp, ts: p.ts }); lastK = k; } } },
};
function orb(F, p, out, from) { let day = -1, oh = -Infinity, ol = Infinity, cnt = 0, od = -1;
  for (let i = 1; i < F.n; i++) { const dd = Math.floor(F.t[i] / 864e5), s = from === 'lo' ? F.lo[i] : F.ny[i], hr = F.hr[i];
    if (dd !== od) { od = dd; oh = -Infinity; ol = Infinity; cnt = 0; }
    if (hr >= s && cnt < p.orb) { oh = Math.max(oh, F.h[i]); ol = Math.min(ol, F.l[i]); cnt++; continue; }
    if (cnt < p.orb || dd === day || !(hr >= s && hr < s + p.win)) continue;
    for (const d of [1, -1]) { const L = d === 1 ? oh : ol; if (!(d === 1 ? F.c[i] > L && F.c[i - 1] <= L : F.c[i] < L && F.c[i - 1] >= L) || !trendOk(F, i, d, p.trend)) continue;
      const sd = p.stop === 'or' ? Math.max(oh - ol, 0.3 * F.atrH[i]) : p.stop * F.atrH[i]; out.push({ i, d, sd, tpR: p.tp, ts: p.ts }); day = dd; break; } } }

// SIMULATOR: one trade at a time · entry next bar open ± half spread + slippage · SL first if SL and TP share a bar (conservative) · time stop
// one bar of trade management — shared by the backtest AND the live paper loop, so paper = backtest by construction
// high-win exits (🎯 90 mode): bank HALF at pt×risk, move the stop to entry + lk×risk (the trade can no longer lose), the rest runs to the target
function step(F, j, o) { const d = o.d, lo = F.l[j], hi = F.h[j];
  if (d === 1 ? lo <= o.sl : hi >= o.sl) return { x: o.sl, why: o.part ? 'break-even+ stop · ½ banked earlier' : 'stop loss' };
  if (o.pt && !o.part) { const p1 = o.e + d * o.pt * o.risk; if (o.tp == null || (o.tp - p1) * d > 0) { if (d === 1 ? hi >= p1 : lo <= p1) { o.part = true; o.p1 = p1; o.bank = 0.5 * o.pt; o.sl = o.e + d * o.lk * o.risk; o.partAt = F.t[j];
      if (d === 1 ? lo <= o.sl : hi >= o.sl) return { x: o.sl, why: 'break-even+ stop · ½ banked earlier' }; } } }
  if (o.tp != null && (d === 1 ? hi >= o.tp : lo <= o.tp)) return { x: o.tp, why: 'target' };
  if (F.t[j] >= o.ts) return { x: F.c[j], why: 'time stop' };
  return null; }
const rOf = (o, x, cost) => { const rest = (x - o.e) * o.d / o.risk; return (o.part ? o.bank + 0.5 * rest : rest) - cost / o.risk; };
function simulate(F, sigs, cm = 1, from = 0, to = Infinity) {
  const T = []; let busyTo = -1;
  for (const s of sigs) { const e0 = s.i + 1; if (e0 >= F.n || F.t[e0] < from || F.t[e0] >= to || e0 <= busyTo || !(s.sd > 0)) continue;
    const d = s.d, e = F.o[e0], risk = s.sd, tp = s.tpPx != null ? s.tpPx : s.tpR != null ? e + d * s.tpR * risk : null;
    if (tp != null && (tp - e) * d < 0.2 * risk) continue;   // target already behind price
    const cost = cm * F.sp[e0] * 1.2, o = { d, e, risk, sl: e - d * risk, tp, ts: F.t[e0] + s.ts * H1, pt: s.pt || 0, lk: s.lk || 0 }; let ex = null, j = e0;
    for (; j < F.n; j++) { ex = step(F, j, o); if (ex) break; }
    if (!ex) break; busyTo = j;
    T.push({ t: F.t[e0], t1: F.t[j], d, R: rOf(o, ex.x, cost), cR: cost / risk, rg: F.rg[e0], part: !!o.part });
  }
  return T;
}
function stats(T) { const n = T.length; if (!n) return { n: 0, exp: 0, pf: 0, win: 0, R: 0, dd: 0 }; let gp = 0, gl = 0, R = 0, pk = 0, dd = 0, w = 0;
  for (const x of T) { R += x.R; if (x.R > 0) { gp += x.R; w++; } else gl -= x.R; pk = Math.max(pk, R); dd = Math.max(dd, pk - R); }
  return { n, exp: +(R / n).toFixed(4), pf: +(gl ? gp / gl : gp ? 9 : 0).toFixed(3), win: +(100 * w / n).toFixed(1), R: +R.toFixed(2), dd: +dd.toFixed(2) }; }
function spec(fam, p, sym) { const f = FAM[fam]; return [`# ${f.name}`, `idea: "${f.idea}"`, `market: ${sym} · tf: M15 (+H1 context)`, ...Object.entries(p).map(([k, v]) => `${k}: ${v}`), 'entry: next bar open (no look-ahead)', 'risk: fixed % per trade', 'costs: real spread + slippage'].join('\n'); }
const EXITS = { std: null, hw10: { pt: 0.1, lk: 0.03 }, hw15: { pt: 0.15, lk: 0.05 }, hw20: { pt: 0.2, lk: 0.1 }, hw30: { pt: 0.3, lk: 0.15 }, hw50: { pt: 0.5, lk: 0.2 } };
module.exports = { FAM, grid, simulate, stats, spec, step, rOf, EXITS };
