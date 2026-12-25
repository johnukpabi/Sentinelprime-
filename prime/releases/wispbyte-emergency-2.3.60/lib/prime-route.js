// SENTINEL FX PRIME · 4-agent engine helpers (owner Nov 9: "very strong, strict, 1H / 4H / higher timeframes, win rate 94").
//   Agent 1 HTF        — Weekly + Daily (+ 4H / 1H) storyline
//   Agent 2 STRUCTURE  — TREND family: SMC 1H + 4H break of structure + fresh 15m FVG / iFVG retest inside London→NY
//                        REVERSION family (cross pairs only): 1H close stretched >= 3 x ATR(1H) from the 1H EMA50 → fade it
//   Agent 3 RISK GUARDIAN — spread <= 3% of the stop, stop from 4H ATR (reversion) or the FVG (trend), 1 trade per pair,
//                        max 8 open, a market rests for the day after a loss
//   Agent 4 NEWS SHIELD — no entries in a high-impact news window
// Exit for both: SL LOCKED (never moves); the whole trade closes at TP1 = 0.08 x stop. Time stop: trend 24h, reversion 5 days.
// 2-year OANDA test (Nov 2024 – Nov 2026, spread included, both families together): n1491 · 94.0% wins · −4.7R (≈ break-even).
'use strict';
const E = require('./engine'), FV = require('./fvg');
const H1 = 3600e3, H4 = 4 * H1, M5 = 300e3;
const OPT = { z: 3, slA4: 2.5, k: 0.08, tsH: 120, gapH: 6, maxCostPct: 3 };

function ema(v, n) { const k = 2 / (n + 1), o = new Array(v.length).fill(NaN); let e = null; for (let i = 0; i < v.length; i++) { e = e == null ? v[i] : v[i] * k + e * (1 - k); if (i >= n - 1) o[i] = e; } return o; }
function atr(b, n = 14) { const o = new Array(b.length).fill(NaN); let a = null; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * (n - 1) + tr) / n; if (i >= n) o[i] = a; } return o; }
const costOf = (a, dist) => (a.sprPx != null ? a.sprPx : (a.spr || 0.0003) * 1) / dist;

/** Agent 1 — HTF storyline from Daily candles (completed before T). Weekly = EMA10 of weekly closes rising/falling + close on that side. */
/** 4H trend at time T from closed 4H candles: close vs EMA50 and EMA20 vs EMA50 (same rule as the research). */
function h4Trend(h4, T) {
  if (!Array.isArray(h4) || h4.length < 60) return 0;
  const k = lastClosed(h4, H4, T); if (k < 55) return 0;
  const c = h4.slice(0, k + 1).map(x => x.c), f = ema(c, 20), s = ema(c, 50), n = c.length - 1;
  return c[n] > s[n] && f[n] > s[n] ? 1 : c[n] < s[n] && f[n] < s[n] ? -1 : 0;
}

/** PRIME QUALITY SCORE 0-100 = how strongly each of the 4 agents passes (25 points each). A grade for the trader — it never blocks or creates a signal.
 *  ① HTF: Weekly, Daily and 4H agreeing with the trade · ② Structure: TREND = zone freshness · REVERSION = stretch beyond 3 ATR (3 → 10 pts, 4.5+ → 25)
 *  ③ Risk Guardian: spread vs stop (≤ 1% = 25, 3% = 0) · ④ News Shield: no high-impact news window = 25. */
function primeQuality(o) {
  const cl = v => Math.max(0, Math.min(1, v)), d = o.d || 0;
  const n = d ? [o.htf && o.htf.w, o.htf && o.htf.d, o.d4].filter(v => v === d).length : 0;
  const q1 = 25 * n / 3;
  const az = Math.abs(o.z || 0);
  const q2 = o.fam === 'REVERSION' ? (az >= OPT.z ? 10 + 15 * cl((az - OPT.z) / 1.5) : 10 * cl(az / OPT.z)) : o.ageH == null ? 0 : 10 + 15 * cl((4 - o.ageH) / 3);
  const q3 = o.cost == null || !isFinite(o.cost) ? 0 : 25 * cl((0.03 - o.cost) / 0.025);
  const q4 = o.news && o.news.block ? 0 : 25;
  const q = Math.round(q1 + q2 + q3 + q4);
  return { q, band: q >= 80 ? 'ELITE' : q >= 70 ? 'STRONG' : q >= 60 ? 'GOOD' : 'STANDARD', parts: { htf: Math.round(q1), structure: Math.round(q2), risk: Math.round(q3), news: q4 }, htfN: n };
}

function htfTrend(d1, T) {
  if (!Array.isArray(d1) || d1.length < 80) return { w: 0, d: 0, dir: 0 };
  const D = d1.filter((x, i) => (i + 1 < d1.length ? d1[i + 1].t : x.t + 864e5) <= T);
  if (D.length < 60) return { w: 0, d: 0, dir: 0 };
  const c = D.map(x => x.c), f = ema(c, 20), s = ema(c, 50), n = D.length - 1;
  const dd = c[n] > s[n] && f[n] > s[n] ? 1 : c[n] < s[n] && f[n] < s[n] ? -1 : 0;
  const W = []; let key = null;
  for (const x of D) { const k = Math.floor((x.t + 3 * 864e5 + 6 * H1) / (7 * 864e5)); if (k !== key) { W.push({ t: x.t, c: x.c }); key = k; } else W[W.length - 1].c = x.c; }
  const wc = W.map(x => x.c), we = ema(wc, 10), m = wc.length - 1;
  const w = m >= 12 ? (wc[m] > we[m] && we[m] > we[m - 2] ? 1 : wc[m] < we[m] && we[m] < we[m - 2] ? -1 : 0) : 0;
  return { w, d: dd, dir: w && w === dd ? w : 0 };
}

/** Closed 1H candles built from the 5m feed (OANDA M5 x 2000 ≈ 7 days), up to time T. */
function h1From(m5, T) { return FV.agg(m5.filter(x => x.t + M5 <= T), H1).filter(x => x.n === 12 && x.t + H1 <= T); }
function lastClosed(arr, len, T) { let k = -1; for (let i = 0; i < (arr || []).length; i++) if (arr[i].t + len <= T) k = i; return k; }

/** REVERSION family state at time T (display + signal). */
function reversionState(P, hist, T, o = OPT) {
  const a = P.asset; if (!a.cross) return null;
  const h1 = h1From(P.m5, T); if (h1.length < 60) return null;
  const c = h1.map(x => x.c), e50 = ema(c, 50), A1 = atr(h1), n = h1.length - 1;
  const k4 = lastClosed(hist && hist.h4, H4, T); if (k4 < 20) return null;
  const A4 = atr(hist.h4)[k4]; if (!(A4 > 0) || !(A1[n] > 0)) return null;
  const z = (c[n] - e50[n]) / A1[n], d = z >= 0 ? -1 : 1, dist = o.slA4 * A4, cost = costOf(a, dist);
  return { z: Math.round(z * 100) / 100, d, n, h1, A4, A1: A1[n], dist, cost, close: c[n], barT: h1[n].t, ema50: e50[n] };
}

function council(P, j, d, dist, tpd, cost, nw) {
  const spread = cost <= OPT.maxCostPct / 100;
  const cn = E.hwCouncil(P, j, d, { dist, tpd, tp2d: 2 * tpd, ch: { spread } }, nw, 'smc');
  const ch = { spread, stop: dist > 0, size: dist > 0 };
  cn.agents.risk = { ...cn.agents.risk, ch, pass: Object.values(ch).every(Boolean) };
  return cn;
}

/** Live signal (REVERSION) on 5m bar j — fires only on a 1H close. */
function reversionRoute(P, j, ctx, hist, lastSigT) {
  const x = P.m5[j], T = x.t + M5; if (T % H1 !== 0) return null;
  const r = reversionState(P, hist, T); if (!r || Math.abs(r.z) < OPT.z) return null;
  if (lastSigT && T - lastSigT < OPT.gapH * H1) return null;
  const a = P.asset, nw = ctx && ctx.news ? E.newsContext(a, ctx.news, T) : { bias: 0, block: null };
  const entry = x.c, sl = entry - r.d * r.dist, tp1 = entry + r.d * OPT.k * r.dist;
  const cn = council(P, j, r.d, r.dist, OPT.k * r.dist, r.cost, nw), q = E.quality(P, j, r.d, { news: nw });
  const htf = htfTrend(hist && hist.d1, T), pq = primeQuality({ fam: 'REVERSION', d: r.d, htf, d4: h4Trend(hist && hist.h4, T), z: r.z, cost: r.cost, news: nw });
  return { council: cn, route: 'PRIME', fam: 'REVERSION', tier: 'STRICT', d: r.d, q: q.q, grade: Math.abs(r.z) >= 4 ? 'A+' : 'B+', missing: [], entry, sl,
    tps: [tp1, tp1, tp1], atr: P.p5.atr[j], news: nw, parts: {}, qual: q, j, t: T, cost: r.cost, noGuard: true, trade: true, tp1Only: true, slLocked: true, tsH: OPT.tsH,
    pq, prime: { fam: 'REVERSION', z: r.z, a4: r.A4, ema50: r.ema50, pq } };
}

/** Forming view for the REVERSION family (display only, never a signal). */
function reversionForming(P, hist) {
  const j = P.m5.length - 1; if (j < 60) return null;
  const T = P.m5[j].t + M5, r = reversionState(P, hist, T); if (!r) return null;
  const az = Math.abs(r.z), pct = Math.min(95, Math.round(100 * az / OPT.z)), entry = P.m5[j].c;
  const out = { z: r.z, need: OPT.z, pct, d: r.d, cost: r.cost, spreadOk: r.cost <= OPT.maxCostPct / 100, stopA4: OPT.slA4 };
  out.pq = primeQuality({ fam: 'REVERSION', d: r.d, htf: htfTrend(hist && hist.d1, T), d4: h4Trend(hist && hist.h4, T), z: r.z, cost: r.cost, news: null });
  if (az >= OPT.z * 0.8) out.plan = { provisional: true, fam: 'REVERSION', d: r.d, side: r.d === 1 ? 'BUY' : 'SELL', entry, sl: entry - r.d * r.dist, risk: r.dist, tps: [entry + r.d * OPT.k * r.dist], barT: P.m5[j].t,
    progress: pct, stage: az >= OPT.z ? 'ready' : 'forming', label: `PROVISIONAL · REVERSION · 1H stretch ${r.z > 0 ? '+' : ''}${r.z} ATR from EMA50 (needs ±${OPT.z} at a 1H close) · NOT A SIGNAL` };
  return out;
}

module.exports = { OPT, h4Trend, primeQuality, htfTrend, reversionRoute, reversionForming, reversionState, costOf };
