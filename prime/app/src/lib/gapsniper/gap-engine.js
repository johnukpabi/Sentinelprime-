// GB_FX GAP SNIPER — core engine (shared by the live app and the back-test, so live = tested).
// Finds 3-candle Fair Value Gaps (FVG) on a higher timeframe, flips gaps that are closed through into inverse gaps (iFVG),
// follows every gap candle by candle on the entry timeframe and records what the 4 agents need to judge it:
//   ① GAP VALIDATOR  — is the gap real? (size, displacement, break of structure, fresh first touch, not over-filled)
//   ② HTF BIAS       — does the higher timeframe agree? (trend + nested higher-timeframe gap)
//   ③ TRAP DETECTOR  — is it a trap? (momentum crashing into the gap, equal-highs/lows magnet, gap formed in the wrong half of the range, blocked path)
//   ④ RISK & ENTRY   — confirmation candle, stop beyond the gap, room to target, spread vs stop
'use strict';
const M = 60e3, H = 60 * M, D = 24 * H;
const TF = { M15: 15 * M, H1: H, H4: 4 * H, D: D, W: 7 * D };
const LANES = {
  INTRADAY: { key: 'INTRADAY', name: 'Intraday', G: 'H1', B: 'H4', E: 'M15', maxAgeG: 48, touchW: 8, tsH: 24, desc: '4H + 1H gaps · 15m entry' },
  SWING:    { key: 'SWING', name: 'Swing', G: 'H4', B: 'D', E: 'H1', maxAgeG: 30, touchW: 8, tsH: 120, desc: 'Daily + 4H gaps · 1H entry' },
  POSITION: { key: 'POSITION', name: 'Position', G: 'D', B: 'W', E: 'H4', maxAgeG: 20, touchW: 8, tsH: 360, desc: 'Weekly + Daily gaps · 4H entry' },
};
const toBars = a => a.map(x => Array.isArray(x) ? { t: x[0], o: x[1], h: x[2], l: x[3], c: x[4] } : x);
function weekly(d1) {   // OANDA daily candles (NY close) → weeks starting Monday
  const out = []; let key = null;
  for (const x of d1) { const k = Math.floor((x.t + 12 * H - 4 * D) / (7 * D)); if (k !== key) { out.push({ t: x.t, o: x.o, h: x.h, l: x.l, c: x.c }); key = k; } else { const w = out[out.length - 1]; w.h = Math.max(w.h, x.h); w.l = Math.min(w.l, x.l); w.c = x.c; } }
  return out;
}
function atr(b, n = 14) { const o = new Array(b.length).fill(NaN); let a = null; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * (n - 1) + tr) / n; if (i >= n) o[i] = a; } return o; }
function ema(v, n) { const k = 2 / (n + 1), o = new Array(v.length).fill(NaN); let e = null; for (let i = 0; i < v.length; i++) { e = e == null ? v[i] : v[i] * k + e * (1 - k); if (i >= n - 1) o[i] = e; } return o; }
function lastClosed(b, dur, T) { let lo = 0, hi = b.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (b[m].t + dur <= T) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
function firstAtOrAfter(b, T) { let lo = 0, hi = b.length; while (lo < hi) { const m = (lo + hi) >> 1; if (b[m].t < T) lo = m + 1; else hi = m; } return lo; }

/** Prepared timeframe: bars + ATR + EMA20/50 + swing points */
function prep(bars, tf) {
  const b = toBars(bars), c = b.map(x => x.c);
  const P = { tf, dur: TF[tf], b, atr: atr(b), e20: ema(c, 20), e50: ema(c, 50), sh: [], sl: [] };
  for (let i = 2; i < b.length - 2; i++) {   // 2-left/2-right fractal swings (known 2 bars later)
    if (b[i].h > b[i - 1].h && b[i].h > b[i - 2].h && b[i].h >= b[i + 1].h && b[i].h >= b[i + 2].h) P.sh.push(i);
    if (b[i].l < b[i - 1].l && b[i].l < b[i - 2].l && b[i].l <= b[i + 1].l && b[i].l <= b[i + 2].l) P.sl.push(i);
  }
  return P;
}
/** trend of a prepared timeframe at time T using closed bars only: +1 / -1 / 0 */
function trendAt(P, T) {
  const k = lastClosed(P.b, P.dur, T); if (k < 55) return 0;
  const c = P.b[k].c, f = P.e20[k], s = P.e50[k], s3 = P.e50[k - 3];
  return c > s && f > s && s >= s3 ? 1 : c < s && f < s && s <= s3 ? -1 : 0;
}
/** all 3-candle FVGs on prepared timeframe G */
function findGaps(G, minA = 0.1) {
  const b = G.b, out = [];
  for (let i = 2; i < b.length; i++) {
    const A = G.atr[i - 1]; if (!(A > 0)) continue;
    const m = b[i - 1], body = Math.abs(m.c - m.o), rng = m.h - m.l || 1e-12;
    let d = 0, top, bot;
    if (b[i].l > b[i - 2].h) { d = 1; bot = b[i - 2].h; top = b[i].l; }
    else if (b[i].h < b[i - 2].l) { d = -1; top = b[i - 2].l; bot = b[i].h; }
    if (!d || (top - bot) < minA * A) continue;
    // break of structure: middle candle closed beyond the last confirmed swing (known 2 bars after the swing)
    let bos = false; const sw = d === 1 ? G.sh : G.sl;
    for (let q = sw.length - 1; q >= 0; q--) { const s = sw[q]; if (s + 2 > i - 1) continue; if (i - 1 - s > 40) break; bos = d === 1 ? m.c > b[s].h : m.c < b[s].l; break; }
    out.push({ k: i, tc: b[i].t + G.dur, d, top, bot, size: top - bot, A, sizeA: (top - bot) / A, disp: body / A, bodyR: body / rng, dirOk: (m.c - m.o) * d > 0, bos, kind: 'FVG' });
  }
  return out;
}
/** price position of a level inside the last n bars' dealing range (0 = low, 1 = high) */
function rangePos(P, k, px, n = 30) { let hi = -Infinity, lo = Infinity; for (let i = Math.max(0, k - n + 1); i <= k; i++) { hi = Math.max(hi, P.b[i].h); lo = Math.min(lo, P.b[i].l); } return hi > lo ? (px - lo) / (hi - lo) : 0.5; }

/** Follow one gap on the entry timeframe. Returns { type: 'entry'|'invalid'|'expired'|'open', ... } plus the state for pre-signals.
 *  until = last closed time to look at (live) or Infinity (back-test). */
function walkGap(g, L, E, G, until = Infinity) {
  const b = E.b, end = g.tc + L.maxAgeG * G.dur; let j = firstAtOrAfter(b, g.tc);
  const mid = (g.top + g.bot) / 2; let touched = false, tj = -1, ext = null, left = 0;
  for (; j < b.length; j++) {
    const x = b[j], T = x.t + E.dur; if (T > until) break;
    if (x.t >= end) return { type: 'expired', j, t: x.t, touched, tj, left };
    if (!touched) {
      const away = g.d === 1 ? x.h - g.top : g.bot - x.l; left = Math.max(left, away / g.A);
      if (g.d === 1 ? x.l <= g.top : x.h >= g.bot) { touched = true; tj = j; ext = g.d === 1 ? x.l : x.h; }
      else continue;
    } else ext = g.d === 1 ? Math.min(ext, x.l) : Math.max(ext, x.h);
    if (g.d === 1 ? x.c < g.bot : x.c > g.top) return { type: 'invalid', j, t: T, touched, tj, left };   // closed through → gap failed
    if (j - tj >= L.touchW) return { type: 'expired', j, t: T, touched, tj, left, stale: true };
    const body = (x.c - x.o) * g.d;
    if (body > 0 && (g.d === 1 ? x.c > mid : x.c < mid)) {   // confirmation: candle in the trade direction closing back past the gap middle
      return { type: 'entry', j, t: T, touched, tj, ext, left, conf: body / (E.atr[j] || g.A) };
    }
  }
  return { type: 'open', j: j - 1, touched, tj, ext, left };
}

/** Features at entry (everything the 4 agents judge). costPx = spread + commission in price. */
function features(g, w, L, P, costPx) {
  const { E, G, B } = P, b = E.b, j = w.j, T = w.t, x = b[j], buf = 0.1 * g.A;
  const entry = x.c, sl = g.d === 1 ? Math.min(w.ext, g.bot) - buf : Math.max(w.ext, g.top) + buf, risk = (entry - sl) * g.d;
  const kG = lastClosed(G.b, G.dur, T), AE = E.atr[j] || g.A;
  // momentum crashing into the gap (4 entry bars before the touch, against the trade)
  let appr = 0; for (let q = Math.max(0, w.tj - 4); q < w.tj; q++) appr += (b[q].c - b[q].o) * -g.d; appr /= AE;
  // liquidity sweep before/at touch: took the extreme of the previous 20 entry bars on the far side
  let pex = g.d === 1 ? Infinity : -Infinity; for (let q = Math.max(0, w.tj - 20); q < w.tj; q++) pex = g.d === 1 ? Math.min(pex, b[q].l) : Math.max(pex, b[q].h);
  const sweep = g.d === 1 ? w.ext < pex : w.ext > pex;
  // equal lows/highs just beyond the gap (stop-hunt magnet) on the gap timeframe
  const sw = g.d === 1 ? G.sl : G.sh; const lv = [];
  for (let q = sw.length - 1; q >= 0 && lv.length < 6; q--) { const s = sw[q]; if (s + 2 > kG) continue; if (kG - s > 60) break; lv.push(g.d === 1 ? G.b[s].l : G.b[s].h); }
  let eq = false; for (let a = 0; a < lv.length; a++) for (let c = a + 1; c < lv.length; c++) { const m = (lv[a] + lv[c]) / 2; if (Math.abs(lv[a] - lv[c]) <= 0.1 * g.A && (g.d === 1 ? m < g.bot && m > g.bot - 1.5 * g.A : m > g.top && m < g.top + 1.5 * g.A)) eq = true; }
  // room: nearest opposite swing / opposite open gap in the trade direction, in R
  let room = Infinity; const so = g.d === 1 ? G.sh : G.sl;
  for (let q = so.length - 1; q >= 0; q--) { const s = so[q]; if (s + 2 > kG) continue; if (kG - s > 60) break; const lvl = g.d === 1 ? G.b[s].h : G.b[s].l; if ((lvl - entry) * g.d > 0) room = Math.min(room, (lvl - entry) * g.d / risk); }
  const nested = !!(P.bGaps || []).some(z => z.d === g.d && z.tc <= T && z.k >= 0 && z.alive(T) && z.top >= g.bot && z.bot <= g.top);
  const pd = rangePos(G, Math.max(0, g.k - 1), (g.top + g.bot) / 2, 30);
  return { entry, sl, risk, riskA: risk / g.A, costR: costPx / risk, sizeA: g.sizeA, disp: g.disp, bodyR: g.bodyR, dirOk: g.dirOk, bos: g.bos, kind: g.kind,
    ageG: (T - g.tc) / G.dur, fill: g.size > 0 ? (g.d === 1 ? g.top - w.ext : w.ext - g.bot) / g.size : 0, left: w.left, conf: w.conf,
    bias: trendAt(B, T) * g.d, biasG: trendAt(G, T) * g.d, nested, pd: g.d === 1 ? pd : 1 - pd, appr, sweep, eq, room, hour: new Date(T).getUTCHours() };
}
/** active higher-timeframe gaps with an alive(T) test (not closed through before T) — for the nested check */
function bGapsOf(B) {
  const gs = findGaps(B, 0.1);
  for (const g of gs) {
    let dead = Infinity; for (let i = g.k + 1; i < B.b.length && i < g.k + 120; i++) { const c = B.b[i].c; if (g.d === 1 ? c < g.bot : c > g.top) { dead = B.b[i].t + B.dur; break; } }
    g.alive = T => T < dead && T - g.tc < 120 * B.dur;
  }
  return gs;
}
/** all gap events of a lane (FVG + iFVG born from failed FVGs). until = Infinity for back-test, last closed time for live. */
function laneEvents(L, P, costPx, until = Infinity) {
  const out = [], q = findGaps(P.G, 0.1).filter(g => g.tc <= until);
  while (q.length) {
    const g = q.shift(), w = walkGap(g, L, P.E, P.G, until);
    if (w.type === 'invalid' && g.kind === 'FVG') {   // inverse FVG: same zone, opposite side, born when the close went through
      q.push({ ...g, d: -g.d, kind: 'iFVG', tc: w.t, born: g.tc, k: lastClosed(P.G.b, P.G.dur, w.t) });
    }
    const ev = { g, w };
    if (w.type === 'entry') ev.f = features(g, w, L, P, costPx);
    out.push(ev);
  }
  return out;
}
module.exports = { TF, LANES, toBars, weekly, atr, ema, prep, trendAt, findGaps, walkGap, features, laneEvents, bGapsOf, lastClosed, firstAtOrAfter, rangePos };
