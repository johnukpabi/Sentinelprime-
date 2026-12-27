'use strict';
/* SENTINEL PRIME · EYE OF RA — STAGE-4 CRYPTO-100% REFINEMENT (research only).
   Owner order 2026-12-27: "Now make the crypto 100%" — coordinate grid of
   exit plans around wideBankH_h240 on the crypto 4H pool only (search space:
   huntgate3 stage-3 modes x 46 plans x TWS/TBC). Goal: winTRIPLE=100% with
   n>=40, exp>0, span>=4y on WF-pooled. NOTE: this is deeper selection on the
   same crypto data; a 100% here is MORE fitted, not more proven. The full
   research gate (frozen-future test, PBO/SPA over the whole family incl.
   stages 1-4) is still owed and liveDeploymentAllowed stays false.
   --- Original stage-1 header follows. --- */
/* SENTINEL PRIME · EYE OF RA — STRICT-GATE POOLED HUNT (research only).
   Owner order 2026-12-27: "make the pattern so strong that it will beat the gate".
   Why pooled: every per-instrument perfect run so far died on trades>=40
   (champion n=25). If a rule is a real edge, the SAME rule (detector x mode x
   plan x timeframe) pooled across all 75 arsenal instruments must reach n>=40
   out-of-sample while keeping win>=98% after TRIPLE cost and expectancy>0.
   Method copied exactly from the proven BTC combo machinery: fastPlan/
   fastOutcome/partialTrade replays (stop-first, sealed structural stops),
   DEMO_COST stress (BASE/DOUBLE/TRIPLE), purge 50, frozen 65/35 + 4-era
   walk-forward buckets by per-symbol bar fraction. Detectors: 21 named
   patterns + harmonics/divergence/liquidity + advanced ICT/Wyckoff/geometric
   + consensus2/3 votes. Modes incl confDaily (completed-daily EMA50 side) and
   confTrend (ADX>=25 + HTF agreement). Plans: full0.5R, full1R,
   bankLock1R_h60, wideBank_h60.
   GATE (pre-registered, four numbers on WF-pooled): closed>=40 AND
   winRateTriple>=0.98 AND expTRIPLE>0 AND signal span>=4 years.
   A pass here = SENTINEL_REVIEW_REQUIRED, never auto-live; the full
   research-gate evidence (PBO/SPA/hashes/breakdowns) is still owed.
   liveDeploymentAllowed=false regardless. */
const fs = require('fs');
const path = require('path');
const Hunt = require('./eyeofra-hunt100');
const Core = require('../src/lib/eyeofra/core');
const Ind = require('../src/lib/eyeofra/indicators');
const Patterns = require('../src/lib/eyeofra/patterns');
const AppInd = require('../src/lib/indicators');
const Harmonics = require('../src/lib/eyeofra/harmonics');
const Divergence = require('../src/lib/eyeofra/divergence');
const Liquidity = require('../src/lib/eyeofra/liquidity');
const Adv = require('../src/lib/eyeofra/advanced');
const Costs = require('../src/lib/eyeofra/execution-cost');

const TOOLS = __dirname;
const DATA_DIR = path.join(TOOLS, 'eyeofra-data');
const REPORT = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-hunt100-report.json'), 'utf8'));
const OUT_JSON = path.join(TOOLS, 'eyeofra-huntgate4-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-huntgate4.md');
const DEMO_COST = Hunt.DEMO_COST;
const PURGE = 50;
const PLANS = [
  { name: 'wideBankG_h120', kind: 'bank', targetR: 2, horizon: 120, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankH_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankI_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.45, part: 0.5, lockR: 0.25, slx: 3 },
  { name: 'wideBankJ_h120', kind: 'bank', targetR: 2, horizon: 120, bankR: 0.3, part: 0.5, lockR: 0.25, slx: 3 },
  { name: 'wideBankK_h120', kind: 'bank', targetR: 2, horizon: 120, bankR: 0.45, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankL_h120', kind: 'bank', targetR: 2, horizon: 120, bankR: 0.2, part: 0.5, lockR: 0.1, slx: 3 },
  { name: 'wideBankM_h120', kind: 'bank', targetR: 2, horizon: 120, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 2 },
  { name: 'wideBankN_h120', kind: 'bank', targetR: 2, horizon: 120, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 4 },
  { name: 'wideBank_h60', kind: 'bank', targetR: 2, horizon: 60, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'bankLock1R_h60', kind: 'bank', targetR: 1, horizon: 60, bankR: 0.3, part: 0.5, lockR: 0.05, slx: 1 },
  { name: 'wideBankH_h180', kind: 'bank', targetR: 2, horizon: 180, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankH_h300', kind: 'bank', targetR: 2, horizon: 300, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankH_h360', kind: 'bank', targetR: 2, horizon: 360, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankH_h480', kind: 'bank', targetR: 2, horizon: 480, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankB5_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.05, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankB10_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.1, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankB15_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.15, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankB20_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.2, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankB25_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.25, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankB35_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.35, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankB40_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.4, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankB50_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.5, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankL5_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.05, slx: 3 },
  { name: 'wideBankL10_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.1, slx: 3 },
  { name: 'wideBankL20_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.2, slx: 3 },
  { name: 'wideBankL25_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.25, slx: 3 },
  { name: 'wideBankL30_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.3, slx: 3 },
  { name: 'wideBankL40_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.4, slx: 3 },
  { name: 'wideBankS2_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 2 },
  { name: 'wideBankS2p5_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 2.5 },
  { name: 'wideBankS3p5_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3.5 },
  { name: 'wideBankS4_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 4 },
  { name: 'wideBankS5_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 5 },
  { name: 'wideBankT1p5_h240', kind: 'bank', targetR: 1.5, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankT2p5_h240', kind: 'bank', targetR: 2.5, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankT3_h240', kind: 'bank', targetR: 3, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankT4_h240', kind: 'bank', targetR: 4, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
  { name: 'wideBankP34_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.34, lockR: 0.15, slx: 3 },
  { name: 'wideBankP67_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.67, lockR: 0.15, slx: 3 },
  { name: 'wideBankP75_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.75, lockR: 0.15, slx: 3 },
  { name: 'wideBankC1_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.1, part: 0.5, lockR: 0.05, slx: 3 },
  { name: 'wideBankC2_h180', kind: 'bank', targetR: 2, horizon: 180, bankR: 0.1, part: 0.5, lockR: 0.1, slx: 3 },
  { name: 'wideBankC3_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.15, part: 0.5, lockR: 0.1, slx: 3 },
  { name: 'wideBankC4_h360', kind: 'bank', targetR: 2, horizon: 360, bankR: 0.05, part: 0.5, lockR: 0.05, slx: 3 },
  { name: 'wideBankC5_h180', kind: 'bank', targetR: 2, horizon: 180, bankR: 0.2, part: 0.5, lockR: 0.1, slx: 3 },
  { name: 'wideBankC6_h360', kind: 'bank', targetR: 2, horizon: 360, bankR: 0.1, part: 0.5, lockR: 0.15, slx: 4 },
];
const WF_BOUNDS = [0.40, 0.55, 0.70, 0.85, 1.00];
const PAT_MODES = ['confST', 'stStoch', 'stHtf', 'slopeST', 'stAdx', 'stLoc', 'confAll', 'confSlope', 'stDaily', 'stSqueeze', 'stWide', 'stStochRoc', 'stAdxStoch', 'confSqueeze', 'slopeStStoch', 'conf', 'raw'];
const NEW_MODES = ['raw', 'conf', 'confDaily', 'confTrend', 'confRange', 'confLoc'];
const CONS_MODES = ['raw', 'conf', 'confDaily', 'confTrend', 'confRange', 'confLoc'];
const fx = (x, d = 4) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(d));
const pct = (x) => (x == null ? '—' : (x * 100).toFixed(2) + '%');

/* --- replay machinery copied from eyeofra-huntbtccombo.js (proven equivalent) --- */
function fastPlan(bars, i, sideWord, atrAtI, targetR) {
  if (!(atrAtI > 0) || !Number.isFinite(atrAtI)) return null;
  const side = sideWord === 'buy' ? 1 : -1;
  const from = Math.max(0, i - 4), b = bars[i];
  let extreme = side > 0 ? Infinity : -Infinity;
  for (let x = from; x <= i; x++) extreme = side > 0 ? Math.min(extreme, bars[x].l) : Math.max(extreme, bars[x].h);
  const entry = b.c;
  const stop = side > 0 ? extreme - 0.12 * atrAtI : extreme + 0.12 * atrAtI;
  const risk = Math.abs(entry - stop);
  if (!(risk > 0)) return null;
  return { side, entry, stop, risk, target: entry + side * risk * targetR };
}
function fastOutcome(bars, i, side, stop, target, horizon) {
  const lastK = Math.min(bars.length - 1, i + (horizon || 60));
  for (let k = i + 1; k <= lastK; k++) {
    const b = bars[k];
    const stopHit = side > 0 ? b.l <= stop : b.h >= stop;
    const tgtHit = side > 0 ? b.h >= target : b.l <= target;
    if (stopHit) return { outcome: 'LOSS', exitI: k };
    if (tgtHit) return { outcome: 'WIN', exitI: k };
  }
  return { outcome: 'OPEN', exitI: lastK };
}
function dailyAgreeFactory(dailyBars) {
  const closes = dailyBars.map((b) => b.c);
  const ema = Core.ema(closes, 50);
  const DAY = 86400000;
  return function agreeAt(t, side) {
    let lo = 0, hi = dailyBars.length - 1, idx = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (dailyBars[m].t + DAY <= t) { idx = m; lo = m + 1; } else hi = m - 1; }
    if (idx < 1) return null;
    const c = closes[idx], e = ema[idx];
    if (c == null || e == null || !Number.isFinite(e)) return null;
    return side > 0 ? c > e : c < e;
  };
}
function htfContext(htfBars) {
  const closes = htfBars.map((b) => b.c);
  const ema = Core.ema(closes, 50);
  const ts = htfBars.map((b) => b.t);
  return function agreeAt(t, side) {
    let lo = 0, hi = ts.length - 1, idx = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (ts[mid] <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1; }
    if (idx < 1) return false;
    const c = closes[idx - 1], e = ema[idx - 1];
    if (c == null || e == null || !Number.isFinite(e)) return false;
    return side > 0 ? c > e : c < e;
  };
}
function rollPct(v, w) {
  const n = v.length, out = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    if (v[i] == null) continue;
    const a = Math.max(0, i - w + 1);
    let below = 0, tot = 0;
    for (let j = a; j <= i; j++) { if (v[j] == null) continue; tot++; if (v[j] < v[i]) below++; }
    out[i] = tot > 10 ? below / tot : null;
  }
  return out;
}
function partialTrade(bars, i, sideWord, atrAtI, plan, cache) {
  const key = i + '|' + sideWord + '|' + plan.name;
  if (cache.has(key)) return cache.get(key);
  let out = null;
  if (i + 1 < bars.length) {
    const plan0 = fastPlan(bars, i, sideWord, atrAtI, plan.targetR);
    if (plan0) {
      const side = sideWord === 'buy' ? 1 : -1;
      const entry = plan0.entry;
      const structRisk = Math.abs(entry - plan0.stop);
      const Runit = plan.slx * structRisk;
      const stop0 = entry - side * Runit;
      const stress = Costs.stress({ entry, stop: stop0 }, { atr: atrAtI, assumption: DEMO_COST });
      const bankDist = Math.max(plan.bankR * structRisk, 2 * stress[0].totalPoints);
      const bankPx = entry + side * bankDist;
      const lockPx = entry + side * plan.lockR * structRisk;
      const runnerPx = entry + side * plan.targetR * structRisk;
      let stopCur = stop0, banked = false, grossR = null, exitI = null, why = null;
      const lastK = Math.min(bars.length - 1, i + plan.horizon);
      for (let k = i + 1; k <= lastK; k++) {
        const b = bars[k];
        const stopHit = side > 0 ? b.l <= stopCur : b.h >= stopCur;
        const bankHit = !banked && (side > 0 ? b.h >= bankPx : b.l <= bankPx);
        const runnerHit = side > 0 ? b.h >= runnerPx : b.l <= runnerPx;
        if (stopHit) {
          grossR = banked
            ? plan.part * bankDist / Runit + (1 - plan.part) * (stopCur - entry) * side / Runit
            : (stop0 - entry) * side / Runit;
          exitI = k; why = banked ? 'lock-stop' : 'initial-stop'; break;
        }
        if (bankHit && runnerHit) {
          grossR = plan.part * bankDist / Runit + (1 - plan.part) * plan.targetR * structRisk / Runit;
          exitI = k; why = 'bank+runner-same-bar'; banked = true; break;
        }
        if (bankHit) { banked = true; stopCur = lockPx; continue; }
        if (runnerHit) {
          grossR = banked
            ? plan.part * bankDist / Runit + (1 - plan.part) * plan.targetR * structRisk / Runit
            : plan.targetR * structRisk / Runit;
          exitI = k; why = banked ? 'runner-after-bank' : 'runner'; break;
        }
      }
      if (grossR === null) {
        if (i + plan.horizon >= bars.length) {
          out = { outcome: 'OPEN', grossR: null, net: {}, exitI: bars.length - 1 };
          cache.set(key, out); return out;
        }
        const px = bars[lastK].c;
        grossR = banked
          ? plan.part * bankDist / Runit + (1 - plan.part) * (px - entry) * side / Runit
          : (px - entry) * side / Runit;
        exitI = lastK; why = banked ? 'time-after-bank' : 'time';
      }
      const net = {};
      for (const c of stress) net[c.condition] = grossR - c.costR;
      out = { outcome: grossR > 0 ? 'WIN' : 'LOSS', grossR, net, exitI, why, banked };
    }
  }
  cache.set(key, out);
  return out;
}
function replayTrade(bars, i, sideWord, atrAtI, plan, cache) {
  if (plan && plan.kind === 'bank') return partialTrade(bars, i, sideWord, atrAtI, plan, cache);
  const targetR = plan && plan.kind === 'full' ? plan.targetR : plan;
  const key = i + '|' + sideWord + '|' + (plan && plan.name ? plan.name : 'full' + targetR);
  if (cache.has(key)) return cache.get(key);
  let out = null;
  if (i + 1 < bars.length) {
    const plan0 = fastPlan(bars, i, sideWord, atrAtI, targetR);
    if (plan0) {
      const rep = fastOutcome(bars, i, plan0.side, plan0.stop, plan0.target, 60);
      let grossR = null;
      if (rep.outcome === 'WIN') grossR = targetR;
      else if (rep.outcome === 'LOSS') grossR = -1;
      const net = {};
      if (grossR !== null) for (const c of Costs.stress(plan0, { atr: atrAtI, assumption: DEMO_COST })) net[c.condition] = grossR - c.costR;
      out = { outcome: rep.outcome, grossR, net, exitI: rep.exitI };
    }
  }
  cache.set(key, out);
  return out;
}
const emptyAgg = () => ({ signals: 0, closed: 0, wins: 0, winsTriple: 0, losses: 0, open: 0, skips: 0, sumBASE: 0, sumTRIPLE: 0 });
function addTrade(agg, trade) {
  agg.signals++;
  if (!trade) { agg.skips++; return; }
  if (trade.outcome === 'WIN') agg.wins++;
  else if (trade.outcome === 'LOSS') agg.losses++;
  else if (trade.outcome === 'OPEN') agg.open++;
  if (trade.grossR !== null) { agg.closed++; agg.sumBASE += trade.net.BASE || 0; agg.sumTRIPLE += trade.net.TRIPLE || 0; if (trade.net.TRIPLE != null && trade.net.TRIPLE > 0) agg.winsTriple++; }
}
const finishAgg = (a) => ({
  signals: a.signals, closed: a.closed, wins: a.wins, losses: a.losses, open: a.open, skips: a.skips,
  winRate: a.closed ? +(a.wins / a.closed).toFixed(4) : null,
  winRateTriple: a.closed ? +(a.winsTriple / a.closed).toFixed(4) : null,
  expBASE: a.closed ? +(a.sumBASE / a.closed).toFixed(4) : null,
  expTRIPLE: a.closed ? +(a.sumTRIPLE / a.closed).toFixed(4) : null,
});

/* --- pooled store: key tf|kind|mode|plan -> buckets + WF span --- */
const pool = new Map();
function poolAgg(tf, kind, mode, planName) {
  const k = tf + '|' + kind + '|' + mode + '|' + planName;
  let p = pool.get(k);
  if (!p) {
    p = { tf, kind, mode, plan: planName, buckets: { tr65: emptyAgg(), te65: emptyAgg(), wf0: emptyAgg(), wf1: emptyAgg(), wf2: emptyAgg(), wf3: emptyAgg() }, spanMin: Infinity, spanMax: -Infinity, syms: new Set() };
    pool.set(k, p);
  }
  return p;
}
function pooledAdd(p, bucketName, trade, t, symbol) {
  addTrade(p.buckets[bucketName], trade);
  if (trade && trade.grossR !== null && bucketName.startsWith('wf')) {
    if (t < p.spanMin) p.spanMin = t;
    if (t > p.spanMax) p.spanMax = t;
    p.syms.add(symbol);
  }
}

function loadBarsFile(file) {
  try { const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8')); return raw.bars && raw.bars.length >= 400 ? raw.bars : null; }
  catch (e) { return null; }
}

function huntSymbol(ds) {
  const { symbol: sym, tf: tfRaw, bars } = Hunt.loadDataset(ds.file);
  const tf = tfRaw === 'H4' ? '4H' : tfRaw;   /* some files say H4, some 4H — one pooled timeframe */
  if (!bars || bars.length < 400) return { sym, tf, skipped: true };
  const N = bars.length;
  const atrArr = Core.atr(bars, 14);
  const closes = Ind.closesOf(bars);
  const mac = Ind.macd(bars);
  const bb = Ind.bollinger(bars, 20, 2);
  const adxObj = Ind.adx(bars, 14);
  const ind = {
    closes, emaSlow: Core.ema(closes, 50), rsi: Ind.rsi(bars, 14),
    macdHist: mac.hist, pctb: bb.pctb, adx: adxObj.adx, plusDI: adxObj.plusDI, minusDI: adxObj.minusDI,
  };
  const stochK = Ind.stochastic(bars, 14, 3).k;
  const roc10 = Ind.roc(bars, 10);
  const widthPct = rollPct(bb.width, 100);
  const atrFilled = atrArr.slice();
  const _ff = atrFilled.findIndex((v) => Number.isFinite(v));
  for (let i2 = 0; i2 < atrFilled.length; i2++) if (!Number.isFinite(atrFilled[i2])) atrFilled[i2] = _ff >= 0 ? atrFilled[_ff] : 0;
  const stDir = AppInd.supertrend(bars, atrFilled, 3).dir;
  const emaSlow = ind.emaSlow;

  let agreeHTF = null, agreeDaily = null;
  if (tf === '4H') {
    const dBars = loadBarsFile(sym + '-1D.json');
    if (dBars) { agreeHTF = htfContext(dBars); agreeDaily = dailyAgreeFactory(dBars); }
  } else {
    agreeDaily = dailyAgreeFactory(bars);
  }
  let advF = null;
  try { advF = Adv.features(bars); } catch (e) { advF = null; }
  const nullArr = new Array(N).fill(null);

  const featCache = new Map();
  function feats(d) {
    const k = d.index + '|' + d.side;
    if (featCache.has(k)) return featCache.get(k);
    const i = d.index, s = d.side;
    const conf = Ind.confluenceAt(ind, i, s);
    const kNow = stochK[i], kPrev = i > 0 ? stochK[i - 1] : null;
    const stochAgree = kNow != null && (s > 0 ? (kPrev != null && kNow >= kPrev || kNow < 35) : (kPrev != null && kNow <= kPrev || kNow > 65));
    const rv = roc10[i];
    const rocAgree = rv != null && (s > 0 ? rv > 0 : rv < 0);
    const slope = i >= 5 && emaSlow[i] != null && emaSlow[i - 5] != null ? emaSlow[i] - emaSlow[i - 5] : null;
    const slopeAgree = slope != null && (s > 0 ? slope > 0 : slope < 0);
    const f = {
      conf, side: s,
      stochAgree: !!stochAgree,
      rocAgree: !!rocAgree,
      adx25: conf.adx != null && conf.adx >= 25,
      stAgree: stDir[i] === s,
      slopeAgree: !!slopeAgree,
      wide: widthPct[i] != null && widthPct[i] >= 0.3,
      htfAgree: agreeHTF ? agreeHTF(bars[i].t, s) : true,
      dailyAgree: agreeDaily ? agreeDaily(bars[i].t, s) : null,
      loc: advF ? advF.loc[i] : null,
      squeezeRelease: advF ? !!advF.squeezeRelease[i] : false,
      er: advF ? advF.er20[i] : null,
      volZ: advF ? advF.volZ[i] : null,
    };
    featCache.set(k, f);
    return f;
  }
  const modePass = {
    raw: () => true,
    conf: (f) => f.conf.pass,
    confStoch: (f) => f.conf.pass && f.stochAgree,
    confRoc: (f) => f.conf.pass && f.rocAgree,
    confAdx25: (f) => f.conf.pass && f.adx25,
    confST: (f) => f.conf.pass && f.stAgree,
    confSlope: (f) => f.conf.pass && f.slopeAgree,
    confAll: (f) => f.conf.pass && f.stochAgree && f.rocAgree && f.stAgree,
    confHTF: (f) => f.conf.pass && f.htfAgree,
    confTrend: (f) => f.conf.pass && f.adx25 && f.htfAgree,
    confRange: (f) => f.conf.pass && f.conf.adx != null && f.conf.adx < 20,
    confLoc: (f) => f.conf.pass && f.loc != null && (f.side > 0 ? f.loc < 0.5 : f.loc > 0.5),
    confSqueeze: (f) => f.conf.pass && f.squeezeRelease && f.rocAgree,
    confDaily: (f) => f.conf.pass && f.dailyAgree === true,
    confDailyAdx: (f) => f.conf.pass && f.dailyAgree === true && f.adx25,
    slopeST: (f) => f.conf.pass && f.slopeAgree && f.stAgree,
    slopeStoch: (f) => f.conf.pass && f.slopeAgree && f.stochAgree,
    slopeAdx: (f) => f.conf.pass && f.slopeAgree && f.adx25,
    slopeHtf: (f) => f.conf.pass && f.slopeAgree && f.htfAgree,
    slopeDaily: (f) => f.conf.pass && f.slopeAgree && f.dailyAgree === true,
    stStoch: (f) => f.conf.pass && f.stAgree && f.stochAgree,
    stAdx: (f) => f.conf.pass && f.stAgree && f.adx25,
    stHtf: (f) => f.conf.pass && f.stAgree && f.htfAgree,
    stochRoc: (f) => f.conf.pass && f.stochAgree && f.rocAgree,
    adxHtf: (f) => f.conf.pass && f.adx25 && f.htfAgree,
    slopeLoc: (f) => f.conf.pass && f.slopeAgree && f.loc != null && (f.side > 0 ? f.loc < 0.5 : f.loc > 0.5),
    stLoc: (f) => f.conf.pass && f.stAgree && f.loc != null && (f.side > 0 ? f.loc < 0.5 : f.loc > 0.5),
    slopeStStoch: (f) => f.conf.pass && f.slopeAgree && f.stAgree && f.stochAgree,
    slopeStAdx: (f) => f.conf.pass && f.slopeAgree && f.stAgree && f.adx25,
    slopeStHtf: (f) => f.conf.pass && f.slopeAgree && f.stAgree && f.htfAgree,
    slopeDailyAdx: (f) => f.conf.pass && f.slopeAgree && f.dailyAgree === true && f.adx25,
    stDaily: (f) => f.conf.pass && f.stAgree && f.dailyAgree === true,
    stSqueeze: (f) => f.conf.pass && f.stAgree && f.squeezeRelease && f.rocAgree,
    stWide: (f) => f.conf.pass && f.stAgree && f.wide,
    stStochRoc: (f) => f.conf.pass && f.stAgree && f.stochAgree && f.rocAgree,
    stAdxStoch: (f) => f.conf.pass && f.stAgree && f.adx25 && f.stochAgree,
  };

  const allPatEvents = Patterns.detectAll(bars).filter((d) => d.index >= 0 && d.index < N);
  const newEvents = [...Harmonics.detectAll(bars), ...Divergence.detectAll(bars), ...Liquidity.detectAll(bars)]
    .filter((e) => e.index >= 0 && e.index < N);
  const advEvents = Adv.detectAll(bars).filter((e) => e.index >= 0 && e.index < N);
  const voteMap = new Map();
  const vote = (e, src) => { const k = e.index + '|' + e.side; let m = voteMap.get(k); if (!m) { m = new Set(); voteMap.set(k, m); } m.add(src); };
  allPatEvents.forEach((e) => vote(e, 'P'));
  newEvents.forEach((e) => vote(e, 'N'));
  advEvents.forEach((e) => vote(e, 'A'));
  const cons2 = [], cons3 = [];
  for (const [k, set] of voteMap) {
    if (set.size < 2) continue;
    const [idx, side] = k.split('|');
    cons2.push({ pattern: 'consensus2', index: +idx, side: +side });
    if (set.size >= 3) cons3.push({ pattern: 'consensus3', index: +idx, side: +side });
  }

  const mid65 = Math.floor(N * 0.65);
  const wfSegs = WF_BOUNDS.map((b) => Math.floor(N * b));
  const tradeCache = new Map();
  function bucket(idx) {
    const out = [];
    if (idx < mid65 - PURGE) out.push('tr65');
    else if (idx >= mid65 + PURGE) out.push('te65');
    for (let f = 0; f < 4; f++) {
      const a = wfSegs[f] + PURGE, b = (f < 3 ? wfSegs[f + 1] - PURGE : N);
      if (idx >= a && idx < b) out.push('wf' + f);
    }
    return out;
  }
  function runKind(kind, evs, modes) {
    if (!evs.length) return;
    for (const mode of modes) {
      const use = mode === 'raw' ? evs : evs.filter((d) => modePass[mode](feats(d)));
      if (!use.length) continue;
      for (const plan of PLANS) {
        const p = poolAgg(tf, kind, mode, plan.name);
        for (const d of use) {
          const trade = replayTrade(bars, d.index, d.side > 0 ? 'buy' : 'sell', atrArr[d.index], plan, tradeCache);
          const t = bars[d.index].t;
          for (const b of bucket(d.index)) pooledAdd(p, b, trade, t, sym);
        }
      }
    }
  }
  for (const kind of ['threeWhiteSoldiers', 'threeBlackCrows']) runKind(kind, allPatEvents.filter((d) => d.pattern === kind), PAT_MODES);   /* refinement: only the two near-gate patterns from huntgate stage 1 */
  /* refinement stage: new/advanced/consensus kinds skipped (stage-1 near-misses were pattern-only) */
  return { sym, tf, bars: N, pat: allPatEvents.length, neu: newEvents.length, adv: advEvents.length, cons2: cons2.length, cons3: cons3.length };
}

function main() {
  const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
  const datasets = REPORT.datasets.filter((d) => (d.tf === '4H' || d.tf === 'H4') && (!only || (d.symbol + d.tf).includes(only)));   /* refinement: 4H pool only */
  console.log(`[huntgate2] refinement hunt: instruments=${datasets.length} (from hunt100 arsenal of ${REPORT.datasets.length})`);
  const t0 = Date.now();
  datasets.forEach((ds, i) => {
    const r = huntSymbol(ds);
    console.log(`[${i + 1}/${datasets.length}] ${r.sym} ${r.tf} bars=${r.bars || 0} pat=${r.pat || 0} new=${r.neu || 0} adv=${r.adv || 0} cons2=${r.cons2 || 0} cons3=${r.cons3 || 0}${r.skipped ? ' SKIPPED' : ''} elapsed=${Math.round((Date.now() - t0) / 1000)}s`);
    if (global.gc) global.gc();
  });

  const cands = [];
  for (const p of pool.values()) {
    const wf = emptyAgg();
    for (let f = 0; f < 4; f++) { const g = p.buckets['wf' + f]; for (const k of Object.keys(wf)) wf[k] += g[k]; }
    const wfF = finishAgg(wf);
    if (!wfF.closed) continue;
    const years = p.spanMax > p.spanMin ? +((p.spanMax - p.spanMin) / (365.25 * 864e5)).toFixed(2) : 0;
    const folds = [0, 1, 2, 3].map((f) => finishAgg(p.buckets['wf' + f]));
    const te65 = finishAgg(p.buckets.te65), tr65 = finishAgg(p.buckets.tr65);
    const checks = {
      win98: wfF.winRateTriple != null && wfF.winRateTriple >= 0.98,
      trades40: wfF.closed >= 40,
      years4: years >= 4,
      tripleExpPos: wfF.expTRIPLE != null && wfF.expTRIPLE > 0,
    };
    const pass = checks.win98 && checks.trades40 && checks.years4 && checks.tripleExpPos;
    const foldsPos = folds.filter((f) => f.expTRIPLE != null && f.expTRIPLE > 0).length;
    cands.push({
      tf: p.tf, kind: p.kind, mode: p.mode, plan: p.plan, pass, checks, years,
      symbols: p.syms.size, wfPooled: wfF, wfFolds: folds, foldsExpPos: foldsPos,
      test65: te65, train65: tr65,
    });
  }
  cands.sort((a, b) => (b.pass - a.pass) || ((b.wfPooled.winRateTriple || 0) - (a.wfPooled.winRateTriple || 0)) || (b.wfPooled.closed - a.wfPooled.closed) || ((b.wfPooled.expTRIPLE || -9) - (a.wfPooled.expTRIPLE || -9)));
  const passes = cands.filter((c) => c.pass);
  const bigN = cands.filter((c) => c.wfPooled.closed >= 40);
  const near = cands.filter((c) => c.wfPooled.closed >= 40 && c.wfPooled.winRateTriple >= 0.9 && c.wfPooled.expTRIPLE > 0);

  const report = {
    tool: 'tools/eyeofra-huntgate4.js (stage-4 crypto-100% refinement: coordinate grid around wideBankH_h240, owner order 2026-12-27 "make the crypto 100%")', generatedAt: new Date().toISOString(), liveDeploymentAllowed: false,
    method: 'Pooled-across-75-instruments strict-gate hunt: identical rule (detector x mode x plan x tf) pooled over arsenal symbols; per-symbol WF buckets (bounds 40/55/70/85/100%, purge 50) + frozen 65/35; stop-first sealed structural plans; DEMO_COST BASE/DOUBLE/TRIPLE. GATE on WF-pooled: closed>=40 AND winRateTriple>=0.98 AND expTRIPLE>0 AND span>=4y. Pass = SENTINEL_REVIEW_REQUIRED only; full research-gate evidence (PBO/SPA) still owed.',
    instruments: datasets.length, candidatesEvaluated: cands.length, passCount: passes.length,
    bigNCandidates: bigN.length, nearMissCount: near.length,
    passes, top: cands.slice(0, 40), near: near.slice().sort((a, b) => ((b.wfPooled.winRateTriple || 0) - (a.wfPooled.winRateTriple || 0)) || ((b.wfPooled.expTRIPLE || -9) - (a.wfPooled.expTRIPLE || -9)) || (b.wfPooled.closed - a.wfPooled.closed)).slice(0, 25),
    biggestPerfect: cands.filter((c) => c.wfPooled.winRateTriple === 1).sort((a, b) => b.wfPooled.closed - a.wfPooled.closed).slice(0, 10),
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 1));

  const L = [];
  L.push('# Eye of Ra — Strict-Gate Pooled Hunt (beat-the-gate attempt)');
  L.push('');
  L.push(`- Research only — **liveDeploymentAllowed = false**. A pass here still needs the full research-gate evidence + owner approval.`);
  L.push(`- Pooled identical rules across **${datasets.length} instruments** · candidates evaluated **${cands.length}** · **GATE PASS: ${passes.length}** · candidates with n≥40: ${bigN.length} · near-miss (n≥40, winTriple≥90%, exp>0): ${near.length}`);
  L.push(`- Gate on WF-pooled: closed≥40 · win after TRIPLE cost ≥98% · exp TRIPLE >0 · span ≥4y. Every % beside its n.`);
  L.push('');
  L.push('## Top candidates (WF-pooled)');
  L.push('');
  L.push('| Rule | n | Win TRIPLE | Exp TRIPLE | Years | Syms | Folds exp>0 | Frozen test65 n/win% | Verdict |');
  L.push('|------|---|------------|------------|-------|------|-------------|----------------------|---------|');
  for (const c of cands.slice(0, 25)) {
    L.push(`| ${c.kind} · ${c.mode} · ${c.plan} · ${c.tf} | ${c.wfPooled.closed} | ${pct(c.wfPooled.winRateTriple)} | ${fx(c.wfPooled.expTRIPLE)}R | ${c.years} | ${c.symbols} | ${c.foldsExpPos}/4 | ${c.test65.closed} / ${pct(c.test65.winRateTriple)} | **${c.pass ? 'PASS — SENTINEL REVIEW REQUIRED' : 'FAIL'}** |`);
  }
  if (near.length) {
    const nearSorted = near.slice().sort((a, b) => ((b.wfPooled.winRateTriple || 0) - (a.wfPooled.winRateTriple || 0)) || ((b.wfPooled.expTRIPLE || -9) - (a.wfPooled.expTRIPLE || -9)));
    L.push('');
    L.push('## Strongest at real scale (n>=40, winTRIPLE>=90%, exp TRIPLE>0) — still below the 98% gate line');
    L.push('');
    L.push('| Rule | n | Win TRIPLE | Exp TRIPLE | Years | Syms | Folds exp>0 | Frozen test65 n/win% |');
    L.push('|------|---|------------|------------|-------|------|-------------|----------------------|');
    for (const c of nearSorted.slice(0, 15)) {
      L.push(`| ${c.kind} · ${c.mode} · ${c.plan} · ${c.tf} | ${c.wfPooled.closed} | ${pct(c.wfPooled.winRateTriple)} | ${fx(c.wfPooled.expTRIPLE)}R | ${c.years} | ${c.symbols} | ${c.foldsExpPos}/4 | ${c.test65.closed} / ${pct(c.test65.winRateTriple)} |`);
    }
  }
  if (passes.length) {
    L.push('');
    L.push('## GATE PASSES (four numbers)');
    for (const c of passes) {
      L.push(`- **${c.kind} · ${c.mode} · ${c.plan} · ${c.tf}** — WF n=${c.wfPooled.closed}, winTRIPLE ${pct(c.wfPooled.winRateTriple)}, expTRIPLE ${fx(c.wfPooled.expTRIPLE)}R, span ${c.years}y, symbols ${c.symbols}, folds exp>0 ${c.foldsExpPos}/4, frozen test65 n=${c.test65.closed} winTRIPLE ${pct(c.test65.winRateTriple)} expTRIPLE ${fx(c.test65.expTRIPLE)}R. Next: full research-gate evidence (PBO/SPA over the whole searched family) + owner review. Still research only.`);
    }
  }
  L.push('');
  L.push(`_Method: ${report.method} Generated ${report.generatedAt} by tools/eyeofra-huntgate.js._`);
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');

  console.log(`\n[huntgate] candidates=${cands.length} GATE PASS=${passes.length} bigN=${bigN.length} near=${near.length} elapsed=${Math.round((Date.now() - t0) / 1000)}s`);
  for (const c of cands.slice(0, 12)) {
    console.log(`  ${c.pass ? 'PASS' : 'FAIL'} ${c.kind} ${c.mode} ${c.plan} ${c.tf} n=${c.wfPooled.closed} winT=${pct(c.wfPooled.winRateTriple)} expT=${fx(c.wfPooled.expTRIPLE)}R yrs=${c.years} syms=${c.symbols} folds+${c.foldsExpPos}/4 te65=${c.test65.closed}/${pct(c.test65.winRateTriple)}`);
  }
  if (report.biggestPerfect.length) {
    const b = report.biggestPerfect[0];
    console.log(`  biggest 100%-triple candidate: ${b.kind} ${b.mode} ${b.plan} ${b.tf} n=${b.wfPooled.closed} expT=${fx(b.wfPooled.expTRIPLE)}R yrs=${b.years}`);
  }
}
if (require.main === module) main();
