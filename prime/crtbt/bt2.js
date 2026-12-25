// CRT back-test v2 — more entry / exit / filter choices. Same honest costs as bt.js (real spread + $6/lot commission, same-bar TP&SL = SL).
const fs = require('fs'), DIR = '/home/user/.cache/crtbt';
const CONTRACT = { XAUUSD: 100, XAGUSD: 5000 }, commPx = (sym, px) => 6 / (CONTRACT[sym] || 100000) * (sym.startsWith('USD') ? px : 1);
const H = 3600e3;
function agg(m5, ms, off = 0) { const out = []; let cur = null; for (const c of m5) { const k = Math.floor((c[0] - off) / ms) * ms + off; if (!cur || cur[0] !== k) { if (cur) out.push(cur); cur = [k, c[1], c[2], c[3], c[4], c[5]]; } else { cur[2] = Math.max(cur[2], c[2]); cur[3] = Math.min(cur[3], c[3]); cur[4] = c[4]; cur[5] = c[5]; } } if (cur) out.push(cur); return out; }
function atr(C, n = 14) { const a = new Array(C.length).fill(null); let s = 0; for (let i = 1; i < C.length; i++) { const tr = Math.max(C[i][2] - C[i][3], Math.abs(C[i][2] - C[i - 1][4]), Math.abs(C[i][3] - C[i - 1][4])); if (i <= n) { s += tr; if (i === n) a[i] = s / n; } else a[i] = (a[i - 1] * (n - 1) + tr) / n; } return a; }
function ema(C, n) { const k = 2 / (n + 1), e = []; C.forEach((c, i) => e.push(i ? c[4] * k + e[i - 1] * (1 - k) : c[4])); return e; }
function idxBefore(C, t) { let lo = 0, hi = C.length - 1, j = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (C[m][0] < t) { j = m; lo = m + 1; } else hi = m - 1; } return j; }
const cache = {};
function prep(sym) {
  if (cache[sym]) return cache[sym];
  const m5 = JSON.parse(fs.readFileSync(`${DIR}/m5_${sym}.json`, 'utf8'));
  // 4H aligned to New-York-close style boundaries (22:00 UTC start) like most brokers / TradingView OANDA
  const d = { sym, m5, m15: agg(m5, 15 * 60e3), h1: agg(m5, H), h4: agg(m5, 4 * H, 2 * H), d1: agg(m5, 24 * H, 22 * H) };
  d.a1 = atr(d.h1); d.a4 = atr(d.h4); d.aD = atr(d.d1); d.e4 = ema(d.h4, 50); d.eD = ema(d.d1, 20);
  return (cache[sym] = d);
}
function trendAt(C, E, t) { const j = idxBefore(C, t) - 1; if (j < 1) return 0; return C[j][4] > E[j] ? 1 : C[j][4] < E[j] ? -1 : 0; }
// was the sweep extreme also beyond a bigger liquidity level? (previous day low/high, or an N-bar HTF swing)
function keyConfluence(d, HT, k, dir, key, mode) {
  if (mode === 'pd') { const j = idxBefore(d.d1, HT[k][0]) - 0; const pd = d.d1[j - 1] && d.d1[j]?.[0] <= HT[k][0] ? d.d1[j - 1] : d.d1[j]; if (!pd) return false; return dir === 1 ? key < pd[3] : key > pd[2]; }
  if (mode === 'sw20') { let ext = dir === 1 ? Infinity : -Infinity; for (let i = Math.max(0, k - 21); i < k - 1; i++) ext = dir === 1 ? Math.min(ext, HT[i][3]) : Math.max(ext, HT[i][2]); return dir === 1 ? key < ext : key > ext; }
  return true;
}
function run(sym, o) {
  const d = prep(sym), is4 = o.htf === 'h4', HT = is4 ? d.h4 : d.h1, A = is4 ? d.a4 : d.a1, LT = is4 ? d.m15 : d.m5, ms = is4 ? 4 * H : H, lms = is4 ? 15 * 60e3 : 5 * 60e3;
  const TU = is4 ? [d.d1, d.eD] : [d.h4, d.e4];
  const trades = []; let li = 0, busyUntil = 0; const day = {};
  for (let k = 2; k < HT.length - 1; k++) {
    const c1 = HT[k - 1], c2 = HT[k], T = c2[0] + ms; if (!A[k - 1]) continue;
    if (o.hours && !o.hours.includes(new Date(c1[0]).getUTCHours())) continue;
    const rng = c1[2] - c1[3]; if (rng < o.minRng * A[k - 1] || rng > (o.maxRng || 99) * A[k - 1]) continue;
    let dir = 0;
    if (c2[3] < c1[3] && c2[4] > c1[3] && c2[4] < c1[2] && c2[2] <= c1[2]) dir = 1;
    else if (c2[2] > c1[2] && c2[4] < c1[2] && c2[4] > c1[3] && c2[3] >= c1[3]) dir = -1;
    if (!dir || (o.side && o.side !== dir)) continue;
    const key = dir === 1 ? c2[3] : c2[2], crh = c1[2], crl = c1[3], mid = (crh + crl) / 2, tgt = dir === 1 ? crh : crl;
    const sweep = dir === 1 ? crl - key : key - crh; if (sweep < o.minSweep * A[k - 1] || sweep > (o.maxSweep || 99) * rng) continue;
    const cpos = dir === 1 ? (c2[4] - crl) / rng : (crh - c2[4]) / rng; if (cpos > o.maxCpos) continue;     // how far back inside c2 closed (0 = at the edge)
    if (o.c1col && ((dir === 1 && c1[4] > c1[1]) || (dir === -1 && c1[4] < c1[1]))) continue;               // c1 must be the "opposite" colour (bear c1 for a buy)
    if (o.trend) { const tr = trendAt(TU[0], TU[1], T); if (tr !== dir * (o.trend === -1 ? -1 : 1)) continue; }
    if (o.conf && !keyConfluence(d, HT, k, dir, key, o.conf)) continue;
    while (li < LT.length && LT[li][0] < T) li++;
    if (!o.noBusy && T < busyUntil) continue;
    let entry = null;
    if (o.entry === 'mkt') { const b = LT[li]; if (!b) continue; entry = { i: li - 1, t: T, px: c2[4] }; if (li - 1 < 0) continue; }
    else {
      const endT = T + o.win * ms; let piv = [];
      const lp = o.entry === 'lim' ? (dir === 1 ? crl : crh) : o.entry === 'fib' ? key + dir * o.fib * (dir === 1 ? crl - key : key - crh) * 1 : null;
      for (let i = li; i < LT.length && LT[i][0] < endT; i++) {
        const b = LT[i];
        if (lp != null && ((dir === 1 && b[3] <= lp) || (dir === -1 && b[2] >= lp))) { const gap = (dir === 1 && b[1] < lp) || (dir === -1 && b[1] > lp); entry = { i, t: b[0], px: gap ? b[1] : lp, sameBar: true }; break; }   // limit filled (checked BEFORE the key-break test so a fill-then-stop bar is a loss)
        if ((dir === 1 && b[3] <= key) || (dir === -1 && b[2] >= key)) break;
        if (o.midKill && ((dir === 1 && b[2] >= mid) || (dir === -1 && b[3] <= mid))) break;
        if (lp != null) { if ((dir === 1 && b[3] <= lp) || (dir === -1 && b[2] >= lp)) { if ((dir === 1 && b[1] < lp) || (dir === -1 && b[1] > lp)) { entry = { i, t: b[0], px: b[1] }; } else entry = { i, t: b[0], px: lp }; break; } continue; }
        if (i - 2 >= li) { const p = LT[i - 2], L1 = LT[i - 3] || p, L2 = LT[i - 4] || p, R1 = LT[i - 1], R2 = b;
          if (dir === 1 && p[2] >= L1[2] && p[2] >= L2[2] && p[2] > R1[2] && p[2] > R2[2]) piv.push(p[2]);
          if (dir === -1 && p[3] <= L1[3] && p[3] <= L2[3] && p[3] < R1[3] && p[3] < R2[3]) piv.push(p[3]); }
        const lvl = piv.length ? piv[piv.length - 1] : (o.firstBar ? (dir === 1 ? LT[Math.max(li, i - 1)][2] : LT[Math.max(li, i - 1)][3]) : null);
        if (lvl != null && i > li && ((dir === 1 && b[4] > lvl) || (dir === -1 && b[4] < lvl))) { entry = { i, t: b[0] + lms, px: b[4] }; break; }
      }
    }
    if (!entry) continue;
    const h = new Date(entry.t).getUTCHours(); if (o.sess && (h < o.sess[0] || h >= o.sess[1])) continue;
    const dk = new Date(entry.t).toISOString().slice(0, 10); if (!o.noBusy && (day[dk] || 0) >= o.maxDay) continue;
    const spr0 = (LT[entry.i] || LT[li])[5] || 0, eFill = entry.px + dir * spr0 / 2, sl = key - dir * o.buf * A[k - 1], risk = Math.abs(eFill - sl);
    if (!(risk > 0) || (sl - eFill) * dir >= 0) continue;
    const tp1 = eFill + dir * o.tp1f * Math.abs(mid - eFill), tp2 = eFill + dir * o.tp2f * Math.abs(tgt - eFill);
    if ((mid - eFill) * dir <= 0) continue;                        // must be on the "cheap" side of the 50% level
    const rr1 = Math.abs(tp1 - eFill) / risk, rr2 = Math.abs(tp2 - eFill) / risk;
    if ((o.exit === 'tp2' ? rr2 : rr1) < o.minRR) continue;
    if (spr0 / risk > o.maxSpr) continue;
    const cm = commPx(sym, entry.px) / risk;
    let half = false, res = null, stop = sl, exitT = null; const maxT = entry.t + o.hold * ms;
    if (entry.sameBar) { const b = LT[entry.i]; if ((dir === 1 && b[3] - (b[5] || 0) / 2 <= sl) || (dir === -1 && b[2] + (b[5] || 0) / 2 >= sl)) { day[dk] = (day[dk] || 0) + 1; busyUntil = b[0]; trades.push({ sym, t: entry.t, dir, win: false, r: -1 - cm, g: -1 }); continue; } }
    const T1 = o.exit === 'tp2' ? tp2 : tp1;
    for (let i = entry.i + 1; i < LT.length; i++) {
      const b = LT[i], s = b[5] || spr0, lo = b[3] - dir * s / 2, hi = b[2] - dir * s / 2;
      const hitSL = dir === 1 ? lo <= stop : hi >= stop, hitT1 = dir === 1 ? hi >= T1 : lo <= T1, hitT2 = dir === 1 ? hi >= tp2 : lo <= tp2;
      if (o.exit !== 'split') { if (hitSL) { res = (stop - eFill) * dir / risk; exitT = b[0]; break; } if (hitT1) { res = Math.abs(T1 - eFill) / risk; half = true; exitT = b[0]; break; }
        if (o.be && !half && (dir === 1 ? hi >= tp1 : lo <= tp1)) stop = eFill; }
      else if (!half) {
        if (hitSL) { res = -1; exitT = b[0]; break; }
        if (hitT1) { half = true; stop = eFill; if (hitT2) { res = 0.5 * rr1 + 0.5 * rr2; exitT = b[0]; break; } continue; }
      } else {
        if (hitSL) { res = 0.5 * rr1; exitT = b[0]; break; }
        if (hitT2) { res = 0.5 * rr1 + 0.5 * rr2; exitT = b[0]; break; }
      }
      if (b[0] >= maxT) { const px = b[4] - dir * s / 2, r = dir * (px - eFill) / risk; res = o.exit === 'split' && half ? 0.5 * rr1 + 0.5 * r : r; if (o.exit !== 'split') half = r > 0; exitT = b[0]; break; }
    }
    if (res == null) continue;
    day[dk] = (day[dk] || 0) + 1; busyUntil = exitT;
    let f = null; if (o.feat) { const A1 = A[k - 1], jD = idxBefore(d.d1, T) - 1, pdD = d.d1[jD], hh = HT.slice(Math.max(0, k - 21), k - 1);
      const hi20 = Math.max(...hh.map(x => x[2])), lo20 = Math.min(...hh.map(x => x[3])), aHist = A.slice(Math.max(0, k - 120), k).filter(x => x); 
      f = { rngA: rng / A1, swA: sweep / A1, swR: sweep / rng, cpos, c1bull: +(c1[4] > c1[1]) * dir, c1body: Math.abs(c1[4] - c1[1]) / rng, c2body: Math.abs(c2[4] - c2[1]) / (c2[2] - c2[3] || 1), c2col: Math.sign(c2[4] - c2[1]) * dir,
        tr: trendAt(TU[0], TU[1], T) * dir, trD: trendAt(d.d1, d.eD, T) * dir, pdl: pdD ? (dir === 1 ? (pdD[3] - key) : (key - pdD[2])) / A1 : 0, sw20: dir === 1 ? (lo20 - key) / A1 : (key - hi20) / A1,
        pos20: dir === 1 ? (crl - lo20) / (hi20 - lo20 || 1) : (hi20 - crh) / (hi20 - lo20 || 1), atrPct: aHist.filter(x => x < A1).length / (aHist.length || 1), hour: new Date(T).getUTCHours(), dow: new Date(T).getUTCDay(),
        rr1, rr2, sprR: spr0 / risk, riskA: risk / A1, waitBars: entry.i - li, dir, sym: ['XAUUSD','XAGUSD','EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD'].indexOf(sym) }; }
    trades.push({ sym, t: entry.t, dir, win: half, r: res - cm, g: res, f });
  }
  return trades;
}
function stats(tr, days) { const n = tr.length, w = tr.filter(x => x.win).length, net = tr.reduce((a, x) => a + x.r, 0), gross = tr.reduce((a, x) => a + x.g, 0); let eq = 0, pk = 0, dd = 0; tr.slice().sort((a, b) => a.t - b.t).forEach(x => { eq += x.r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); });
  return { n, pd: +(n / days).toFixed(2), win: n ? +(100 * w / n).toFixed(1) : 0, net: +net.toFixed(1), gross: +gross.toFixed(1), avg: n ? +(net / n).toFixed(3) : 0, dd: +dd.toFixed(1) }; }
module.exports = { prep, run, stats };
