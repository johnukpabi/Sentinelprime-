// LiquidityX-style ORDER FLOW engine (Nov 25 2026, owner: "Pull up every super advanced intelligent world class everything on this picture" → Build + test, all markets).
// Works on M5 bars [t,o,h,l,c,vol,takerBuy|null]. Crypto: real delta = 2*takerBuy - vol. FX/metals/oil: OANDA tick volume, delta estimated from bar shape.
// Everything is causal (computed at the close of each 15m bar from data up to that close). Shared by the backtest and the live desk.
'use strict';
const M5 = 300e3, M15 = 900e3, H1 = 3600e3, D1 = 864e5;
const deltaOf = b => b[6] != null ? 2 * b[6] - b[5] : (b[2] > b[3] ? b[5] * (b[4] - b[1]) / (b[2] - b[3]) : 0);
const weekStart = (t, crypto) => { const off = crypto ? 0 : 2 * H1, x = t + off, dow = (new Date(x).getUTCDay() + 6) % 7; return Math.floor(x / D1) * D1 - dow * D1 - off + (crypto ? 0 : -0); };   // Monday 00:00 UTC (crypto) / Sunday 22:00 UTC (FX)
const dayStart = (t, crypto) => { const off = crypto ? 0 : 2 * H1; return Math.floor((t + off) / D1) * D1 - off; };   // FX day = 22:00 UTC (NY 5pm)

function profile(bars, nb = 48) {   // volume profile of a set of M5 bars → POC / VAH / VAL (70%)  (the "footprint" summed over a session)
  let lo = Infinity, hi = -Infinity; for (const b of bars) { lo = Math.min(lo, b[3]); hi = Math.max(hi, b[2]); }
  if (!(hi > lo)) return null; const w = (hi - lo) / nb, H = new Array(nb).fill(0);
  for (const b of bars) { const a = Math.max(0, Math.min(nb - 1, Math.floor((b[3] - lo) / w))), z = Math.max(0, Math.min(nb - 1, Math.floor((b[2] - lo) / w))), v = (b[5] || 0) / (z - a + 1); for (let k = a; k <= z; k++) H[k] += v; }
  let p = 0; for (let k = 1; k < nb; k++) if (H[k] > H[p]) p = k;
  const tot = H.reduce((a, x) => a + x, 0); let a = p, z = p, acc = H[p];
  while (acc < 0.7 * tot && (a > 0 || z < nb - 1)) { const up = z < nb - 1 ? H[z + 1] : -1, dn = a > 0 ? H[a - 1] : -1; if (up >= dn) acc += H[++z]; else acc += H[--a]; }
  return { poc: lo + (p + 0.5) * w, vah: lo + (z + 1) * w, val: lo + a * w, hi, lo };
}

// Build 15m state series. Returns array of rows at each 15m close with every order-flow reading.
function build(m5, crypto, BAR = M15, WEEK = false) {
  const out = [], slotV = new Map();   // time-of-day volume memory (last 20 days per 15m slot)
  let day = null, dBars = [], prev = null, prevPrev = null, vw = 0, vv = 0, vv2 = 0, cvd = 0, sHi = -Infinity, sLo = Infinity, cvdAtHi = 0, cvdAtLo = 0, cvdMax = -Infinity, cvdMin = Infinity, asH = -Infinity, asL = Infinity, sVol = 0;
  let trs = [], atr = null, prevC = null, dOpen = null, dc = [], e20 = null, e50 = null, dTr = 0;
  for (let i = 0; i + 2 < m5.length; i += 0) {
    const t0 = Math.floor(m5[i][0] / BAR) * BAR; let j = i; const grp = []; while (j < m5.length && m5[j][0] < t0 + BAR) grp.push(m5[j++]); i = j;
    if (!grp.length) continue;
    const ds = WEEK ? weekStart(t0, crypto) : dayStart(t0, crypto);
    if (ds !== day) { if (dBars.length > (WEEK ? 200 : 20)) { prevPrev = prev; prev = { ...profile(dBars), vwap: vv ? vw / vv : null, close: dBars[dBars.length - 1][4], cvd, vol: sVol };
        const dcl = prev.close; e20 = e20 == null ? dcl : e20 + (dcl - e20) * 2 / 21; e50 = e50 == null ? dcl : e50 + (dcl - e50) * 2 / 51; dc.push(dcl); dTr = dc.length < 50 ? 0 : dcl > e20 && e20 > e50 ? 1 : dcl < e20 && e20 < e50 ? -1 : 0; }
      day = ds; dBars = []; vw = vv = vv2 = cvd = sVol = 0; sHi = -Infinity; sLo = Infinity; cvdMax = -Infinity; cvdMin = Infinity; asH = -Infinity; asL = Infinity; dOpen = grp[0][1]; }
    let o = grp[0][1], h = -Infinity, l = Infinity, c = grp[grp.length - 1][4], v = 0, dl = 0;
    for (const b of grp) { h = Math.max(h, b[2]); l = Math.min(l, b[3]); v += b[5]; const dd = deltaOf(b); dl += dd; const tp = (b[2] + b[3] + b[4]) / 3; vw += tp * b[5]; vv += b[5]; vv2 += tp * tp * b[5]; dBars.push(b); }
    const pHi = sHi, pLo = sLo, pCvdMax = cvdMax, pCvdMin = cvdMin;
    cvd += dl; sVol += v;
    if (h > sHi) { sHi = h; cvdAtHi = cvd; } if (l < sLo) { sLo = l; cvdAtLo = cvd; } cvdMax = Math.max(cvdMax, cvd); cvdMin = Math.min(cvdMin, cvd);
    const hr = (t0 - ds) / H1; if (hr < 8) { asH = Math.max(asH, h); asL = Math.min(asL, l); }   // first 8h of the day = Asia
    const tr = prevC == null ? h - l : Math.max(h - l, Math.abs(h - prevC), Math.abs(l - prevC)); atr = atr == null ? tr : (atr * 13 + tr) / 14; prevC = c;
    const slot = Math.round(((t0 - dayStart(t0, crypto)) % D1) / BAR), mem = slotV.get(slot) || []; const avgV = mem.length >= 5 ? mem.reduce((a, x) => a + x, 0) / mem.length : null; mem.push(v); if (mem.length > 20) mem.shift(); slotV.set(slot, mem);
    const vwap = vv ? vw / vv : c, sd = vv ? Math.sqrt(Math.max(0, vv2 / vv - vwap * vwap)) : 0;
    out.push({ t: t0 + BAR, o, h, l, c, v, dl, avgV, rv: avgV ? v / avgV : null, cvd, sVol, vwap, sd, sHi, sLo, pHi, pLo, pCvdMax, pCvdMin, cvdAtHi, cvdAtLo, cvdMax, cvdMin, atr, hr, asH, asL, prev, prevPrev, dOpen, ds, dTr, i5: i });
  }
  return out;
}
module.exports = { weekStart, build, profile, deltaOf, dayStart, M5, M15, H1, D1 };
