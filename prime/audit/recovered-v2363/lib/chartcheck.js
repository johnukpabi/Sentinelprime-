// v2.0.19 📊 CHART CHECK — the DM Charts + Vela indicator set (EMA 50/200 · RSI · MACD · Bollinger · Ichimoku · Supertrend · ADX/DMI · Parabolic SAR ·
// Hull MA · Donchian · anchored VWAP ±σ · volume · CVD · previous day/week/month key levels), computed on CLOSED candles only.
// Same code as the 10-year bench (research/x4/lib.js) so live = tested. Used as: ① the tested PRIME X II zone gate ② context chips on signals.
'use strict';
const H = 3600e3, DAY = 864e5;
function nyOff(t) { const d = new Date(t), y = d.getUTCFullYear();
  const mar = new Date(Date.UTC(y, 2, 1)), a = Date.UTC(y, 2, 1 + ((7 - mar.getUTCDay()) % 7) + 7, 7);
  const nov = new Date(Date.UTC(y, 10, 1)), b = Date.UTC(y, 10, 1 + ((7 - nov.getUTCDay()) % 7), 6);
  return t >= a && t < b ? -4 * H : -5 * H; }
function agg(b, hours, crypto) { const out = []; let key = null, cur = null; const span = hours * H;
  for (const x of b) { let k, t0;
    if (crypto) { k = Math.floor(x.t / span); t0 = k * span; }
    else { const off = nyOff(x.t), loc = x.t + off - 17 * H; k = Math.floor(loc / span); t0 = k * span + 17 * H - off; }
    if (k !== key) { if (cur) out.push(cur); key = k; cur = { t: t0, o: x.o, h: x.h, l: x.l, c: x.c, v: x.v || 0 }; }
    else { if (x.h > cur.h) cur.h = x.h; if (x.l < cur.l) cur.l = x.l; cur.c = x.c; cur.v += x.v || 0; } }
  if (cur) out.push(cur); return out; }
/* ---------------- indicators (all causal: value at i uses bars ≤ i) ---------------- */
function ema(a, n) { const k = 2 / (n + 1), o = new Array(a.length).fill(NaN); let e = null, s = 0;
  for (let i = 0; i < a.length; i++) { if (i < n) { s += a[i]; if (i === n - 1) { e = s / n; o[i] = e; } continue; } e = a[i] * k + e * (1 - k); o[i] = e; } return o; }
function sma(a, n) { const o = new Array(a.length).fill(NaN); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) o[i] = s / n; } return o; }
function wma(a, n) { const o = new Array(a.length).fill(NaN), den = n * (n + 1) / 2; for (let i = n - 1; i < a.length; i++) { let s = 0; for (let k = 0; k < n; k++) s += a[i - k] * (n - k); o[i] = s / den; } return o; }
function rsi(c, n = 14) { const o = new Array(c.length).fill(NaN); let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } continue; }
    g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; }
function atr(b, n = 14) { const o = new Array(b.length).fill(NaN); let a = null;
  for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)); a = a == null ? tr : (a * (n - 1) + tr) / n; if (i >= n) o[i] = a; } return o; }
function stdev(a, n) { const o = new Array(a.length).fill(NaN); for (let i = n - 1; i < a.length; i++) { let s = 0, q = 0; for (let k = i - n + 1; k <= i; k++) { s += a[k]; q += a[k] * a[k]; } const m = s / n; o[i] = Math.sqrt(Math.max(0, q / n - m * m)); } return o; }
function pctRank(a, n) { const o = new Array(a.length).fill(NaN); for (let i = n; i < a.length; i++) { if (!isFinite(a[i])) continue; let c = 0, m = 0; for (let k = i - n; k < i; k++) if (isFinite(a[k])) { m++; if (a[k] < a[i]) c++; } o[i] = m ? c / m : NaN; } return o; }
function midHL(b, i, n) { let h = -Infinity, l = Infinity; for (let k = Math.max(0, i - n + 1); k <= i; k++) { if (b[k].h > h) h = b[k].h; if (b[k].l < l) l = b[k].l; } return (h + l) / 2; }
function supertrend(b, A, m = 3) { const n = b.length, dir = new Array(n).fill(0); let up = NaN, dn = NaN, d = 1;
  for (let i = 1; i < n; i++) { if (!isFinite(A[i])) continue; const hl = (b[i].h + b[i].l) / 2, u = hl + m * A[i], l = hl - m * A[i];
    up = isFinite(up) && b[i - 1].c <= up ? Math.min(u, up) : u; dn = isFinite(dn) && b[i - 1].c >= dn ? Math.max(l, dn) : l;
    if (d === 1 && b[i].c < dn) d = -1; else if (d === -1 && b[i].c > up) d = 1; dir[i] = d; } return dir; }
function adx(b, n = 14) { const N = b.length, ADX = new Array(N).fill(NaN), PDI = new Array(N).fill(NaN), MDI = new Array(N).fill(NaN); let tr = 0, pd = 0, md = 0, ax = null;
  for (let i = 1; i < N; i++) { const up = b[i].h - b[i - 1].h, dn = b[i - 1].l - b[i].l, p = up > dn && up > 0 ? up : 0, m = dn > up && dn > 0 ? dn : 0, t = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c));
    if (i <= n) { tr += t; pd += p; md += m; if (i < n) continue; } else { tr = tr - tr / n + t; pd = pd - pd / n + p; md = md - md / n + m; }
    const P = 100 * pd / (tr || 1e-12), M = 100 * md / (tr || 1e-12), dx = 100 * Math.abs(P - M) / ((P + M) || 1e-12); PDI[i] = P; MDI[i] = M; ax = ax == null ? dx : (ax * (n - 1) + dx) / n; if (i >= 2 * n) ADX[i] = ax; } return { ADX, PDI, MDI }; }
function psar(b, st = 0.02, mx = 0.2) { const n = b.length, dir = new Array(n).fill(0); if (n < 3) return dir; let up = b[1].c > b[0].c, sar = up ? b[0].l : b[0].h, ep = up ? b[1].h : b[1].l, af = st;
  for (let i = 2; i < n; i++) { sar = sar + af * (ep - sar);
    if (up) { sar = Math.min(sar, b[i - 1].l, b[i - 2].l); if (b[i].l < sar) { up = false; sar = ep; ep = b[i].l; af = st; } else if (b[i].h > ep) { ep = b[i].h; af = Math.min(mx, af + st); } }
    else { sar = Math.max(sar, b[i - 1].h, b[i - 2].h); if (b[i].h > sar) { up = true; sar = ep; ep = b[i].h; af = st; } else if (b[i].l < ep) { ep = b[i].l; af = Math.min(mx, af + st); } }
    dir[i] = up ? 1 : -1; } return dir; }
// anchored VWAP (anchor = start of each period given by keyOf(t)) with ±σ
function avwap(b, keyOf) { const n = b.length, V = new Array(n).fill(NaN), S = new Array(n).fill(NaN); let k = null, pv = 0, vv = 0, p2 = 0;
  for (let i = 0; i < n; i++) { const kk = keyOf(b[i].t); if (kk !== k) { k = kk; pv = 0; vv = 0; p2 = 0; } const tp = (b[i].h + b[i].l + b[i].c) / 3, v = Math.max(1, b[i].v || 1); pv += tp * v; vv += v; p2 += tp * tp * v;
    V[i] = pv / vv; S[i] = Math.sqrt(Math.max(0, p2 / vv - V[i] * V[i])); } return { V, S }; }
const weekKey = t => Math.floor((t + 3 * DAY + 7 * H) / (7 * DAY));       // weeks (Sunday-evening FX open)
const monKey = t => { const d = new Date(t + 7 * H); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
// previous day / week / month high-low from H1-derived D bars, looked up by time (closed periods only)
function keyLv(D, sym) { const W = [], M = []; let wk = null, mk = null;
  for (const d of D) { const w = weekKey(d.t), m = monKey(d.t);
    if (w !== wk) { W.push({ t: d.t, h: d.h, l: d.l }); wk = w; } else { const x = W[W.length - 1]; x.h = Math.max(x.h, d.h); x.l = Math.min(x.l, d.l); }
    if (m !== mk) { M.push({ t: d.t, h: d.h, l: d.l }); mk = m; } else { const x = M[M.length - 1]; x.h = Math.max(x.h, d.h); x.l = Math.min(x.l, d.l); } }
  return { D, W, M }; }
function prevOf(arr, t) { let lo = 0, hi = arr.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m].t <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r > 0 ? arr[r - 1] : null; }   // the period BEFORE the one containing t

/** all indicator arrays for one bar series */
function indic(b) { const c = b.map(x => x.c), v = b.map(x => x.v || 0), n = b.length, A = atr(b);
  const e50 = ema(c, 50), e200 = ema(c, 200), R = rsi(c), m12 = ema(c, 12), m26 = ema(c, 26), macd = m12.map((x, i) => x - m26[i]), sig = ema(macd.map(x => isFinite(x) ? x : 0), 9), hist = macd.map((x, i) => x - sig[i]);
  const bm = sma(c, 20), bs = stdev(c, 20), bw = bm.map((m, i) => 4 * bs[i] / m), bwp = pctRank(bw, 120), vs = sma(v, 20), ap = pctRank(A, 200);
  const ten = new Array(n).fill(NaN), kij = new Array(n).fill(NaN), sA = new Array(n).fill(NaN), sB = new Array(n).fill(NaN);
  for (let i = 52; i < n; i++) { ten[i] = midHL(b, i, 9); kij[i] = midHL(b, i, 26); }
  for (let i = 78; i < n; i++) { sA[i] = (ten[i - 26] + kij[i - 26]) / 2; sB[i] = midHL(b, i - 26, 52); }
  const st = supertrend(b, atr(b, 10), 3), dx = adx(b), ps = psar(b), w20 = wma(c, 20), hma = wma(wma(c, 10).map((x, i) => 2 * x - w20[i]).map(x => isFinite(x) ? x : 0), 4);
  const dh = new Array(n).fill(NaN), dl = new Array(n).fill(NaN); for (let i = 20; i < n; i++) { let h = -Infinity, l = Infinity; for (let k = i - 19; k <= i; k++) { h = Math.max(h, b[k].h); l = Math.min(l, b[k].l); } dh[i] = h; dl[i] = l; }
  const cvd = new Array(n).fill(0); for (let i = 1; i < n; i++) cvd[i] = cvd[i - 1] + Math.sign(b[i].c - b[i].o) * (v[i] || 1);
  const vw = avwap(b, weekKey), vm = avwap(b, monKey);
  return { A, e50, e200, R, hist, bm, bs, bwp, vs, ap, ten, kij, sA, sB, st, dx, ps, hma, dh, dl, cvd, vw, vm, c, v }; }

/** the DM Charts + Vela checks for a trade in direction d, judged on the CLOSED bar i of series b (I = indic(b), K = keyLv) */
function checks(b, I, i, d, K) { const c = b[i].c, A = I.A[i], f = {}; if (!(A > 0) || i < 210) return null;
  const S = x => x > 0 ? 1 : x < 0 ? -1 : 0, ag = x => S(x) * d;      // +1 agrees with the trade, −1 against
  f.ema50_200 = ag(I.e50[i] - I.e200[i]); f.px_ema200 = ag(c - I.e200[i]); f.px_ema50 = ag(c - I.e50[i]);
  f.rsi50 = ag(I.R[i] - 50); f.rsi_ok = (d > 0 ? I.R[i] < 70 : I.R[i] > 30) ? 1 : -1; f.rsi_pull = (d > 0 ? I.R[i] < 40 : I.R[i] > 60) ? 1 : -1;
  f.macd = ag(I.hist[i]); f.macd_turn = ag(I.hist[i] - I.hist[i - 1]);
  f.bb_disc = ag(I.bm[i] - c); f.bb_out = (d > 0 ? c < I.bm[i] - 2 * I.bs[i] : c > I.bm[i] + 2 * I.bs[i]) ? 1 : -1; f.bb_sq = I.bwp[i] < 0.3 ? 1 : -1; f.bb_wide = I.bwp[i] > 0.7 ? 1 : -1;
  const ct = Math.max(I.sA[i], I.sB[i]), cb = Math.min(I.sA[i], I.sB[i]); f.ichi_cloud = isFinite(ct) ? (c > ct ? d : c < cb ? -d : 0) : 0; f.ichi_tk = ag(I.ten[i] - I.kij[i]);
  f.supertrend = I.st[i] * d; f.adx_trend = I.dx.ADX[i] > 22 ? 1 : -1; f.dmi = ag(I.dx.PDI[i] - I.dx.MDI[i]); f.psar = I.ps[i] * d; f.hma = ag(I.hma[i] - I.hma[i - 1]);
  const dp = (c - I.dl[i]) / ((I.dh[i] - I.dl[i]) || 1e-12); f.donch_disc = (d > 0 ? dp < 0.5 : dp > 0.5) ? 1 : -1;
  f.vwapW_disc = ag(I.vw.V[i] - c); f.vwapM_trend = ag(c - I.vm.V[i]); f.vwap2s = (d > 0 ? c < I.vw.V[i] - 2 * I.vw.S[i] : c > I.vw.V[i] + 2 * I.vw.S[i]) ? 1 : -1;
  f.vol_hi = (I.v[i] || 0) > 1.2 * (I.vs[i] || 0) ? 1 : -1; f.cvd = ag(I.cvd[i] - I.cvd[Math.max(0, i - 20)]); f.atr_hi = I.ap[i] > 0.5 ? 1 : -1;
  if (K) { const t = b[i].t, pd = prevOf(K.D, t), pw = prevOf(K.W, t), pm = prevOf(K.M, t);
    if (pd && pw && pm) { const sup = d > 0 ? [pd.l, pw.l, pm.l] : [pd.h, pw.h, pm.h], res = d > 0 ? [pd.h, pw.h, pm.h] : [pd.l, pw.l, pm.l];
      const near = sup.some(x => Math.abs(c - x) <= 0.75 * A); f.kl_support = near ? 1 : -1;
      const room = Math.min(...res.map(x => (x - c) * d).filter(x => x > 0).concat([99 * A])); f.kl_room = room >= 1.5 * A ? 1 : -1;
      f.kl_pdh = (d > 0 ? c > pd.h : c < pd.l) ? 1 : -1; } }
  return f; }
const NAMES = { ema50_200: 'EMA 50 vs 200 trend', px_ema200: 'price vs EMA 200', px_ema50: 'price vs EMA 50', rsi50: 'RSI above/below 50', rsi_ok: 'RSI not stretched (70/30)', rsi_pull: 'RSI pullback (40/60)',
  macd: 'MACD histogram', macd_turn: 'MACD histogram turning', bb_disc: 'Bollinger discount (below/above middle)', bb_out: 'Bollinger outside 2σ', bb_sq: 'Bollinger squeeze', bb_wide: 'Bollinger wide',
  ichi_cloud: 'Ichimoku cloud side', ichi_tk: 'Ichimoku Tenkan/Kijun', supertrend: 'Supertrend', adx_trend: 'ADX > 22 (trending)', dmi: '+DI / −DI', psar: 'Parabolic SAR', hma: 'Hull MA slope',
  donch_disc: 'Donchian discount', vwapW_disc: 'weekly VWAP discount', vwapM_trend: 'monthly VWAP trend', vwap2s: 'weekly VWAP ±2σ stretch', vol_hi: 'volume above average', cvd: 'CVD (delta) agrees', atr_hi: 'volatility above median',
  kl_support: 'at a key level (prev D/W/M)', kl_room: 'room to next key level ≥ 1.5 ATR', kl_pdh: 'broke previous day high/low' };


/** short chips for a signal card: the 10 most-used DM Charts / Vela tools, ✅ agrees · ❌ against */
const CHIPS = [['ema50_200', 'EMA 50/200'], ['rsi50', 'RSI'], ['macd', 'MACD'], ['bb_disc', 'Bollinger'], ['ichi_cloud', 'Ichimoku'], ['supertrend', 'Supertrend'], ['vwapM_trend', 'VWAP'], ['cvd', 'CVD'], ['vol_hi', 'Volume'], ['kl_room', 'Key levels']];
function chips(f) { if (!f) return null; const L = CHIPS.filter(([k]) => f[k] != null && f[k] !== 0).map(([k, n]) => ({ k, n, ok: f[k] > 0 })); return { n: L.filter(x => x.ok).length, of: L.length, list: L }; }
/** one call for live signals: bars = closed candles (≥ 230), d = +1 BUY / −1 SELL, D = optional daily candles for key levels */
function check(bars, d, D) { try { if (!bars || bars.length < 230) return null; const b = bars.map(x => ({ t: x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v || 0 })), I = indic(b), f = checks(b, I, b.length - 1, d, D && D.length > 40 ? keyLv(D) : null); return f ? { f, chips: chips(f) } : null; } catch (e) { return null; } }
module.exports = { agg, nyOff, indic, checks, keyLv, NAMES, chips, check, ema, sma, atr, pctRank, stdev, adx };
