// SENTINEL FX PRIME — 4-agent engine (shared by the backtest and the live server).
// Agent 1 TREND     : Weekly + Daily + 4H direction must all agree (completed candles only).
// Agent 2 STRUCTURE : SMC on 1H — liquidity sweep of a 1H swing against the trend, reclaim, then a break of
//                     structure (BOS) in the trend direction that leaves a Fair Value Gap (displacement).
//                     MSNR confluence: the sweep was the FIRST touch of a fresh 4H MSNR level (A/V from candle bodies).
// Agent 3 RISK GUARDIAN: stop size vs ATR, spread vs stop, one position per pair, currency-exposure cap, daily loss stop.
// Agent 4 NEWS SHIELD  : red-folder blackout (live only — historical calendar not available to the backtest).
'use strict';
const HR = 3600e3;

function aggregate(c, ms, offset = 0) {           // c: [t,o,h,l,c] sorted. Buckets aligned to UTC (+offset)
  const out = []; let cur = null, key = null;
  for (const x of c) {
    const k = Math.floor((x[0] - offset) / ms);
    if (k !== key) { if (cur) out.push(cur); key = k; cur = [k * ms + offset, x[1], x[2], x[3], x[4], 1]; }
    else { cur[2] = Math.max(cur[2], x[2]); cur[3] = Math.min(cur[3], x[3]); cur[4] = x[4]; cur[5]++; }
  }
  if (cur) out.push(cur); return out;
}
function weekly(d1) {                              // D candles (OANDA 17:00 NY) → weeks; key shifted so Sunday-open joins its week
  const out = []; let cur = null, key = null;
  for (const x of d1) {
    const k = Math.floor((x[0] + 3 * 864e5 + 6 * HR) / (7 * 864e5));
    if (k !== key) { if (cur) out.push(cur); key = k; cur = [x[0], x[1], x[2], x[3], x[4]]; }
    else { cur[2] = Math.max(cur[2], x[2]); cur[3] = Math.min(cur[3], x[3]); cur[4] = x[4]; }
  }
  if (cur) out.push(cur); return out;
}
function ema(v, n) { const k = 2 / (n + 1), o = new Array(v.length); let e = null; for (let i = 0; i < v.length; i++) { e = e == null ? v[i] : v[i] * k + e * (1 - k); o[i] = i >= n - 1 ? e : NaN; } return o; }
function atr(c, n = 14) { const o = new Array(c.length).fill(NaN); let a = null; for (let i = 1; i < c.length; i++) { const tr = Math.max(c[i][2] - c[i][3], Math.abs(c[i][2] - c[i - 1][4]), Math.abs(c[i][3] - c[i - 1][4])); a = a == null ? tr : (a * (n - 1) + tr) / n; if (i >= n) o[i] = a; } return o; }

// MSNR levels from bodies (Malaysian SNR): A = bullish close → bearish open peak; V = bearish close → bullish open valley.
function msnrLevels(c) {
  const L = [];
  for (let i = 1; i < c.length; i++) {
    const p = c[i - 1], q = c[i], pb = p[4] > p[1], qb = q[4] > q[1];
    if (pb && !qb) L.push({ k: 'A', v: Math.max(p[4], q[1]), i, t: q[0] });
    if (!pb && qb && p[4] !== p[1]) L.push({ k: 'V', v: Math.min(p[4], q[1]), i, t: q[0] });
  }
  return L;
}

/** Build every per-timeframe array once. h1/h4/d1/w1: [t,o,h,l,c]. tfMs: bar length for completion checks. */
function prepare(h1, h4, d1, w1) {
  const cl = a => a.map(x => x[4]);
  const P = { h1, h4, d1, w1, a1: atr(h1), a4: atr(h4), aD: atr(d1),
    e4f: ema(cl(h4), 20), e4s: ema(cl(h4), 50), eDf: ema(cl(d1), 20), eDs: ema(cl(d1), 50), eW: ema(cl(w1), 10) };
  // index of the last COMPLETED higher-TF bar at each 1H decision time (close of the 1H bar)
  const map = (arr, len) => { const o = new Int32Array(h1.length); let j = -1; for (let i = 0; i < h1.length; i++) { const t = h1[i][0] + HR; while (j + 1 < arr.length && arr[j + 1][0] + len(j + 1) <= t) j++; o[i] = j; } return o; };
  P.m4 = map(h4, () => 4 * HR);
  P.mD = map(d1, j => (j + 1 < d1.length ? d1[j + 1][0] - d1[j][0] : 24 * HR));   // D bar ends when the next one opens
  P.mW = map(w1, j => (j + 1 < w1.length ? w1[j + 1][0] - w1[j][0] : 7 * 864e5));
  // MSNR on 4H with first-touch time measured on 1H wicks (level is fresh until its first touch)
  const lv = msnrLevels(h4), firstTouch = [];
  for (const L of lv) {
    const born = h4[L.i][0] + 4 * HR; let ft = -1;
    for (let i = lowerBound(h1, born); i < h1.length; i++) if (h1[i][3] <= L.v && h1[i][2] >= L.v) { ft = i; break; }
    firstTouch.push(ft);
  }
  P.touchAt = new Map();      // 1H index → levels whose first touch happened on that bar
  lv.forEach((L, n) => { const ft = firstTouch[n]; if (ft < 0) return; if (!P.touchAt.has(ft)) P.touchAt.set(ft, []); P.touchAt.get(ft).push({ ...L, born: h4[L.i][0] + 4 * HR }); });
  return P;
}
function lowerBound(a, t) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m][0] < t) lo = m + 1; else hi = m; } return lo; }

/** Agent 1 — direction at 1H bar i (decision at its close). Returns { d, ch } where d ∈ {1,-1,0}. */
function trend(P, i) {
  const j4 = P.m4[i], jD = P.mD[i], jW = P.mW[i];
  if (j4 < 51 || jD < 51 || jW < 11) return { d: 0, ch: {} };
  const c4 = P.h4[j4][4], cD = P.d1[jD][4], cW = P.w1[jW][4];
  const w = cW > P.eW[jW] && P.eW[jW] > P.eW[jW - 2] ? 1 : cW < P.eW[jW] && P.eW[jW] < P.eW[jW - 2] ? -1 : 0;
  const dd = cD > P.eDs[jD] && P.eDf[jD] > P.eDs[jD] ? 1 : cD < P.eDs[jD] && P.eDf[jD] < P.eDs[jD] ? -1 : 0;
  const h4 = c4 > P.e4s[j4] && P.e4f[j4] > P.e4s[j4] ? 1 : c4 < P.e4s[j4] && P.e4f[j4] < P.e4s[j4] ? -1 : 0;
  const d = w && w === dd && dd === h4 ? w : 0;
  return { d, ch: { weekly: w, daily: dd, h4 } };
}

const DEF = { swing: 20, look: 12, bos: 5, slBuf: 0.15, minStopA: 0.6, maxStopA: 3.0, R: 1.0, needMsnr: true, entry: 'fvg', fillBars: 8, timeStopH: 72, maxCost: 0.1, discount: false };

/** Agent 2 — structure at 1H bar i. Returns a setup or null. */
function structure(P, i, d, o = DEF) {
  const c = P.h1, A = P.a1[i]; if (!(A > 0) || i < o.swing + o.look + 2) return null;
  // first BOS bar must be i (fresh trigger): close beyond the high/low of the bars just before the sweep
  for (let s = i - 1; s >= i - o.look; s--) {
    const pre = c.slice(s - o.swing, s);
    const swingLo = Math.min(...pre.map(x => x[3])), swingHi = Math.max(...pre.map(x => x[2]));
    const swept = d === 1 ? c[s][3] < swingLo && c[s][4] > swingLo : c[s][2] > swingHi && c[s][4] < swingHi;
    if (!swept) continue;
    const ref = d === 1 ? Math.max(...c.slice(s - o.bos, s + 1).map(x => x[2])) : Math.min(...c.slice(s - o.bos, s + 1).map(x => x[3]));
    let first = true; for (let k = s + 1; k < i; k++) if (d === 1 ? c[k][4] > ref : c[k][4] < ref) { first = false; break; }
    if (!first || !(d === 1 ? c[i][4] > ref : c[i][4] < ref)) return null;
    // extreme of the sweep leg (lowest low / highest high from s to i)
    let ext = d === 1 ? Infinity : -Infinity; for (let k = s; k <= i; k++) ext = d === 1 ? Math.min(ext, c[k][3]) : Math.max(ext, c[k][2]);
    // displacement: an FVG printed between s and i
    let fvg = null; for (let k = i; k >= s + 2; k--) { if (d === 1 && c[k][3] > c[k - 2][2]) { fvg = { top: c[k][3], bot: c[k - 2][2] }; break; } if (d === -1 && c[k][2] < c[k - 2][3]) { fvg = { top: c[k - 2][3], bot: c[k][2] }; break; } }
    if (!fvg) return null;
    // MSNR: the sweep leg made the FIRST touch of a fresh 4H level of the right kind (V for buys, A for sells), born within 30 days
    let msnr = null; for (let k = s - 2; k <= i; k++) for (const L of P.touchAt.get(k) || []) if (L.k === (d === 1 ? 'V' : 'A') && c[i][0] - L.born < 30 * 864e5 && L.born < c[s][0] + HR) msnr = L;
    if (o.needMsnr && !msnr) return null;
    const sl = d === 1 ? ext - o.slBuf * A : ext + o.slBuf * A;
    const entry = o.entry === 'fvg' ? (d === 1 ? fvg.top : fvg.bot) : c[i][4];
    return { d, s, i, sweep: ext, ref, fvg, msnr, sl, entry, A };
  }
  return null;
}

/** Agent 3 — Risk Guardian (per setup). cost = spread in price units. */
function risk(P, st, cost, o = DEF) {
  const dist = Math.abs(st.entry - st.sl), A = st.A;
  const ch = { stopMin: dist >= o.minStopA * A, stopMax: dist <= o.maxStopA * A, spread: cost / dist <= o.maxCost, side: (st.entry - st.sl) * st.d > 0 };
  return { pass: Object.values(ch).every(Boolean), ch, dist };
}

module.exports = { HR, aggregate, weekly, ema, atr, msnrLevels, prepare, trend, structure, risk, DEF, lowerBound };
