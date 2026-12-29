/* VANE · server-side forward proof engine (v2.3.102 advanced pass).
   Runs the FROZEN v2.3.101 signal rules on the server every 60s against the live
   Vane candle cache, and journals two papers per signal:
     baseline  - market entry at signal close, +/-1R, expiry bars (15m:32, 1H:24)
     pullback  - SHADOW limit at 0.5R retracement (window 15m:24 / 1H:8 bars, cancels
                 if price first reaches signal+1R), stop signal-anchored, TP = fill +/- 1x
                 risk-from-fill. The R1 hypothesis from tools/vane-research2.py, tracked live.
   Stop-first ties, timeout exits at close, frozen round-trip costs subtracted (netR).
   News gate not applied server-side (declared). State persists to DATA_DIR/vane-forward.json
   (survives deploys only if DATA_DIR is a persistent volume - same caveat as trades).
   Study/proof only: places no orders, invents no wins. */
'use strict';
const fs = require('fs'), path = require('path');

const win = {};
try { new Function('window', fs.readFileSync(path.join(__dirname, '..', 'public', 'vane', 'indicators.js'), 'utf8'))(win); } catch (e) { console.error('[VANEFWD] indicators load failed:', e.message); }
const IND = win.VaneIndicators;

const TFMS = { '15m': 900000, '1H': 3600000 };
const EXPIRY = { '15m': 32, '1H': 24 };
const WINDOW = { '15m': 24, '1H': 8 };           /* pullback limit lifetime in bars (declared) */
const FLOOR = { BTC: 0.0005, ETH: 0.0005, SOL: 0.0005, EURUSD: 0.0008, GBPUSD: 0.0008, USDJPY: 0.0008, GOLD: 0.0008, NVDA: 0.0008, AAPL: 0.0008, SPX: 0.0008, INDEX: 0.0008 };
const COST_RT = { BTC: 0.0020, ETH: 0.0020, SOL: 0.0020, EURUSD: 0.0002, GBPUSD: 0.0003, USDJPY: 0.0003, GOLD: 0.0003, NVDA: 0.0006, AAPL: 0.0006, SPX: 0.0004, INDEX: 0.0004 };
const US_NAMES = new Set(['NVDA', 'AAPL', 'SPX', 'INDEX']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r4 = x => (x == null || !isFinite(x)) ? null : +(+x).toFixed(4);

/* tapeRead vote math ported from src/public/vane/app.js (votes only, no sentences) */
function tapeVote(a, ind) {
  const i = a.length - 1, c = a[i].c;
  let score = 0, bid = 0, tot = 0;
  const vote = p => { tot++; if (p > 0.05) bid++; score += p; };
  const e9 = IND.valAt(ind.ema9, i), e21 = IND.valAt(ind.ema21, i);
  if (e9 != null && e21 != null) vote(clamp((e9 - e21) / e21 * 100 * 140, -1.2, 1.2));
  const s50 = IND.valAt(ind.sma50, i);
  if (s50 != null) vote(clamp((c - s50) / s50 * 100 * 28, -1.1, 1.1));
  const vw = IND.valAt(ind.vwap, i);
  if (vw != null) vote(clamp((c - vw) / vw * 100 * 35, -1.2, 1.2));
  const hN = IND.valAt(ind.hist, i), hP = IND.valAt(ind.hist, i - 1);
  if (hN != null && hP != null) {
    let p; if (hN > 0 && hN >= hP) p = 0.9; else if (hN < 0 && hN <= hP) p = -0.9; else if (hN > 0) p = 0.45; else p = -0.45;
    vote(p);
  }
  const r = IND.valAt(ind.rsi, i);
  if (r != null) {
    let p = 0;
    if (r >= 55 && r <= 72) p = 0.7; else if (r <= 45 && r >= 28) p = -0.7; else if (r > 75) p = 0.3; else if (r < 25) p = -0.3;
    vote(p);
  }
  const k = IND.valAt(ind.stochK, i), d = IND.valAt(ind.stochD, i), kP = IND.valAt(ind.stochK, i - 1);
  if (k != null && d != null && kP != null) vote((k > d && k >= kP) ? 0.55 : (k < d && k <= kP) ? -0.55 : 0);
  return { score: clamp(score, -5, 5), bid, tot, rsi: r };
}
function dirOf(score) { return score >= 0.4 ? 'LONG' : score <= -0.4 ? 'SHORT' : ''; }
function inSession(sym, tMs) {
  const m = ((Math.floor(tMs / 60000)) + 60) % 1440;   /* Lagos = UTC+1 */
  return US_NAMES.has(sym) ? (m >= 930 && m < 1350) : (m >= 480 && m < 1320);
}
function agg4H(bars) {
  const out = [];
  for (let i = 0; i + 3 < bars.length; i += 4) {
    const g = bars.slice(i, i + 4);
    out.push({ t: g[0].t, o: g[0].o, h: Math.max(g[0].h, g[1].h, g[2].h, g[3].h), l: Math.min(g[0].l, g[1].l, g[2].l, g[3].l), c: g[3].c, v: (g[0].v || 0) + (g[1].v || 0) + (g[2].v || 0) + (g[3].v || 0) });
  }
  return out;
}
function htfBias(arr) {
  const a = (arr || []).slice(0, -1);
  if (a.length < 30) return 0;
  const ind = IND.compute(a), i = a.length - 1;
  const e21 = IND.valAt(ind.ema21, i); if (e21 == null) return 0;
  const s50 = IND.valAt(ind.sma50, i);
  let v = a[i].c > e21 ? 1 : -1;
  if (s50 != null) v += a[i].c > s50 ? 1 : -1;
  return v;
}

function create(opts) {
  const vane = opts.vane, log = opts.log || (() => {});
  const file = path.join(opts.dataDir || __dirname, 'vane-forward.json');
  let entries = [];
  try { if (fs.existsSync(file)) { const d = JSON.parse(fs.readFileSync(file, 'utf8')); if (Array.isArray(d.entries)) entries = d.entries; } } catch (e) { log('[VANEFWD] load failed: ' + e.message); }
  let dirty = false, ticking = false, timer = null, bootTimer = null;
  const spider = { hunting: false, scanned: 0, total: 0, found: 0, current: null, lastTickAt: 0, tickStartedAt: 0, lastSignalAt: 0, lastSignal: null, lastScan: {} };   /* v2.3.106 active spider state */
  const EXTRA = (Array.isArray(opts.extra) ? opts.extra : []).filter(x => x.cls !== 'synthetic');   /* v2.3.112 owner order: synthetics never enter the VANE scan, even if passed in */
  const EXTRA_MAP = new Map(EXTRA.map(x => [x.sym, x]));
  const EXTRA_COUNT = EXTRA.length;
  const SYMS = (() => { let base = []; try { base = require('./vanelive').INSTRUMENTS.map(x => x.id); } catch (e) {}
    const out = [...base]; for (const x of EXTRA) if (!out.includes(x.sym)) out.push(x.sym); return out; })();   /* v2.3.105: whole-universe auto-scan */
  function inSession2(sym, tMs) { if (opts.sessionFor) { try { const v = opts.sessionFor(sym, tMs); if (v != null) return v; } catch (e) {} } return inSession(sym, tMs); }
  function costOf(sym) { if (opts.costFor) { try { const c = opts.costFor(sym); if (c > 0) return c; } catch (e) {} } return COST_RT[sym] || 0.0005; }

  function save() {
    if (!dirty) return; dirty = false;
    try {
      if (entries.length > 2500) entries = entries.slice(-2500);
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify({ v: 1, savedAt: new Date().toISOString(), entries }));
      fs.renameSync(tmp, file);
    } catch (e) { log('[VANEFWD] save failed: ' + e.message); }
  }
  function resolveFrom(arr, j0, e, riskUnit) {
    /* stop-first; horizon EXPIRY bars from j0 inclusive of j0 for fills, exclusive handled by caller ranges */
    const sgn = e.dir === 'LONG' ? 1 : -1, exp = EXPIRY[e.tf];
    const last = Math.min(j0 + exp - 1, arr.length - 1);
    for (let j = j0; j <= last; j++) {
      const b = arr[j];
      const hitStop = sgn > 0 ? b.l <= e.stop : b.h >= e.stop;
      const hitTp = sgn > 0 ? b.h >= e.tp1 : b.l <= e.tp1;
      if (hitStop) return { outcome: -1, j };
      if (hitTp) return { outcome: 1, j };
    }
    if (last < j0 + exp - 1) return null;    /* not enough future bars yet */
    const entryPx = e.mode === 'pullback' ? e.fill : e.entry;
    return { outcome: clamp((arr[last].c - entryPx) * sgn / riskUnit, -1, 1), j: last };
  }
  function finish(e, status, outcome, riskUnit) {
    e.status = status; e.resolvedAt = Date.now(); dirty = true;
    if (outcome != null) {
      e.outcomeR = r4(outcome);
      e.netR = r4(outcome - e.costR);
      log(`[VANEFWD] resolved ${e.id} ${e.mode} grossR=${e.outcomeR} netR=${e.netR}`);
    }
  }
  function resolveEntries(sym, tf, arr) {
    const exp = EXPIRY[tf], win = WINDOW[tf];
    for (const e of entries) {
      if (e.sym !== sym || e.tf !== tf) continue;
      if (e.status !== 'open' && e.status !== 'pending') continue;
      const sigIdx = arr.findIndex(b => b.t === e.signalT);
      if (sigIdx < 0) {
        if (arr.length && e.signalT < arr[0].t) { e.status = 'stale'; e.resolvedAt = Date.now(); dirty = true; }
        continue;
      }
      const sgn = e.dir === 'LONG' ? 1 : -1;
      if (e.mode === 'baseline') {
        const r = resolveFrom(arr, sigIdx + 1, e, e.risk);
        if (r) finish(e, 'resolved', r.outcome, e.risk);
      } else { /* pullback */
        if (e.status === 'pending') {
          let done = false;
          const lastW = Math.min(sigIdx + win, arr.length - 1);
          for (let j = sigIdx + 1; j <= lastW; j++) {
            const b = arr[j];
            const ranAway = sgn > 0 ? b.h >= e.missed : b.l <= e.missed;
            if (ranAway) { finish(e, 'cancelled', null); done = true; break; }
            const touched = sgn > 0 ? b.l <= e.fill : b.h >= e.fill;
            if (touched) { e.status = 'open'; e.fillT = b.t; dirty = true; break; }
          }
          if (!done && e.status === 'pending' && arr.length - 1 >= sigIdx + win) { finish(e, 'expired', null); }
          if (e.status !== 'open') continue;
        }
        if (e.status === 'open') {
          const fillIdx = arr.findIndex(b => b.t === e.fillT);
          if (fillIdx < 0) continue;
          const r = resolveFrom(arr, fillIdx, e, e.riskFF);
          if (r) finish(e, 'resolved', r.outcome, e.riskFF);
        }
      }
    }
  }

  async function tick() {
    if (ticking || !vane || !IND) return;
    ticking = true;
    spider.hunting = true; spider.tickStartedAt = Date.now(); spider.scanned = 0; spider.found = 0; spider.total = SYMS.length * Object.keys(TFMS).length; spider.current = null;
    try {
      const cache = new Map();
      const get = async (s2, t2) => {
        const k = s2 + '|' + t2;
        if (!cache.has(k)) {
          try {
            if (EXTRA_MAP.has(s2) && opts.fetchExtra) { const bars = await opts.fetchExtra(s2, t2); cache.set(k, Array.isArray(bars) ? bars : []); }
            else { const d = await vane.getCandles(s2, t2); cache.set(k, (d && d.candles) || []); }
          } catch (e) { cache.set(k, []); }
        }
        return cache.get(k);
      };
      for (const sym of SYMS) {
        for (const tf of Object.keys(TFMS)) {
          try {
            spider.current = sym + ' ' + tf;
            const arr = await get(sym, tf);
            if (!arr.length) continue;
            resolveEntries(sym, tf, arr);
            const bucket = Math.floor(Date.now() / TFMS[tf]) * TFMS[tf];
            const closed = (arr[arr.length - 1].t >= bucket) ? arr.slice(0, -1) : arr;
            if (closed.length < 80) continue;
            const last = closed[closed.length - 1];
            const signalT = last.t;
            if (entries.some(e => e.id === sym + '-' + tf + '-' + signalT)) continue;
            const ind = IND.compute(closed);
            const rd = tapeVote(closed, ind);
            const dir = dirOf(rd.score);
            if (!dir) continue;
            const prevArr = closed.slice(0, -1);
            const pd = dirOf(tapeVote(prevArr, IND.compute(prevArr)).score);
            if (pd !== dir) continue;                                   /* 2 closed bars same way */
            const agree = dir === 'LONG' ? rd.bid : rd.tot - rd.bid;
            if (Math.abs(rd.score) < 1.2 || agree < 4) continue;
            if (dir === 'LONG' && rd.rsi != null && rd.rsi > 75) continue;
            if (dir === 'SHORT' && rd.rsi != null && rd.rsi < 25) continue;
            if (!inSession2(sym, signalT + TFMS[tf])) continue;   /* v2.3.105 per-market sessions */
            const htfArr0 = await get(sym, '1H');
            const hb = htfBias(tf === '1H' ? agg4H(htfArr0) : htfArr0);
            if (dir === 'LONG' && !(hb > 0)) continue;
            if (dir === 'SHORT' && !(hb < 0)) continue;
            const entry = last.c;
            const atrV = ind.atr || 0;
            let risk = Math.max(atrV, entry * (FLOOR[sym] || 0.0008));
            { const sw = closed.slice(-50);   /* v2.3.104 50-bar swing */
              if (sw.length >= 50) {
                const rawRisk = dir === 'LONG' ? entry - (Math.min(...sw.map(x => x.l)) - 0.25 * atrV) : (Math.max(...sw.map(x => x.h)) + 0.25 * atrV) - entry;
                risk = Math.min(Math.max(rawRisk, atrV, entry * (FLOOR[sym] || 0.0008)), entry * 0.02);
              } }   /* v2.3.103 swing stop, mirrors client + stop-test S3 */
            if (!(risk > 0) || !isFinite(risk)) continue;
            const sgn = dir === 'LONG' ? 1 : -1;
            const id = sym + '-' + tf + '-' + signalT;
            entries.push({
              id, mode: 'baseline', sym, tf, dir, signalT, entry, risk: r4(risk),
              stop: entry - sgn * risk, tp1: entry + sgn * risk,
              costR: r4(entry * costOf(sym) / risk),
              expiresAt: signalT + TFMS[tf] + EXPIRY[tf] * TFMS[tf],
              status: 'open', createdAt: Date.now()
            });
            const fill = entry - sgn * 0.5 * risk, riskFF = 0.5 * risk;
            entries.push({
              id: id + '-PB', mode: 'pullback', sym, tf, dir, signalT, entry, risk: r4(risk),
              fill, riskFF: r4(riskFF), stop: entry - sgn * risk, tp1: fill + sgn * riskFF,
              missed: entry + sgn * risk,
              costR: r4(fill * costOf(sym) / riskFF),
              windowEndT: signalT + WINDOW[tf] * TFMS[tf],
              expiresAt: signalT + TFMS[tf] + (WINDOW[tf] + EXPIRY[tf]) * TFMS[tf],
              status: 'pending', createdAt: Date.now()
            });
            dirty = true;
            { const b0 = entries[entries.length - 2]; spider.found++; spider.lastSignalAt = Date.now(); if (b0) spider.lastSignal = { sym: b0.sym, tf: b0.tf, dir: b0.dir, at: Date.now() }; }
            try { if (opts.onSignal) opts.onSignal(entries[entries.length - 2]); } catch (e) {}   /* v2.3.105 phone alert */
            log(`[VANEFWD] signal ${id} ${dir} entry=${entry} risk=${r4(risk)} (baseline + pullback shadow journaled)`);
          } catch (e) { log(`[VANEFWD] ${sym}: ${e.message}`); } finally { spider.scanned++; spider.lastScan[sym] = Date.now(); }   /* v2.3.106 spider progress */
        }
      }
    } finally { ticking = false; spider.hunting = false; spider.current = null; spider.lastTickAt = Date.now(); save(); }   /* v2.3.106 */
  }

  function modeStats(mode) {
    const rows = entries.filter(e => e.mode === mode);
    const res = rows.filter(e => e.status === 'resolved');
    const agg = arr => arr.length ? {
      n: arr.length,
      tp1HitPct: +(100 * arr.filter(x => x.outcomeR >= 1).length / arr.length).toFixed(1),
      avgGrossR: r4(arr.reduce((s, x) => s + x.outcomeR, 0) / arr.length),
      avgNetR: r4(arr.reduce((s, x) => s + (x.netR || 0), 0) / arr.length),
      sumNetR: r4(arr.reduce((s, x) => s + (x.netR || 0), 0))
    } : { n: 0, tp1HitPct: null, avgGrossR: null, avgNetR: null, sumNetR: null };
    return {
      ...agg(res),
      open: rows.filter(e => e.status === 'open').length,
      pending: rows.filter(e => e.status === 'pending').length,
      cancelled: rows.filter(e => e.status === 'cancelled').length,
      expired: rows.filter(e => e.status === 'expired').length,
      stale: rows.filter(e => e.status === 'stale').length
    };
  }
  function getState() {
    return {
      ok: true, at: new Date().toISOString(), total: entries.length, scan: SYMS.length, scanExtra: EXTRA_COUNT,
      spider: { hunting: spider.hunting, scanned: spider.scanned, total: spider.total || SYMS.length * 2, found: spider.found, current: spider.current, lastTickAt: spider.lastTickAt || null, nextTickAt: spider.tickStartedAt ? spider.tickStartedAt + 30000 : null, lastSignalAt: spider.lastSignalAt || null, lastSignal: spider.lastSignal, symbolsHot: Object.keys(spider.lastScan).length },
      modes: { baseline: modeStats('baseline'), pullback: modeStats('pullback') },
      universe: (() => { const lastBy = {}; for (let i2 = entries.length - 1; i2 >= 0; i2--) { const e = entries[i2]; if (e.mode === 'baseline' && !lastBy[e.sym]) lastBy[e.sym] = e; } return SYMS.map(s2 => { const l = lastBy[s2]; return { sym: s2, core: !EXTRA_MAP.has(s2), lastScanAt: spider.lastScan[s2] || null, lastSignal: l ? { dir: l.dir, tf: l.tf, signalT: l.signalT, status: l.status, netR: l.netR != null ? l.netR : null } : null }; }); })(),   /* v2.3.111 full scan universe for the page (owner: where are other instruments) */
      recent: entries.slice(-15).reverse().map(e => ({
        id: e.id, mode: e.mode, sym: e.sym, tf: e.tf, dir: e.dir, status: e.status,
        entry: e.entry, fill: e.fill != null ? e.fill : undefined, outcomeR: e.outcomeR != null ? e.outcomeR : undefined,
        netR: e.netR != null ? e.netR : undefined, signalT: e.signalT
      }))
    };
  }
  function getJournal(limit) {
    const n = Math.max(1, Math.min(200, +limit || 50));
    return { ok: true, at: new Date().toISOString(), entries: entries.slice(-n).reverse() };
  }
  function start() {
    if (timer) return;
    bootTimer = setTimeout(() => { tick().catch(e => log('[VANEFWD] tick: ' + e.message)); }, 20000);
    timer = setInterval(() => { tick().catch(e => log('[VANEFWD] tick: ' + e.message)); }, 30000);   /* v2.3.105: 30s cycles = signals within ~30s of confirm */
    log(`[VANEFWD] on: ${SYMS.length} symbols x ${Object.keys(TFMS).join('/')}tf, journal=${entries.length} loaded`);
  }
  function stop() { if (timer) clearInterval(timer); if (bootTimer) clearTimeout(bootTimer); timer = null; save(); }
  return { start, stop, tick, getState, getJournal };
}

module.exports = { create };
