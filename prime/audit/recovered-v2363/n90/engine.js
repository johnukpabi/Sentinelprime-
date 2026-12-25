// 🎯 90 LAB engine (v2.0.17) — EXACT code from the research search (prime/research/ind/search90.js + lib.js) so live = tested.
// Pure functions: indicators on column bars {t,o,h,l,c,v}, Parliament learner, 22 entry rules, the 8-filter mask, and the trade outcome.
'use strict';
const DAY = 864e5;
function cost(sym, px) { if (sym === 'XAUUSD') return 0.40; if (sym === 'XAGUSD') return 0.035; if (/OIL/.test(sym)) return 0.04; if (/BTC|ETH/.test(sym)) return px * 0.0008;
  const pip = /JPY/.test(sym) ? 0.01 : 0.0001, maj = /^(EURUSD|USDJPY|GBPUSD|AUDUSD|USDCAD|USDCHF|NZDUSD|EURGBP)$/.test(sym); return pip * (maj ? 1.4 : sym === 'USDSGD' ? 3 : 2.4); }
const nyOff = t => { const d = new Date(t), y = d.getUTCFullYear(); const a = Date.UTC(y, 2, 8 + ((7 - new Date(Date.UTC(y, 2, 8)).getUTCDay()) % 7), 7), b = Date.UTC(y, 10, 1 + ((7 - new Date(Date.UTC(y, 10, 1)).getUTCDay()) % 7), 6); return t >= a && t < b ? 4 : 5; };
const fxDay = t => Math.floor((t - nyOff(t) * 36e5 + 7 * 36e5) / DAY);
function ema(a, n) { const k = 2 / (n + 1), o = new Float64Array(a.length).fill(NaN); let e = 0, s = 0; for (let i = 0; i < a.length; i++) { if (i < n) { s += a[i]; if (i === n - 1) { e = s / n; o[i] = e; } continue; } e = a[i] * k + e * (1 - k); o[i] = e; } return o; }
function sma(a, n) { const o = new Float64Array(a.length).fill(NaN); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) o[i] = s / n; } return o; }
function rsi(c, n) { const o = new Float64Array(c.length).fill(NaN); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], up = d > 0 ? d : 0, dn = d < 0 ? -d : 0; if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } continue; } g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; }
function midHL(H, L, i, n) { let h = -Infinity, l = Infinity; for (let k = i - n + 1; k <= i; k++) { if (H[k] > h) h = H[k]; if (L[k] < l) l = L[k]; } return (h + l) / 2; }
function indicators(d, crypto) {
  const n = d.t.length, { t, o, h, l, c, v } = d, dk = crypto ? (x => Math.floor(x / DAY)) : fxDay, I = {};
  const tr = new Float64Array(n); for (let i = 0; i < n; i++) tr[i] = i ? Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])) : h[i] - l[i];
  I.atr = ema(tr, 14);
  I.vw = new Float64Array(n); I.vwU = new Float64Array(n); I.vwL = new Float64Array(n); I.cvd = new Float64Array(n); I.day = new Int32Array(n);
  let pv = 0, vv = 0, p2 = 0, cv = 0, day = null; for (let i = 0; i < n; i++) { const dd = dk(t[i]), tp = (h[i] + l[i] + c[i]) / 3, w = v[i] || 1; I.day[i] = dd; if (dd !== day) { day = dd; pv = vv = p2 = cv = 0; }
    pv += tp * w; vv += w; p2 += tp * tp * w; const m = pv / vv, sd = Math.sqrt(Math.max(0, p2 / vv - m * m)); I.vw[i] = m; I.vwU[i] = m + 2 * sd; I.vwL[i] = m - 2 * sd; const rg = h[i] - l[i]; cv += rg > 0 ? w * (c[i] - o[i]) / rg : 0; I.cvd[i] = cv; }
  I.bbM = sma(c, 20); I.bbU = new Float64Array(n).fill(NaN); I.bbL = new Float64Array(n).fill(NaN); for (let i = 19; i < n; i++) { let s = 0; for (let k = i - 19; k <= i; k++) s += (c[k] - I.bbM[i]) ** 2; const sd = Math.sqrt(s / 20); I.bbU[i] = I.bbM[i] + 2 * sd; I.bbL[i] = I.bbM[i] - 2 * sd; }
  I.e20 = ema(c, 20); I.e50 = ema(c, 50); I.e200 = ema(c, 200);
  I.ten = new Float64Array(n).fill(NaN); I.kij = new Float64Array(n).fill(NaN); I.spA = new Float64Array(n).fill(NaN); I.spB = new Float64Array(n).fill(NaN);   // spA/spB at i = cloud value plotted at bar i (computed from i-26)
  for (let i = 51; i < n; i++) { I.ten[i] = midHL(h, l, i, 9); I.kij[i] = midHL(h, l, i, 26); }
  for (let i = 77; i < n; i++) { I.spA[i] = (I.ten[i - 26] + I.kij[i - 26]) / 2; I.spB[i] = midHL(h, l, i - 26, 52); }
  I.rsi = rsi(c, 14); I.rsi2 = rsi(c, 2);
  const f = ema(c, 12), s = ema(c, 26); I.macd = new Float64Array(n).fill(NaN); for (let i = 25; i < n; i++) I.macd[i] = f[i] - s[i]; I.macdS = new Float64Array(n).fill(NaN); { const m = ema(I.macd.slice(25), 9); for (let i = 0; i < m.length; i++) I.macdS[25 + i] = m[i]; }
  // supertrend 10,3
  I.stDir = new Int8Array(n); { let up = 0, dn = 0, dir = 1; for (let i = 1; i < n; i++) { const mid = (h[i] + l[i]) / 2, a = I.atr[i] * 3; if (!(a > 0)) continue; const bu = mid + a, bl = mid - a; up = bl > up || c[i - 1] < up ? bl : up; dn = bu < dn || c[i - 1] > dn || dn === 0 ? bu : dn; if (dir === 1 && c[i] < up) dir = -1; else if (dir === -1 && c[i] > dn) dir = 1; I.stDir[i] = dir; } }
  // previous FX day high/low (known at bar i)
  I.pdh = new Float64Array(n).fill(NaN); I.pdl = new Float64Array(n).fill(NaN); { let ch = -Infinity, cl = Infinity, ph = NaN, pl = NaN, cd = null; for (let i = 0; i < n; i++) { if (I.day[i] !== cd) { if (cd !== null) { ph = ch; pl = cl; } cd = I.day[i]; ch = -Infinity; cl = Infinity; } I.pdh[i] = ph; I.pdl[i] = pl; ch = Math.max(ch, h[i]); cl = Math.min(cl, l[i]); } }
  return I;
}
function votes(d, I, i, out) { const c = d.c[i], top = Math.max(I.spA[i], I.spB[i]), bot = Math.min(I.spA[i], I.spB[i]);
  out[0] = c > I.vw[i] ? 1 : -1; out[1] = I.e50[i] > I.e200[i] ? 1 : -1; out[2] = c > top ? 1 : c < bot ? -1 : 0; out[3] = I.macd[i] > I.macdS[i] ? 1 : -1; out[4] = I.cvd[i] > I.cvd[Math.max(0, i - 11)] ? 1 : -1; out[5] = I.stDir[i]; out[6] = c > I.e20[i] ? 1 : -1;
  out[7] = I.rsi[i] < 30 ? 1 : I.rsi[i] > 70 ? -1 : 0; out[8] = c < I.bbL[i] ? 1 : c > I.bbU[i] ? -1 : 0; out[9] = c < I.vwL[i] ? 1 : c > I.vwU[i] ? -1 : 0; out[10] = I.rsi2[i] < 5 ? 1 : I.rsi2[i] > 95 ? -1 : 0; out[11] = c > I.pdh[i] ? -1 : c < I.pdl[i] ? 1 : 0; }
function parl(d, I) { const n = d.t.length, eta = 0.05, H = 12, W = Array.from({ length: 4 }, () => new Float64Array(24).fill(1 / 24)), V = new Int8Array(n * 12), S = new Float32Array(n), tmp = new Int8Array(12), ss = new Int8Array(n);
  for (let i = 230; i < n; i++) { votes(d, I, i, tmp); V.set(tmp, i * 12); const h = new Date(d.t[i]).getUTCHours(); ss[i] = h < 7 ? 0 : h < 12 ? 1 : h < 17 ? 2 : 3; const j = i - H;
    if (j >= 230 && I.atr[j] > 0) { const r = Math.max(-2, Math.min(2, (d.c[i] - d.c[j]) / I.atr[j])), w = W[ss[j]]; let s = 0; for (let k = 0; k < 12; k++) { const v = V[j * 12 + k]; if (!v) continue; w[k] *= Math.exp(eta * v * r); w[k + 12] *= Math.exp(-eta * v * r); } for (let k = 0; k < 24; k++) s += w[k]; for (let k = 0; k < 24; k++) w[k] = 0.99 * w[k] / s + 0.01 / 24; }
    const w = W[ss[i]]; let num = 0, den = 0; for (let k = 0; k < 12; k++) { const v = tmp[k]; num += (w[k] - w[k + 12]) * v; den += (w[k] + w[k + 12]) * (v ? 1 : 0); } S[i] = den > 0 ? num / den : 0; }
  return S; }
const x = (a, b, i) => a[i - 1] <= b[i - 1] && a[i] > b[i], xd = (a, b, i) => a[i - 1] >= b[i - 1] && a[i] < b[i];
function score(d, I, i) { const c = d.c[i]; let s = 0; s += c > I.vw[i] ? 1 : -1; s += I.e50[i] > I.e200[i] ? 1 : -1; const top = Math.max(I.spA[i], I.spB[i]), bot = Math.min(I.spA[i], I.spB[i]); s += c > top ? 1 : c < bot ? -1 : 0; s += I.macd[i] > I.macdS[i] ? 1 : -1; s += I.cvd[i] > I.cvd[i - 11] ? 1 : -1; return s; }
const hr = t => new Date(t).getUTCHours();
const RULES = {
  VWAP_CROSS: (d, I, i) => I.day[i] === I.day[i - 1] ? (d.c[i - 1] <= I.vw[i - 1] && d.c[i] > I.vw[i] ? 1 : d.c[i - 1] >= I.vw[i - 1] && d.c[i] < I.vw[i] ? -1 : 0) : 0,
  VWAP_2SD_FADE: (d, I, i) => I.day[i] === I.day[i - 1] ? (d.l[i - 1] < I.vwL[i - 1] && d.c[i] > I.vwL[i] && d.c[i - 1] <= I.vwL[i - 1] ? 1 : d.h[i - 1] > I.vwU[i - 1] && d.c[i] < I.vwU[i] && d.c[i - 1] >= I.vwU[i - 1] ? -1 : 0) : 0,
  PDHL_BREAK: (d, I, i) => d.c[i] > I.pdh[i] && d.c[i - 1] <= I.pdh[i - 1] ? 1 : d.c[i] < I.pdl[i] && d.c[i - 1] >= I.pdl[i - 1] ? -1 : 0,
  PDHL_FADE: (d, I, i) => d.h[i] > I.pdh[i] && d.c[i] < I.pdh[i] && d.h[i - 1] <= I.pdh[i - 1] ? -1 : d.l[i] < I.pdl[i] && d.c[i] > I.pdl[i] && d.l[i - 1] >= I.pdl[i - 1] ? 1 : 0,
  BB_REENTRY: (d, I, i) => d.c[i - 1] < I.bbL[i - 1] && d.c[i] > I.bbL[i] ? 1 : d.c[i - 1] > I.bbU[i - 1] && d.c[i] < I.bbU[i] ? -1 : 0,
  BB_BREAK: (d, I, i) => d.c[i] > I.bbU[i] && d.c[i - 1] <= I.bbU[i - 1] ? 1 : d.c[i] < I.bbL[i] && d.c[i - 1] >= I.bbL[i - 1] ? -1 : 0,
  EMA50_PULL: (d, I, i) => I.e50[i] > I.e200[i] && d.l[i] <= I.e50[i] && d.c[i] > I.e50[i] && d.l[i - 1] > I.e50[i - 1] ? 1 : I.e50[i] < I.e200[i] && d.h[i] >= I.e50[i] && d.c[i] < I.e50[i] && d.h[i - 1] < I.e50[i - 1] ? -1 : 0,
  ICHI_TK_CLOUD: (d, I, i) => { const top = Math.max(I.spA[i], I.spB[i]), bot = Math.min(I.spA[i], I.spB[i]); return x(I.ten, I.kij, i) && d.c[i] > top ? 1 : xd(I.ten, I.kij, i) && d.c[i] < bot ? -1 : 0; },
  ICHI_CLOUD_BRK: (d, I, i) => { const t0 = Math.max(I.spA[i - 1], I.spB[i - 1]), b0 = Math.min(I.spA[i - 1], I.spB[i - 1]), top = Math.max(I.spA[i], I.spB[i]), bot = Math.min(I.spA[i], I.spB[i]); return d.c[i] > top && d.c[i - 1] <= t0 ? 1 : d.c[i] < bot && d.c[i - 1] >= b0 ? -1 : 0; },
  RSI_30_70: (d, I, i) => I.rsi[i - 1] < 30 && I.rsi[i] >= 30 ? 1 : I.rsi[i - 1] > 70 && I.rsi[i] <= 70 ? -1 : 0,
  RSI2_TREND: (d, I, i) => d.c[i] > I.e200[i] && I.rsi2[i] < 10 && I.rsi2[i - 1] >= 10 ? 1 : d.c[i] < I.e200[i] && I.rsi2[i] > 90 && I.rsi2[i - 1] <= 90 ? -1 : 0,
  MACD_X_TREND: (d, I, i) => x(I.macd, I.macdS, i) && I.macd[i] < 0 && d.c[i] > I.e200[i] ? 1 : xd(I.macd, I.macdS, i) && I.macd[i] > 0 && d.c[i] < I.e200[i] ? -1 : 0,
  CVD_FLIP: (d, I, i) => I.day[i] === I.day[i - 12] ? (I.cvd[i] > I.cvd[i - 6] && I.cvd[i - 1] <= I.cvd[i - 7] ? 1 : I.cvd[i] < I.cvd[i - 6] && I.cvd[i - 1] >= I.cvd[i - 7] ? -1 : 0) : 0,
  CVD_DIVERGE: (d, I, i) => { if (I.day[i] !== I.day[i - 8]) return 0; const pu = d.c[i] < d.c[i - 8] - I.atr[i], cu = I.cvd[i] > I.cvd[i - 8], pd = d.c[i] > d.c[i - 8] + I.atr[i], cd = I.cvd[i] < I.cvd[i - 8]; return pu && cu ? 1 : pd && cd ? -1 : 0; },
  SUPERTREND: (d, I, i) => I.stDir[i] !== I.stDir[i - 1] ? I.stDir[i] : 0,
  CONFLUENCE_5: (d, I, i) => { const s = score(d, I, i), p = score(d, I, i - 1); return s === 5 && p < 5 ? 1 : s === -5 && p > -5 ? -1 : 0; },
  PARL_X: null,   // filled per symbol (Parliament consensus crosses ±0.4)
  ASIA_BRK: (d, I, i) => { const h = hr(d.t[i]); if (h < 7 || h > 10) return 0; let hi = -Infinity, lo = Infinity, k = i - 1; for (; k >= i - 10 && hr(d.t[k]) < 7 && hr(d.t[k]) >= 0 && I.day[k] === I.day[i]; k--) { hi = Math.max(hi, d.h[k]); lo = Math.min(lo, d.l[k]); } if (!(hi > lo)) return 0; const first = h === 7 || d.c[i - 1] <= hi && d.c[i - 1] >= lo; return first && d.c[i] > hi && d.c[i - 1] <= hi ? 1 : first && d.c[i] < lo && d.c[i - 1] >= lo ? -1 : 0; },
  ASIA_FADE: (d, I, i) => { const h = hr(d.t[i]); if (h < 7 || h > 12) return 0; let hi = -Infinity, lo = Infinity; for (let k = i - 1; k >= i - 14 && I.day[k] === I.day[i]; k--) if (hr(d.t[k]) < 7) { hi = Math.max(hi, d.h[k]); lo = Math.min(lo, d.l[k]); } if (!(hi > lo)) return 0; return d.h[i] > hi && d.c[i] < hi && d.h[i - 1] <= hi ? -1 : d.l[i] < lo && d.c[i] > lo && d.l[i - 1] >= lo ? 1 : 0; },
  NY_ORB: (d, I, i) => { const h = hr(d.t[i]); if (h < 14 || h > 17) return 0; const k = i - (h - 13); if (k < 1 || hr(d.t[k]) !== 13) return 0; const hi = d.h[k], lo = d.l[k]; return d.c[i] > hi && d.c[i - 1] <= hi ? 1 : d.c[i] < lo && d.c[i - 1] >= lo ? -1 : 0; },
  RANDOM: null,   // chance control: random direction on ~3% of bars (seeded)
  EXHAUST: (d, I, i) => { const rg = d.h[i] - d.l[i]; if (!(rg > 2.5 * I.atr[i - 1])) return 0; return d.c[i] > d.o[i] ? -1 : 1; },   // huge-bar snap-back
};

const FN = ['TREND200', 'EMA50>200', 'DAILY', 'CALM', 'LDN/NY', 'NOTFRI', 'PARL', 'RSIOK'];
// NOTE: mask expression copied byte-for-byte from the search (incl. its operator precedence: for BUYs the RSI check folds into bit 1; 'RSIOK' = SELL with RSI > 30)
function prep(d, crypto) { const I = indicators(d, crypto), n = d.t.length, S = parl(d, I);
  const eD = (() => { const k = 2 / (24 * 50 + 1), o = new Float64Array(n); let e = d.c[0]; for (let i = 0; i < n; i++) { e = d.c[i] * k + e * (1 - k); o[i] = e; } return o; })();
  const atrA = (() => { const o = new Float64Array(n); let s = 0; for (let i = 0; i < n; i++) { s += I.atr[i] || 0; if (i >= 500) s -= I.atr[i - 500] || 0; o[i] = i >= 500 ? s / 500 : NaN; } return o; })();
  return { I, S, eD, atrA }; }
function maskAt(d, P, i, dir) { const { I, S, eD, atrA } = P, c = d.c[i], h = hr(d.t[i]), dow = new Date(d.t[i]).getUTCDay();
  return (dir * (c - I.e200[i]) > 0 ? 1 : 0) | (dir * (I.e50[i] - I.e200[i]) > 0 ? 2 : 0) | (dir * (c - eD[i]) > 0 ? 4 : 0) | (I.atr[i] < atrA[i] ? 8 : 0) | (h >= 7 && h < 17 ? 16 : 0) | (dow !== 5 ? 32 : 0) | (dir * S[i] > 0.2 ? 64 : 0) | (dir === 1 ? I.rsi[i] < 70 : I.rsi[i] > 30 ? 128 : 0); }
const need = f => f === 'none' ? 0 : f.split('+').reduce((m, k) => m | (1 << FN.indexOf(k)), 0);
const exitOf = x => { const m = /^T([\d.]+)\/S([\d.]+)$/.exec(x); return { T: +m[1], S: +m[2] }; };
// does setup fire on CLOSED bar i? → dir or 0
function fires(setup, d, P, i) { const f = setup.rule === 'PARL_X' ? ((d2, I2, j) => P.S[j] >= 0.4 && P.S[j - 1] < 0.4 ? 1 : P.S[j] <= -0.4 && P.S[j - 1] > -0.4 ? -1 : 0) : RULES[setup.rule]; if (!f || !(P.I.atr[i] > 0)) return 0;
  let dir = 0; try { dir = f(d, P.I, i); } catch (e) { dir = 0; } if (!dir) return 0; const m = maskAt(d, P, i, dir), nd = setup._need == null ? (setup._need = need(setup.f)) : setup._need; return (m & nd) === nd ? dir : 0; }
module.exports = { cost, indicators, parl, prep, fires, maskAt, need, exitOf, RULES, FN, hr };
