// CRT (Candle Range Theory) back-test — the owner's model (Nov 12 screenshots):
//  HTF (1H or 4H): candle 1 = range (CRH/CRL). Candle 2 sweeps CRL (or CRH) with its wick and CLOSES BACK INSIDE → key level = the sweep extreme.
//  LTF (5m for 1H, 15m for 4H): after candle 2 closes, wait for turtle soup / MSS: an LTF candle closes beyond the last LTF swing → entry M#1.
//  SL beyond the key level (+ buffer). TP1 = 50% of the CRT range, TP2 = the opposite CRT high/low. Half off at TP1, SL → break-even.
//  Costs: real OANDA spread per bar (buy at ask / sell at bid) + $6 per lot commission. Same-bar TP & SL → counted as SL (conservative).
const fs = require('fs'), DIR = '/home/user/.cache/crtbt';
const CONTRACT = { XAUUSD: 100, XAGUSD: 5000 }, commPx = (sym, px) => 6 / (CONTRACT[sym] || 100000) * (sym.startsWith('USD') ? px : 1);
function agg(m5, ms) { const out = []; let cur = null; for (const c of m5) { const k = Math.floor(c[0] / ms) * ms; if (!cur || cur[0] !== k) { if (cur) out.push(cur); cur = [k, c[1], c[2], c[3], c[4], c[5]]; } else { cur[2] = Math.max(cur[2], c[2]); cur[3] = Math.min(cur[3], c[3]); cur[4] = c[4]; cur[5] = c[5]; } } if (cur) out.push(cur); return out; }
function atr(C, n = 14) { const a = new Array(C.length).fill(null); let s = 0; for (let i = 1; i < C.length; i++) { const tr = Math.max(C[i][2] - C[i][3], Math.abs(C[i][2] - C[i - 1][4]), Math.abs(C[i][3] - C[i - 1][4])); if (i <= n) { s += tr; if (i === n) a[i] = s / n; } else a[i] = (a[i - 1] * (n - 1) + tr) / n; } return a; }
function ema(C, n) { const k = 2 / (n + 1), e = []; C.forEach((c, i) => e.push(i ? c[4] * k + e[i - 1] * (1 - k) : c[4])); return e; }
const H = 3600e3;
const cache = {};
function prep(sym) {
  if (cache[sym]) return cache[sym];
  const m5 = JSON.parse(fs.readFileSync(`${DIR}/m5_${sym}.json`, 'utf8'));
  const d = { sym, m5, m15: agg(m5, 15 * 60e3), h1: agg(m5, H), h4: agg(m5, 4 * H), d1: agg(m5, 24 * H) };
  d.a1 = atr(d.h1); d.a4 = atr(d.h4); d.e4 = ema(d.h4, 50); d.eD = ema(d.d1, 20); d.e1 = ema(d.h1, 50);
  return (cache[sym] = d);
}
// trend of the next timeframe up at time t: +1 / -1 (price vs EMA)
function trendAt(C, E, t) { let lo = 0, hi = C.length - 1, j = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (C[m][0] < t) { j = m; lo = m + 1; } else hi = m - 1; } j--; if (j < 1) return 0; return C[j][4] > E[j] ? 1 : C[j][4] < E[j] ? -1 : 0; }   // j-- : last CLOSED bar

function run(sym, o) {
  const d = prep(sym), HT = o.htf === 'h4' ? d.h4 : d.h1, A = o.htf === 'h4' ? d.a4 : d.a1, LT = o.htf === 'h4' ? d.m15 : d.m5, ms = o.htf === 'h4' ? 4 * H : H, lms = o.htf === 'h4' ? 15 * 60e3 : 5 * 60e3;
  const TU = o.htf === 'h4' ? [d.d1, d.eD] : [d.h4, d.e4];
  const F = run.F = { noEntry: 0, entry: 0, rr: 0, spr: 0, day: 0 }; const trades = []; let li = 0, busyUntil = 0; const day = {};
  for (let k = 2; k < HT.length - 1; k++) {
    const c1 = HT[k - 1], c2 = HT[k], T = c2[0] + ms; if (!A[k - 1]) continue;
    const rng = c1[2] - c1[3]; if (rng < o.minRng * A[k - 1]) continue;
    let dir = 0;
    if (c2[3] < c1[3] && c2[4] > c1[3] && c2[4] < c1[2] && c2[2] <= c1[2]) dir = 1;
    else if (c2[2] > c1[2] && c2[4] < c1[2] && c2[4] > c1[3] && c2[3] >= c1[3]) dir = -1;
    if (!dir) continue;
    if (o.trend) { const tr = trendAt(TU[0], TU[1], T); if (tr !== dir) continue; }
    const key = dir === 1 ? c2[3] : c2[2], crh = c1[2], crl = c1[3], mid = (crh + crl) / 2, tgt = dir === 1 ? crh : crl;
    const sweep = dir === 1 ? crl - key : key - crh; if (sweep < o.minSweep * A[k - 1]) continue;
    // LTF scan
    while (li < LT.length && LT[li][0] < T) li++;
    if (T < busyUntil) continue;
    const endT = T + o.win * ms; let ext = null, swing = null, piv = [], entry = null;
    for (let i = li; i < LT.length && LT[i][0] < endT; i++) {
      const b = LT[i];
      if ((dir === 1 && b[3] <= key) || (dir === -1 && b[2] >= key)) break;                      // key level broken → setup dead
      if (o.midKill && ((dir === 1 && b[2] >= mid) || (dir === -1 && b[3] <= mid))) break;       // ran to TP1 without us → missed
      // LTF swing (pivot 2-2) tracking
      if (i - 2 >= li) { const p = LT[i - 2], L1 = LT[i - 3] || p, L2 = LT[i - 4] || p, R1 = LT[i - 1], R2 = b;
        if (dir === 1 && p[2] >= L1[2] && p[2] >= L2[2] && p[2] > R1[2] && p[2] > R2[2]) piv.push(p[2]);
        if (dir === -1 && p[3] <= L1[3] && p[3] <= L2[3] && p[3] < R1[3] && p[3] < R2[3]) piv.push(p[3]); }
      ext = ext == null ? (dir === 1 ? b[3] : b[2]) : dir === 1 ? Math.min(ext, b[3]) : Math.max(ext, b[2]);
      if (o.lim) { const lp = dir === 1 ? crl : crh; if ((dir === 1 && b[3] <= lp) || (dir === -1 && b[2] >= lp)) { if (i === li && ((dir === 1 && b[1] < lp) || (dir === -1 && b[1] > lp))) break; entry = { i, t: b[0] + lms, px: lp - dir * (b[5] || 0) / 2, lim: 1 }; break; } continue; }
      const lvl = piv.length ? piv[piv.length - 1] : null;
      if (lvl != null && ((dir === 1 && b[4] > lvl) || (dir === -1 && b[4] < lvl))) {
        const h = new Date(b[0] + lms).getUTCHours(); if (o.sess && (h < o.sess[0] || h >= o.sess[1])) { piv = []; continue; }
        entry = { i, t: b[0] + lms, px: b[4] }; break;
      }
    }
    if (!entry) { F.noEntry++; continue; } F.entry++;
    const dk = new Date(entry.t).toISOString().slice(0, 10); if ((day[dk] || 0) >= o.maxDay) continue;
    const spr0 = LT[entry.i][5] || 0, eFill = entry.px + dir * spr0 / 2, buf = o.buf * A[k - 1], sl = key - dir * buf, risk = Math.abs(eFill - sl);
    if (!(risk > 0)) continue;
    const tp1 = eFill + dir * o.tp1f * Math.abs(mid - eFill), tp2 = tgt;
    if ((tp1 - eFill) * dir <= 0 || (tp2 - eFill) * dir <= 0) continue;
    if (Math.abs(tp1 - eFill) / risk < o.minRR) { F.rr++; continue; }
    if (spr0 / risk > o.maxSpr) { F.spr++; continue; }
    const cm = commPx(sym, entry.px) / risk;   // commission in R
    // manage
    let half = false, res = null, stop = sl, exitT = null; const maxT = entry.t + o.hold * ms;
    for (let i = entry.i + 1; i < LT.length; i++) {
      const b = LT[i], s = b[5] || spr0, bidL = b[3] - (dir === 1 ? s / 2 : -s / 2), bidH = b[2] - (dir === 1 ? s / 2 : -s / 2);   // exit side price (bid for buys, ask for sells)
      const lo = dir === 1 ? bidL : b[3] + s / 2, hi = dir === 1 ? bidH : b[2] + s / 2;
      const hitSL = dir === 1 ? lo <= stop : hi >= stop, hitT1 = dir === 1 ? hi >= tp1 : lo <= tp1, hitT2 = dir === 1 ? hi >= tp2 : lo <= tp2;
      if (!half) {
        if (hitSL) { res = -1; exitT = b[0]; break; }
        if (hitT1) { half = true; stop = eFill; if (hitT2) { res = 0.5 * Math.abs(tp1 - eFill) / risk + 0.5 * Math.abs(tp2 - eFill) / risk; exitT = b[0]; break; } continue; }
      } else {
        if (hitSL) { res = 0.5 * Math.abs(tp1 - eFill) / risk; exitT = b[0]; break; }
        if (hitT2) { res = 0.5 * Math.abs(tp1 - eFill) / risk + 0.5 * Math.abs(tp2 - eFill) / risk; exitT = b[0]; break; }
      }
      if (b[0] >= maxT) { const px = (b[4] - dir * s / 2), r = dir * (px - eFill) / risk; res = half ? 0.5 * Math.abs(tp1 - eFill) / risk + 0.5 * r : r; exitT = b[0]; break; }
    }
    if (res == null) continue;
    day[dk] = (day[dk] || 0) + 1; busyUntil = exitT;
    trades.push({ sym, t: entry.t, dir, win: half, r: res - cm, rr1: Math.abs(tp1 - eFill) / risk, rr2: Math.abs(tp2 - eFill) / risk });
  }
  return trades;
}
function stats(tr, days) { const n = tr.length, w = tr.filter(x => x.win).length, net = tr.reduce((a, x) => a + x.r, 0); let eq = 0, pk = 0, dd = 0; tr.slice().sort((a, b) => a.t - b.t).forEach(x => { eq += x.r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); });
  const fullLoss = tr.filter(x => x.r <= -0.9).length;
  return { n, perDay: +(n / days).toFixed(2), win: n ? +(100 * w / n).toFixed(1) : 0, fullLoss: n ? +(100 * fullLoss / n).toFixed(1) : 0, net: +net.toFixed(1), avg: n ? +(net / n).toFixed(3) : 0, dd: +dd.toFixed(1) }; }
module.exports = { prep, run, stats };
