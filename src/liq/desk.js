/* 💧 LIQUIDITY — pure liquidity-concepts engine inside Sentinel Prime. Own folder, own data (OKX public candles), own state, own page section.
   Rule = the exact rule that tested best (1 year, 17 markets, fees paid, no look-ahead):
   • Trend from structure: daily EMAs 8>21>55 (or 8<21<55) AND daily close on the right side of EMA21.
   • Liquidity sweep / stop hunt on a CLOSED 1h candle: price runs the stops beyond the last 24h low (sell-side liquidity, for a BUY)
     or the last 24h high (buy-side liquidity, for a SELL) — or beyond the previous day's low/high — and CLOSES back inside,
     with a strong rejection (close in the top/bottom 40% of the candle). Only WITH the daily trend (sweeps against the trend lost heavily).
   • Entry at that close · Stop just beyond the sweep wick (0.1 ATR) · Target = the opposite liquidity pool (72h high/low), at least 1.5R.
   • Stop must be ≥ 0.4% away (so fees can't eat it) · max hold 48h · ONE signal per day (first clean sweep of the WAT day).
   • v1.9.71: ONLY the app's own markets (26 forex pairs, gold, silver, WTI, Brent, BTC, ETH) · no forced trade — a day without a clean sweep has no signal.
   CPU-light: one scan per hour (≈51 small requests), a price check every 2 min only while a trade is open. */
'use strict';
const fs = require('fs'), path = require('path');
const T = require('./trend');
const H = 3600e3, D = 24 * H, H4 = 4 * H, COST = 0.0014, MAXH = 48 * H;
let SYMS = [];
const NAME = { XAUUSD: 'GOLD', XAGUSD: 'SILVER', USOIL: 'WTI OIL', UKOIL: 'BRENT OIL', BTCUSD: 'BITCOIN', ETHUSD: 'ETHEREUM' };
const UA = { 'User-Agent': 'Mozilla/5.0 SentinelPrimeLiquidity/1.0' };
const TEST = [
  'v1.9.74 replay with THIS engine on the app’s 32 markets (Nov 2025 → Nov 2026, costs paid): max 1 a day = 232 signals, 29.3% won, −0.1R (break-even).',
  'Max 3 a day (now) = 512 signals (about 1.9 a day), 28.5% won, +10.6R, PF 1.03 — first half −11.9R, second half +22.5R. A SMALL edge with long losing runs (worst −32.8R). Use small risk.',
  'Forcing exactly 3 trades every day LOST (−59.5R) → never forced: no clean sweep = no signal. A high-win version (wide stop, small target) also lost (−22.1R).',
  'Sweeps AGAINST the daily trend lose heavily → never traded. Closed candles only · stop counted first · OANDA spread + slippage, 0.14% on BTC/ETH.'];
const TEST2 = [
  'v2.0.12 crypto daily sweep · Binance daily candles 2017 → Nov 2026 · 15 OKX coins · 0.14% cost per trade · stop counted first · one trade per coin and plan at a time.',
  '💧 Sweep 2R (all 15 coins): 364 trades · 42.3% won · +48.1R · first half +23.7R · second half +24.3R. Kept (strong AND a top money-maker): SOL · BNB · AVAX · NEAR · SUI.',
  '🎯 Sweep 90 (all 15 coins): 568 trades · 90.1% won · +5.5R (+4.6R / +0.9R). v2.0.13 focus — kept only on the top coins: SOL · NEAR · SUI (XRP · ADA · DOT · BCH were strong but small earners → benched). Wins are small (≈ +0.1R), one loss ≈ −1R.',
  'BTC and ETH were NOT strong here (BTC 2R plan: second half −0.1R · ETH −3.4R) → not traded by this engine. The old 1H sweep lost on every coin (BTC −122R, ETH −77R in 3 years) → retired.',
  'Coins were picked on the same history they were tested on, so the live record may be weaker. Past results do not guarantee future results.'];
const MAXD = 3;   // v1.9.74: up to 3 signals a day (owner order), never forced
module.exports = function (o) {
  const CRY = o.crypto || null;   /* v2.0.12 💧 CRYPTO FOCUS (owner Nov 26 "LIQUIDITY should focus on cryptos"): own OKX coin list from lib/strong.js */
  SYMS = CRY ? CRY.map(m => m.sym) : (o.markets || []).filter(m => m.cls !== 'synthetic').map(m => m.sym);
  const MD = require('./data')((o.markets || []).filter(m => m.cls !== 'synthetic').concat(CRY || []));
  const PL = o.plans || {}; if (CRY) for (const m of CRY) NAME[m.sym] = NAME[m.sym] || String(m.name || m.sym).toUpperCase();
  const FILE = path.join(o.dataDir, 'liq-state.json'), log = o.log || (() => {});
  let S = { v: 1, open: [], closed: [], day: null, map: {}, lastBar: 0, scanAt: 0, err: null, seq: 0, form: {}, fPush: {}, fN: {} };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.v === 1) S = Object.assign(S, j); } catch (e) { }
  const RX = w => !/stop loss|^SL$|target|^TP|break.?even|stopped at entry/i.test(w || '');   /* v1.9.99 owner 25 Nov: a signal that drops by an EXIT RULE (time / candle / event, not SL or TP) is DELETED from the board + record */
  { const n0 = S.closed.length; S.closed = S.closed.filter(x => x.st !== 'closed' || !RX(x.why2)); if (S.closed.length < n0) { try { fs.writeFileSync(FILE, JSON.stringify(S)); } catch (e) { } (o.log || console.log)('[LIQ] 🗑 deleted ' + (n0 - S.closed.length) + ' rule-exit signals from the board'); } }
  if (!CRY) { const gone = S.open.filter(x => !SYMS.includes(x.sym)); if (gone.length) { gone.forEach(x => { x.st = 'closed'; x.end = Date.now(); x.exit = x.now; x.r = x.rNow != null ? x.rNow : 0; x.why2 = 'retired · market not in the app (v1.9.71)'; }); S.open = S.open.filter(x => SYMS.includes(x.sym)); S.closed = gone.concat(S.closed); S.map = {}; } }   // v1.9.71
  let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { log('[LIQ] save ' + e.message); } }, 400); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function candles(sym, bar, n) { const tf = { '1H': 'h1', '4H': 'h4', '1Dutc': 'd1' }[bar]; return (await MD.candles(sym, tf, n)).map(b => [b.t, b.o, b.h, b.l, b.c, 0]); }
  async function get(u) { let last = ''; for (let k = 0; k < 3; k++) { try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(12000) }); if (r.ok) { const j = await r.json(); if (j.code === '0') return j.data; last = 'code ' + j.code; } else last = 'HTTP ' + r.status; } catch (e) { last = e.message; } await sleep(800 * (k + 1)); } throw new Error('OKX ' + last); }
  const atrS = B => { const a = new Array(B.length).fill(0); let v = 0; for (let i = 1; i < B.length; i++) { const tr = Math.max(B[i][2] - B[i][3], Math.abs(B[i][2] - B[i - 1][4]), Math.abs(B[i][3] - B[i - 1][4])); v = i < 15 ? (v * (i - 1) + tr) / i : v + (tr - v) / 14; a[i] = v; } return a; };
  const dpOf = p => p >= 1000 ? 2 : p >= 100 ? 3 : p >= 1 ? 4 : p >= 0.1 ? 5 : 6;
  const dayW = t => Math.floor((t + H) / D);   // WAT day
  const R3 = x => +(+x).toFixed(3);
  // equal highs/lows: ≥2 other swing points within 0.15 ATR of the level in the last 24h
  const eqCount = (h1, j, lvl, side, atr) => { let n = 0; for (let k = j - 24; k < j; k++) if (Math.abs((side > 0 ? h1[k][3] : h1[k][2]) - lvl) <= 0.15 * atr) n++; return n; };
  function analyseSym(sym, h1, h4, d1) {
    const j = h1.length - 1, t = h1[j][0] + H, [, , hi, lo, cl] = h1[j], at = atrS(h1), atr = at[j];
    const A = T.analyse(sym, '4h', h4.slice(-200)), Dd = T.analyse(sym, '1d', d1.slice(-120)), pd = d1[d1.length - 1];
    const dTrend = Dd.ema_align === 1 && Dd.close > Dd.ema21 ? 1 : Dd.ema_align === -1 && Dd.close < Dd.ema21 ? -1 : 0;
    let ssl = Infinity, bsl = -Infinity, tHi = -Infinity, tLo = Infinity; for (let k = j - 24; k < j; k++) { ssl = Math.min(ssl, h1[k][3]); bsl = Math.max(bsl, h1[k][2]); }
    for (let k = j - 72; k < j; k++) { tHi = Math.max(tHi, h1[k][2]); tLo = Math.min(tLo, h1[k][3]); }
    let wHi = -Infinity, wLo = Infinity; for (let k = Math.max(0, d1.length - 7); k < d1.length; k++) { wHi = Math.max(wHi, d1[k][2]); wLo = Math.min(wLo, d1[k][3]); }
    const m = { sym, name: NAME[sym] || null, px: cl, dp: dpOf(cl), t, dTrend, h4Trend: A.ema_align, score: A.mom_score, mdir: A.mom_dir,
      pools: { bsl24: bsl, ssl24: ssl, pdh: pd[2], pdl: pd[3], wkHi: wHi, wkLo: wLo, eqH: eqCount(h1, j, bsl, -1, atr) >= 2, eqL: eqCount(h1, j, ssl, 1, atr) >= 2, drawUp: tHi, drawDn: tLo }, cand: [] };
    for (const dir of [1, -1]) {
      const pool = dir > 0 ? ssl : bsl, target = dir > 0 ? tHi : tLo, pdl = dir > 0 ? pd[3] : pd[2];
      const swept = dir > 0 ? lo < pool && cl > pool : hi > pool && cl < pool, pdSw = dir > 0 ? lo < pdl && cl > pdl : hi > pdl && cl < pdl;
      const rng = hi - lo || 1e-12, rej = dir > 0 ? (cl - lo) / rng : (hi - cl) / rng;
      if (!(swept || pdSw) || rej < 0.6) continue;
      const entry = cl, sl = dir > 0 ? lo - 0.1 * atr : hi + 0.1 * atr, risk = Math.abs(entry - sl);
      const lvl = swept ? pool : pdl, eq = eqCount(h1, j, lvl, dir, atr) >= 2;
      m.sweep = { dir, lvl, swept, pd: pdSw, eq, wick: dir > 0 ? lo : hi, withTrend: dTrend === dir, t };
      if (dTrend !== dir) continue;                         // never against the daily trend
      if (risk / entry < 0.004) continue;                   // stop too tight for fees
      const tgtR = dir * (target - entry) / risk, rr = Math.max(1.5, tgtR), tp = entry + dir * rr * risk;
      m.cand.push({ kind: 'sweep', sym, dir, entry, sl, tp, rr: R3(rr), pool: target, lvl, swept, pd: pdSw, eq, rej: R3(rej), score: A.mom_dir === dir ? A.mom_score : 0, t, dp: m.dp,
        why: (pdSw && !swept ? (dir > 0 ? "Previous day's low" : "Previous day's high") : (dir > 0 ? '24h low (sell-side stops)' : '24h high (buy-side stops)')) + (eq ? ' · equal ' + (dir > 0 ? 'lows' : 'highs') + ' (stacked stops)' : '') + ' swept and reclaimed' });
    }
    // trend fallback candidate (used only at 21:00 WAT if the day has no clean sweep) — exactly as tested
    if (A.mom_dir) { const dir = A.mom_dir, c4 = h4[h4.length - 1], t4 = c4[0] + H4, px = c4[4], tpp = Math.min(2, 2 * A.atr_pct), dist = Math.min(1.5 * A.atr, px * tpp / 100), sl = px - dir * dist;
      let g = dir > 0 ? -Infinity : Infinity; for (let k = h4.length - 61; k < h4.length - 1; k++) if (k >= 0) g = dir > 0 ? Math.max(g, h4[k][2]) : Math.min(g, h4[k][3]);
      const rr = Math.max(1.5, dir * (g - px) / dist);
      m.trend = { kind: 'trend', sym, dir, entry: px, sl, tp: px + dir * rr * dist, rr: R3(rr), pool: g, t: t4, dp: dpOf(px), score: A.mom_score,
        dok: !(Dd.ema_align === -dir || (dir > 0 ? Dd.close < Dd.ema21 : Dd.close > Dd.ema21)), dmom: Dd.mom_dir === dir, why: 'No clean sweep today · strongest trend with a liquidity target' }; }
    return m;
  }
  function openSig(c, now) {
    const s = { id: 'L' + (++S.seq) + '-' + c.sym, kind: c.kind, sym: c.sym, name: NAME[c.sym] || null, side: c.dir, entry: c.entry, sl: c.sl, tp: c.tp, rr: c.rr, pool: c.pool, lvl: c.lvl, eq: c.eq, pd: c.pd, why: c.why, dp: c.dp,
      t: now, bar: c.t, day: dayW(c.t), now: c.entry, r: 0, st: 'open', ...(c.plan ? { plan: c.plan, until: c.t + 15 * D } : {}) };
    const n0 = S.day && S.day.d === s.day ? (S.day.n != null ? S.day.n : (S.day.id ? 1 : 0)) : 0; S.open.push(s); S.day = { d: s.day, id: s.id, kind: s.kind, n: n0 + 1 }; delete (S.form || {})[s.sym]; save(); log('[LIQ] signal ' + s.sym + ' ' + (s.side > 0 ? 'BUY' : 'SELL') + ' ' + s.kind);
    try { o.onSignal && o.onSignal('open', s); } catch (e) { }
  }
  function closeSig(s, px, why, t) {
    const risk = Math.abs(s.entry - s.sl); s.exit = px; s.why2 = why; s.r = +((s.side * (px - s.entry) - MD.costOf(s.sym, s.entry)) / risk).toFixed(2); s.end = t; s.st = 'closed';
    S.open = S.open.filter(x => x !== s); if (RX(s.why2)) s.del = true; else { S.closed.unshift(s); S.closed = S.closed.slice(0, 400); } save();
    try { o.onSignal && o.onSignal('close', s); } catch (e) { }
  }
  function walkBars(s, h1) {   // closed 1h candles since the last check: stop first (worst case), then target, then 48h time stop
    for (const b of h1) { if (b[0] + H <= (s.chk || s.bar)) continue; const [, , hi, lo, cl] = b, end = b[0] + H;
      if (s.side > 0 ? lo <= s.sl : hi >= s.sl) return closeSig(s, s.sl, 'stop loss', end);
      if (s.side > 0 ? hi >= s.tp : lo <= s.tp) return closeSig(s, s.tp, 'target (liquidity pool) reached', end);
      s.chk = end; const lim = s.until ? s.until - s.bar : MAXH; if (end - s.bar >= lim) return closeSig(s, cl, s.until ? '15-day time limit' : '48h time limit', end); }
  }
  /* ── v2.0.12 💧 CRYPTO DAILY SWEEP (research/strong/liqx4.js · Binance 2017→Nov 2026 · 15 OKX coins · 0.14% cost · stop first)
     A DAILY candle (UTC) runs the stops below the lowest low of the previous 7 days (above the 7-day high for a SELL) and CLOSES back inside,
     WITH the daily trend (EMA 8 > 21 > 55 and the close above EMA21 — mirror for SELL). Entry at that daily close, stop 0.1 ATR beyond the wick.
       • 💧 Sweep 2R  : strong rejection (close in the top/bottom 30% of the candle) · target 2R  · all coins 364 trades · 42% won · +48.1R · both halves +23.7R / +24.3R
       • 🎯 Sweep 90  : rejection ≥ 50% · stop 3× wider · target 0.3× · all coins 568 trades · 90.1% won · +5.5R (+4.6R / +0.9R) — one loss ≈ 10 wins
     Max hold 15 days. Each plan runs ONLY on the coins where it was strong (lib/strong.js). The old 1H sweep LOST on every coin (e.g. BTC −122R in 3 years). */
  const emaA = (x, n) => { const k = 2 / (n + 1), r = []; let v = x[0]; for (let i = 0; i < x.length; i++) { v = i ? x[i] * k + v * (1 - k) : x[i]; r.push(v); } return r; };
  const atrD = B => { const r = []; let a = 0; for (let i = 0; i < B.length; i++) { const b = B[i], p = B[i - 1], tr = p ? Math.max(b[2] - b[3], Math.abs(b[2] - p[4]), Math.abs(b[3] - p[4])) : b[2] - b[3]; a = i < 15 ? (a * i + tr) / (i + 1) : a + (tr - a) / 14; r.push(a); } return r; };
  const PLAN = { M2R: { rej: 0.7, slx: 1, q: 2, tag: '💧 Sweep 2R' }, HW90: { rej: 0.5, slx: 3, q: 0.3, tag: '🎯 Sweep 90' } };
  function dailySym(sym, d1, px) {
    const j = d1.length - 1, b = d1[j], c = d1.map(x => x[4]), e8 = emaA(c, 8), e21 = emaA(c, 21), e55 = emaA(c, 55), at = atrD(d1), a = at[j];
    const tr = e8[j] > e21[j] && e21[j] > e55[j] && b[4] > e21[j] ? 1 : e8[j] < e21[j] && e21[j] < e55[j] && b[4] < e21[j] ? -1 : 0;
    let lo7 = Infinity, hi7 = -Infinity; for (let q = j - 7; q < j; q++) { lo7 = Math.min(lo7, d1[q][3]); hi7 = Math.max(hi7, d1[q][2]); }
    let lo7n = Infinity, hi7n = -Infinity; for (let q = j - 6; q <= j; q++) { lo7n = Math.min(lo7n, d1[q][3]); hi7n = Math.max(hi7n, d1[q][2]); }
    const m = { sym, name: NAME[sym] || null, px, dp: dpOf(px), t: b[0] + D, dTrend: tr, h4Trend: 0, pools: { bsl24: hi7n, ssl24: lo7n, pdh: b[2], pdl: b[3], wkHi: hi7n, wkLo: lo7n, eqH: false, eqL: false }, cand: [], atr: a };
    for (const dir of [1, -1]) { const lvl = dir > 0 ? lo7 : hi7, swept = dir > 0 ? b[3] < lvl && b[4] > lvl : b[2] > lvl && b[4] < lvl; if (!swept) continue;
      const rg = b[2] - b[3] || 1e-12, rej = dir > 0 ? (b[4] - b[3]) / rg : (b[2] - b[4]) / rg; m.sweep = { dir, lvl, withTrend: tr === dir, t: m.t };
      if (tr !== dir) continue; const e = b[4], s0 = dir > 0 ? b[3] - 0.1 * a : b[2] + 0.1 * a, R0 = Math.abs(e - s0); if (R0 / e < 0.004) continue;
      for (const [k, P] of Object.entries(PLAN)) { if (!(PL[k] || []).includes(sym) || rej < P.rej) continue;
        m.cand.push({ kind: 'dsweep', plan: k, sym, dir, entry: e, sl: e - dir * P.slx * R0, tp: e + dir * P.q * R0, rr: R3(P.q / P.slx), lvl, pool: null, rej: R3(rej), score: rej, t: m.t, dp: m.dp, eq: false, pd: false,
          why: P.tag + ' · the daily candle ran the stops ' + (dir > 0 ? 'below the 7-day low' : 'above the 7-day high') + ' and closed back inside, with the daily trend' + (k === 'HW90' ? ' · stop 3× wider, quick target 0.3× (wins often, one loss ≈ 10 wins)' : ' · target 2R') }); } }
    return m; }
  async function scanCrypto() { const now = Date.now(), out = {}, NF = {}; let ok = 0; S.last = S.last || {};
    const list = [...new Set(SYMS.concat(S.open.map(x => x.sym)))];
    for (const sym of list) { try { const h1 = await candles(sym, '1H', 60); for (const s of S.open.filter(x => x.sym === sym)) { walkBars(s, h1); if (s.st === 'open' && h1.length) s.now = h1[h1.length - 1][4]; }
        if (!SYMS.includes(sym)) continue; const d1 = await candles(sym, '1Dutc', 260); if (d1.length < 120 || !h1.length) continue; ok++;
        const px = h1[h1.length - 1][4], m = dailySym(sym, d1, px); out[sym] = m; const key = d1[d1.length - 1][0];
        if (S.last[sym] !== key && now - (key + D) < 6 * H) { S.last[sym] = key; for (const c of m.cand) if (!S.open.some(x => x.sym === sym && x.plan === c.plan)) openSig(c, now); }
        const P = m.pools, dT = m.dTrend, a = m.atr;   // ⏳ forming: price is close to the 7-day low (uptrend) / high (downtrend) — the sweep may come at today's close
        if (dT && a > 0 && !S.open.some(x => x.sym === sym)) { const lv = dT > 0 ? P.wkLo : P.wkHi, gap = dT * (px - lv); if (gap > 0 && gap <= 0.35 * a) { const old = (S.form || {})[sym];
          NF[sym] = { sym, name: m.name, side: dT, lvl: lv, dp: m.dp, since: old && old.side === dT ? old.since : now, txt: (dT > 0 ? 'Sell-side stops below the 7-day low ' : 'Buy-side stops above the 7-day high ') + lv.toFixed(m.dp) + ' are close · a signal needs the DAILY candle to sweep them and close back inside (00:00 UTC = 01:00 WAT)' }; } }
      } catch (e) { S.err = sym + ': ' + e.message; } await sleep(120); }
    if (ok) { S.map = out; S.scanAt = now; S.ok = ok; S.form = NF; } save(); }
  let scanning = false;
  async function scan() {
    if (scanning) return; if (CRY) { scanning = true; try { await scanCrypto(); } catch (e) { S.err = e.message; log('[LIQ] scan ' + e.message); } scanning = false; return; }
    scanning = true; const now = Date.now();
    try {
      const out = {}, NF = {}; let ok = 0; S.form = S.form || {}; S.fPush = S.fPush || {}; S.fN = S.fN || {};
      for (const sym of SYMS) {
        try { const h1 = await candles(sym, '1H', 100), h4 = await candles(sym, '4H', 230), d1 = await candles(sym, '1Dutc', 125);
          if (h1.length < 80 || h4.length < 200 || d1.length < 120) continue;
          const m = analyseSym(sym, h1, h4, d1); out[sym] = m; ok++;
          try { const at = atrS(h1), a = at[at.length - 1], P = m.pools, px = m.px, dT = m.dTrend;   // ⏳ forming: price is close to stops resting in the trend direction (no entry until the sweep + reclaim)
            if (dT && a > 0 && !S.open.some(x => x.sym === sym)) { const lv = dT > 0 ? Math.max(...[P.ssl24, P.pdl].filter(v => v < px)) : Math.min(...[P.bsl24, P.pdh].filter(v => v > px)), gap = Math.abs(px - lv);
              if (isFinite(lv) && gap <= 0.35 * a) { const old = (S.form || {})[sym]; NF[sym] = { sym, name: NAME[sym] || null, side: dT, lvl: lv, dp: m.dp, since: old && old.side === dT ? old.since : now, txt: (dT > 0 ? 'Sell-side stops below ' : 'Buy-side stops above ') + lv.toFixed(m.dp) + ' are close · a ' + (dT > 0 ? 'BUY' : 'SELL') + ' fires only if a 1H candle runs them and closes back ' + (dT > 0 ? 'above' : 'below') };
                const day = dayW(now); if (!old && S.fPush[sym] !== day && (S.fN[day] || 0) < 6) { S.fPush[sym] = day; S.fN[day] = (S.fN[day] || 0) + 1; try { o.onSignal && o.onSignal('forming', NF[sym]); } catch (e) { } } } } } catch (e) { }
          for (const s of S.open.filter(x => x.sym === sym)) { walkBars(s, h1); if (s.st === 'open') s.now = m.px; }
        } catch (e) { S.err = sym + ': ' + e.message; }
        await sleep(120);
      }
      const bars = Object.values(out).map(m => m.t), barT = bars.length ? Math.max(...bars) : 0;
      if (ok) { S.map = out; S.scanAt = now; S.ok = ok; S.form = NF; }
      if (barT && barT > S.lastBar) {
        S.lastBar = barT; const d = dayW(barT), busy = new Set(S.open.map(x => x.sym));
        if (!S.day || S.day.d !== d) S.day = { d, id: null, n: 0 }; if (S.day.n == null) S.day.n = S.day.id ? 1 : 0;
        if (S.day.n < MAXD) {
          const C = Object.values(out).filter(m => m.t === barT).flatMap(m => m.cand).filter(c => !busy.has(c.sym)).sort((a, b) => b.score - a.score || b.rej - a.rej);
          for (const c of C) { if (S.day.n >= MAXD) break; if (busy.has(c.sym)) continue; openSig(c, now); busy.add(c.sym); }
          if (false) { }
          else if (false) {   // v1.9.71: the forced 21:00 WAT trend pick is OFF (it lost on the app's markets)
            const F = Object.values(out).map(m => m.trend).filter(c => c && c.t === barT && !busy.has(c.sym)).sort((a, b) => (b.dok - a.dok) || (b.dmom - a.dmom) || b.score - a.score);
            if (F[0]) openSig(F[0], now);
          }
        }
      }
      save();
    } catch (e) { S.err = e.message; log('[LIQ] scan ' + e.message); }
    scanning = false;
  }
  async function watch() {   // price check every 2 min, only while a trade is open
    for (const s of S.open.slice()) { try { const px = await MD.price(s.sym); if (!isFinite(px)) continue; s.now = px;
      if (s.side > 0 ? px <= s.sl : px >= s.sl) closeSig(s, s.sl, 'stop loss', Date.now()); else if (s.side > 0 ? px >= s.tp : px <= s.tp) closeSig(s, s.tp, 'target (liquidity pool) reached', Date.now());
      else if (Date.now() - s.bar >= (s.until ? s.until - s.bar : MAXH)) closeSig(s, px, s.until ? '15-day time limit' : '48h time limit', Date.now()); } catch (e) { } }
  }
  const timers = [];
  function start() {
    const tick = () => { const now = Date.now(), cur = Math.floor(now / H) * H; if (!scanning && (now - S.scanAt > 70 * 60e3 || (cur > S.lastBar && now - cur > 25e3 && now - S.scanAt > 5 * 60e3))) scan(); };
    const a = setInterval(tick, 60e3), b = setInterval(() => { if (S.open.length) watch(); }, 120e3), c = setTimeout(tick, 45e3);
    [a, b, c].forEach(x => x.unref && x.unref()); timers.push(a, b, c); log('[LIQ] 💧 Liquidity engine started (1 scan per hour, ' + (CRY ? 'crypto daily sweep · ' + SYMS.join(', ') : SYMS.length + ' markets') + ')');
  }
  const stat = L => { const n = L.length, w = L.filter(x => x.r > 0).length, r = L.reduce((a, x) => a + (+x.r || 0), 0); return { n, w, win: n ? +(100 * w / n).toFixed(1) : null, r: +r.toFixed(2) }; };
  function payload(owner) { const IN = x => !o.sec || !x || o.sec().has(x.sym), SC = S.closed.filter(IN), SO = S.open.filter(IN), SP = (S.pend || []).filter(IN);   /* v2.0.15 📂 owner: delete everything that is not in this folder's section */
    const open = SO.map(s => ({ ...s, rNow: s.now != null ? +((s.side * (s.now - s.entry)) / Math.abs(s.entry - s.sl)).toFixed(2) : null }));
    const map = Object.values(S.map || {}).map(m => ({ sym: m.sym, name: m.name, px: m.px, dp: m.dp, dTrend: m.dTrend, h4Trend: m.h4Trend, pools: m.pools, sweep: m.sweep || null }));
    return { at: Date.now(), scanAt: S.scanAt, ok: S.ok || 0, markets: SYMS.length, err: owner ? S.err : null, day: S.day, maxDay: MAXD, forming: Object.values(S.form || {}).filter(IN), open, closed: SC.slice(0, 60),
      stats: { all: stat(SC), sweep: stat(SC.filter(x => x.kind === 'sweep')), trend: stat(SC.filter(x => x.kind === 'trend')), M2R: stat(SC.filter(x => x.plan === 'M2R')), HW90: stat(SC.filter(x => x.plan === 'HW90')), crypto: stat(SC.filter(x => x.kind === 'dsweep')) }, map, test: owner ? (CRY ? TEST2 : TEST) : null, crypto: !!CRY, plans: CRY ? PL : null, coins: CRY ? SYMS : null };
  }
  return { start, payload, scan, _S: () => S, _t: { analyseSym, walkBars, dailySym } };
};
