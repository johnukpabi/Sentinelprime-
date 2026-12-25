// v2.0.16 📊 TOP INDICATORS for the desk chart (owner: "Open DM Charts and Vela · sort out top indicators on this charts trading app").
// The most-used tools on DM Charts + Vela (LuxAlgo), computed on the FULL bar history server-side so long look-backs (EMA 200, Ichimoku) are right,
// then sliced to the bars the chart shows. Volume = OANDA tick volume (FX/metals) / exchange volume (crypto). CVD is estimated from candle direction.
'use strict';
const DAY = 864e5;
function ema(a, n) { const k = 2 / (n + 1), o = new Array(a.length).fill(null); let e = null, s = 0;
  for (let i = 0; i < a.length; i++) { if (i < n) { s += a[i]; if (i === n - 1) { e = s / n; o[i] = e; } continue; } e = a[i] * k + e * (1 - k); o[i] = e; } return o; }
function sma(a, n) { const o = new Array(a.length).fill(null); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) o[i] = s / n; } return o; }
function rsi(c, n = 14) { const o = new Array(c.length).fill(null); let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } continue; }
    g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; }
const hiLo = (B, i, n) => { let h = -Infinity, l = Infinity; for (let k = Math.max(0, i - n + 1); k <= i; k++) { h = Math.max(h, B[k].h); l = Math.min(l, B[k].l); } return (h + l) / 2; };
// New York 17:00 session key (FX / metals day), DST-aware
const nyOff = t => { const d = new Date(t), y = d.getUTCFullYear(); const a = Date.UTC(y, 2, 8 + ((7 - new Date(Date.UTC(y, 2, 8)).getUTCDay()) % 7), 7), b = Date.UTC(y, 10, 1 + ((7 - new Date(Date.UTC(y, 10, 1)).getUTCDay()) % 7), 6); return t >= a && t < b ? 4 : 5; };
const fxDay = t => Math.floor((t - nyOff(t) * 36e5 + 7 * 36e5) / DAY);   // day starts 17:00 NY
const r = (v, dp) => v == null || !Number.isFinite(v) ? null : +v.toFixed(dp);

function compute(B, off, dp, opt = {}) {
  const n = B.length, C = B.map(b => b.c), V = B.map(b => +b.v || 0), dk0 = opt.crypto ? (t => Math.floor(t / DAY)) : fxDay, dk = opt.week ? (t => Math.floor((dk0(t) + 3) / 7)) : dk0, P = dp + 1;   /* 4H → weekly VWAP/CVD */
  // VWAP (session, resets each trading day) + 1σ / 2σ bands
  const vw = [], vu = [], vl = []; let pv = 0, vv = 0, p2 = 0, day = null;
  for (let i = 0; i < n; i++) { const b = B[i], d = dk(b.t), tp = (b.h + b.l + b.c) / 3, w = V[i] || 1; if (d !== day) { day = d; pv = 0; vv = 0; p2 = 0; }
    pv += tp * w; vv += w; p2 += tp * tp * w; const m = pv / vv, sd = Math.sqrt(Math.max(0, p2 / vv - m * m)); vw.push(m); vu.push(m + 2 * sd); vl.push(m - 2 * sd); }
  // Bollinger 20,2
  const mid = sma(C, 20), bu = [], bl = []; for (let i = 0; i < n; i++) { if (mid[i] == null) { bu.push(null); bl.push(null); continue; } let s = 0; for (let k = i - 19; k <= i; k++) s += (C[k] - mid[i]) ** 2; const sd = Math.sqrt(s / 20); bu.push(mid[i] + 2 * sd); bl.push(mid[i] - 2 * sd); }
  const e50 = ema(C, 50), e200 = ema(C, 200);
  // Ichimoku 9/26/52 (cloud shifted 26 bars forward)
  const ten = [], kij = [], sa = new Array(n + 26).fill(null), sb = new Array(n + 26).fill(null);
  for (let i = 0; i < n; i++) { ten.push(i >= 8 ? hiLo(B, i, 9) : null); kij.push(i >= 25 ? hiLo(B, i, 26) : null); if (i >= 25) sa[i + 26] = (ten[i] + kij[i]) / 2; if (i >= 51) sb[i + 26] = hiLo(B, i, 52); }
  // RSI 14 · MACD 12/26/9
  const rs = rsi(C, 14), f = ema(C, 12), s = ema(C, 26), mc = C.map((_, i) => f[i] != null && s[i] != null ? f[i] - s[i] : null);
  const fi = mc.findIndex(v => v != null), sg = new Array(n).fill(null); if (fi >= 0) { const e = ema(mc.slice(fi), 9); for (let i = 0; i < e.length; i++) sg[fi + i] = e[i]; }
  // CVD (estimated: candle volume signed by close vs open, scaled by body/range), resets each session
  const cvd = []; let cv = 0; day = null; for (let i = 0; i < n; i++) { const b = B[i], d = dk(b.t); if (d !== day) { day = d; cv = 0; } const rg = b.h - b.l; cv += rg > 0 ? V[i] * (b.c - b.o) / rg : 0; cvd.push(cv); }
  const sl = a => a.slice(off).map(v => r(v, P));
  return { vwap: sl(vw), vwapU: sl(vu), vwapL: sl(vl), bbM: sl(mid), bbU: sl(bu), bbL: sl(bl), e50: sl(e50), e200: sl(e200), ten: sl(ten), kij: sl(kij),
    spA: sa.slice(off).map(v => r(v, P)), spB: sb.slice(off).map(v => r(v, P)), rsi: rs.slice(off).map(v => r(v, 2)), macd: sl(mc), macdS: sl(sg), vol: V.slice(off).map(v => Math.round(v)), cvd: cvd.slice(off).map(v => +v.toFixed(1)) };
}
// previous Day / Week / Month high-low (Key Levels D/W/M) from 1H/4H bars
function keyLevels(B, dp, crypto) { if (!B || B.length < 30) return null; const dk = crypto ? (t => Math.floor(t / DAY)) : fxDay;
  const grp = kf => { const m = new Map(); for (const b of B) { const k = kf(b.t); const g = m.get(k); if (!g) m.set(k, { h: b.h, l: b.l }); else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); } } const ks = [...m.keys()].sort((a, b) => a - b); return ks.length >= 3 ? m.get(ks[ks.length - 2]) : null; };   /* 3+ groups → the previous period is fully covered */
  const wk = t => Math.floor((dk(t) + 3) / 7), mo = t => { const d = new Date(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
  const D = grp(dk), W = grp(wk), Mo = grp(mo), o = []; const add = (k, g) => { if (g) { o.push({ k: k + 'H', v: r(g.h, dp) }); o.push({ k: k + 'L', v: r(g.l, dp) }); } };
  add('PD', D); add('PW', W); add('PM', Mo); return o; }
module.exports = { compute, keyLevels };
