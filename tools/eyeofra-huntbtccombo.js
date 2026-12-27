'use strict';
/* SENTINEL PRIME · EYE OF RA — BTC COMBINED STRONGEST HUNT (research only).
   Owner correction 2026-12-27: do NOT copy the app's Obsidian detector into Eye.
   Eye stays the strongest core (patterns + new families + advanced + advanced2).
   This hunt COMBINES Eye with the proposed next steps:
   (a) BTC 15m data (327,667 bars, ~4x events vs 1H);
   (b) exit/horizon variants: full 0.5R/1R (60 bars) + bank-lock partials
       (bank 1/2 at +0.3R, lock +0.05R, runner 1R, horizons 60/240) + wide-bank
       (stop 3x structural, bank 1/2 at +0.3 structural, lock +0.15 structural,
        runner +2 structural) — exit lessons only; detectors remain Eye's own;
   (c) daily-trend mode: conf + price on the trade side of COMPLETED daily EMA50
       (the trend98 lesson from the app audit, used as a filter only);
   (d) sequential verified-edge DESK: edges selected ONLY on train50
       (100% train gross, triple-cost expectancy > 0), then traded sequentially
       one position at a time across all TFs (no overlap; strongest train edge
       first on ties) on the unseen test50.
   Modes trimmed vs the deep hunt (score2/confWide/confER/confVol/confSession
   dropped; confDaily/confDailyAdx added). Validations: frozen 65/35 + 50/50 +
   4-era walk-forward pooled, purge 50. Perfect = WF-pooled 100% gross outcome;
   win-after-triple-cost tracked separately (winRateTriple). n beside every %.
   Gate unchanged; liveDeploymentAllowed=false. */
const fs = require('fs');
const path = require('path');
const Hunt = require('./eyeofra-hunt100');
const Core = require('../src/lib/eyeofra/core');
const Ledger = require('../src/lib/eyeofra/ledger');
const Replay = require('../src/lib/eyeofra/replay');
const Costs = require('../src/lib/eyeofra/execution-cost');
const Evaluator = require('../src/lib/eyeofra/candidate-evaluator');
const Ind = require('../src/lib/eyeofra/indicators');
const Patterns = require('../src/lib/eyeofra/patterns');
const AppInd = require('../src/lib/indicators');
const Harmonics = require('../src/lib/eyeofra/harmonics');
const Divergence = require('../src/lib/eyeofra/divergence');
const Liquidity = require('../src/lib/eyeofra/liquidity');
const Adv = require('../src/lib/eyeofra/advanced');
const Adv2 = require('../src/lib/eyeofra/advanced2');

const TOOLS = __dirname;
const SYMBOL = 'BTCUSDT';
const OUT_JSON = path.join(TOOLS, 'eyeofra-huntbtccombo-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-huntbtccombo.md');
const DEMO_COST = Hunt.DEMO_COST;
const PURGE = 50;
const _tfsArg = (process.argv.find((a) => a.startsWith('--tfs=')) || '').slice(6);
const TFS = _tfsArg ? _tfsArg.split(',').filter(Boolean) : ['15m', '1H', '4H', '1D'];
const HTF_OF = { '15m': '1H', '1H': '4H', '4H': '1D', '1D': '1W' };
const PAT_KINDS = ['threeBlackCrows', 'threeWhiteSoldiers', 'tweezersBottom', 'tweezersTop', 'morningStar', 'eveningStar', 'bullishEngulfing', 'bearishEngulfing', 'hammer', 'hangingMan', 'invertedHammer', 'shootingStar'];
const PAT_MODES = ['raw', 'conf', 'confStoch', 'confRoc', 'confAdx25', 'confST', 'confSlope', 'confAll', 'confHTF', 'confTrend', 'confRange', 'confLoc', 'confSqueeze', 'confDaily', 'confDailyAdx'];
const NEW_MODES = ['raw', 'conf', 'confTrend', 'confRange', 'confLoc', 'confDaily'];
const ADV_MODES = ['raw', 'conf', 'confTrend', 'confRange', 'confLoc', 'confSqueeze', 'confDaily'];
const PLANS = [
  { name: 'full0.5R', kind: 'full', targetR: 0.5, horizon: 60 },
  { name: 'full1R', kind: 'full', targetR: 1, horizon: 60 },
  { name: 'bankLock1R_h60', kind: 'bank', targetR: 1, horizon: 60, bankR: 0.3, part: 0.5, lockR: 0.05, slx: 1 },
  { name: 'bankLock1R_h240', kind: 'bank', targetR: 1, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.05, slx: 1 },
  { name: 'wideBank_h60', kind: 'bank', targetR: 2, horizon: 60, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 },
];
const WF_BOUNDS = [0.40, 0.55, 0.70, 0.85, 1.00];
const fx = (x, d = 4) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(d));
const pct = (x) => (x == null ? '—' : (x * 100).toFixed(2) + '%');

function familyOf(kind) {
  if (/gartley|bat|butterfly|crab/.test(kind)) return 'harmonics';
  if (/Div/.test(kind)) return 'divergence';
  if (/sweep/.test(kind)) return 'sweep';
  if (/fvg/i.test(kind)) return 'fvg';
  return 'pattern';
}

function loadDatasets() {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-data', f), 'utf8')).bars.filter((b) => b.complete !== false);
  const bars4 = read('BTCUSDT-4H.json');
  const bars1h = read('BTCUSDT-1H.json');
  const bars15 = read('BTCUSDT-15M.json');
  const agg = (bars, keyFn) => {
    const by = new Map();
    for (const b of bars) {
      const k = keyFn(b.t);
      let g = by.get(k);
      if (!g) { g = { t: k, o: b.o, h: b.h, l: b.l, c: b.c, v: 0, tb: 0 }; by.set(k, g); }
      g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c;
      if (Number.isFinite(b.v)) g.v += b.v;
      if (Number.isFinite(b.tb)) g.tb += b.tb;
    }
    return [...by.values()].sort((a, b) => a.t - b.t);
  };
  const bars1d = agg(bars4, (t) => Math.floor(t / 86400000) * 86400000);
  const bars1w = agg(bars1d, (t) => t - ((new Date(t).getUTCDay() + 6) % 7) * 86400000);
  return { '15m': bars15, '1H': bars1h, '4H': bars4, '1D': bars1d, '1W': bars1w };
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

/* Fast plan/outcome: identical formulas to Evaluator.structuralPlan +
   Ledger/Replay for a single target, but ATR is precomputed once per TF.
   (structuralPlan recomputes Core.atr(bars) on EVERY call - O(N) per trade,
   which explodes on 327k 15m bars. Equivalence proven by --equivtest and by
   exact reproduction of the 1D ledger-path smoke aggregates.) */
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

function replayTrade(bars, i, sideWord, tf, atrAtI, plan, cache) {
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

function emptyAgg() { return { signals: 0, closed: 0, wins: 0, winsTriple: 0, losses: 0, open: 0, skips: 0, sumBASE: 0, sumTRIPLE: 0 }; }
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

function huntOne(tf, bars, datasets) {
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
  const htfTf = HTF_OF[tf];
  const agreeHTF = htfTf ? htfContext(datasets[htfTf]) : null;
  const agreeDaily = datasets['1D'] ? dailyAgreeFactory(datasets['1D']) : null;
  const advF = Adv.features(bars);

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
      loc: advF.loc[i],
      squeezeRelease: !!advF.squeezeRelease[i],
      er: advF.er20[i],
      volZ: advF.volZ[i],
      inSession: [7, 8, 9, 13, 14, 15, 16].includes(new Date(bars[i].t).getUTCHours()),
    };
    featCache.set(k, f);
    return f;
  }
  const modePass = {
    raw: () => true,
    conf: (f) => f.conf.pass,
    score2: (f) => f.conf.score >= 2,
    confStoch: (f) => f.conf.pass && f.stochAgree,
    confRoc: (f) => f.conf.pass && f.rocAgree,
    confAdx25: (f) => f.conf.pass && f.adx25,
    confST: (f) => f.conf.pass && f.stAgree,
    confSlope: (f) => f.conf.pass && f.slopeAgree,
    confWide: (f) => f.conf.pass && f.wide,
    confAll: (f) => f.conf.pass && f.stochAgree && f.rocAgree && f.stAgree,
    confHTF: (f) => f.conf.pass && f.htfAgree,
    confTrend: (f) => f.conf.pass && f.adx25 && f.htfAgree,
    confRange: (f) => f.conf.pass && f.conf.adx != null && f.conf.adx < 20,
    confLoc: (f) => f.conf.pass && f.loc != null && (f.side > 0 ? f.loc < 0.5 : f.loc > 0.5),
    confSqueeze: (f) => f.conf.pass && f.squeezeRelease && f.rocAgree,
    confER: (f) => f.conf.pass && f.er != null && f.er >= 0.3,
    confVol: (f) => f.conf.pass && (f.volZ == null || f.volZ < 3),
    confSession: (f) => f.conf.pass && f.inSession,
    confDaily: (f) => f.conf.pass && f.dailyAgree === true,
    confDailyAdx: (f) => f.conf.pass && f.dailyAgree === true && f.adx25,
  };

  const allPatEvents = Patterns.detectAll(bars).filter((d) => d.index >= 0 && d.index < N);
  const patEvents = allPatEvents.filter((d) => PAT_KINDS.includes(d.pattern));
  const newEvents = [...Harmonics.detectAll(bars), ...Divergence.detectAll(bars), ...Liquidity.detectAll(bars)]
    .filter((e) => e.index >= 0 && e.index < N);
  const advEvents = Adv.detectAll(bars).filter((e) => e.index >= 0 && e.index < N);
  const adv2Events = Adv2.detectAll(bars).filter((e) => e.index >= 0 && e.index < N);
  const voteMap = new Map();
  const vote = (e, src) => { const k = e.index + '|' + e.side; let m = voteMap.get(k); if (!m) { m = new Set(); voteMap.set(k, m); } m.add(src); };
  allPatEvents.forEach((e) => vote(e, 'P'));
  newEvents.forEach((e) => vote(e, 'N'));
  advEvents.forEach((e) => vote(e, 'A'));
  adv2Events.forEach((e) => vote(e, 'A'));
  const cons2 = [], cons3 = [];
  for (const [k, set] of voteMap) {
    if (set.size < 2) continue;
    const [idx, side] = k.split('|');
    cons2.push({ pattern: 'consensus2', index: +idx, side: +side, family: 'consensus' });
    if (set.size >= 3) cons3.push({ pattern: 'consensus3', index: +idx, side: +side, family: 'consensus' });
  }

  const mid65 = Math.floor(N * 0.65), mid50 = Math.floor(N * 0.5);
  const wfSegs = WF_BOUNDS.map((b) => Math.floor(N * b));
  const tradeCache = new Map();
  const combos = [];

  function bucket(idx) {
    const out = [];
    if (idx < mid65 - PURGE) out.push('tr65');
    else if (idx >= mid65 + PURGE) out.push('te65');
    if (idx < mid50 - PURGE) out.push('tr50');
    else if (idx >= mid50 + PURGE) out.push('te50');
    for (let f = 0; f < 4; f++) {
      const a = wfSegs[f] + PURGE, b = (f < 3 ? wfSegs[f + 1] - PURGE : N);
      if (idx >= a && idx < b) out.push('wf' + f);
    }
    return out;
  }

  function runKind(kind, evs, modes, famOverride) {
    const fam = famOverride || (evs[0] && evs[0].family) || familyOf(kind);
    const useModes = tf === '1D' ? modes.filter((m) => m !== 'confSession') : modes;
    for (const mode of useModes) {
      const use = mode === 'raw' ? evs : evs.filter((d) => modePass[mode](feats(d)));
      for (const planR of PLANS) {
        const A = { tr65: emptyAgg(), te65: emptyAgg(), tr50: emptyAgg(), te50: emptyAgg(), wf0: emptyAgg(), wf1: emptyAgg(), wf2: emptyAgg(), wf3: emptyAgg() };
        for (const d of use) {
          const trade = replayTrade(bars, d.index, d.side > 0 ? 'buy' : 'sell', tf, atrArr[d.index], planR, tradeCache);
          for (const b of bucket(d.index)) addTrade(A[b], trade);
        }
        const wfPooled = emptyAgg();
        for (let f = 0; f < 4; f++) {
          const g = A['wf' + f];
          for (const k of ['signals', 'closed', 'wins', 'winsTriple', 'losses', 'open', 'skips', 'sumBASE', 'sumTRIPLE']) wfPooled[k] += g[k];
        }
        combos.push({
          symbol: SYMBOL, tf, kind, family: fam, mode, planR: planR.name,
          train65: finishAgg(A.tr65), test65: finishAgg(A.te65),
          train50: finishAgg(A.tr50), test50: finishAgg(A.te50),
          wfPooled: finishAgg(wfPooled),
          wfFolds: [0, 1, 2, 3].map((f) => finishAgg(A['wf' + f])),
          split65At: new Date(bars[mid65].t).toISOString().slice(0, 10),
        });
      }
    }
  }

  for (const kind of PAT_KINDS) {
    const evs = patEvents.filter((d) => d.pattern === kind);
    if (evs.length) runKind(kind, evs, PAT_MODES, 'pattern');
  }
  const newKinds = [...new Set(newEvents.map((e) => e.pattern))].sort();
  for (const kind of newKinds) runKind(kind, newEvents.filter((e) => e.pattern === kind), NEW_MODES);
  const advKinds = [...new Set(advEvents.map((e) => e.pattern))].sort();
  for (const kind of advKinds) runKind(kind, advEvents.filter((e) => e.pattern === kind), ADV_MODES);
  const adv2Kinds = [...new Set(adv2Events.map((e) => e.pattern))].sort();
  for (const kind of adv2Kinds) runKind(kind, adv2Events.filter((e) => e.pattern === kind), ADV_MODES);
  if (cons2.length) runKind('consensus2', cons2, ['raw', 'conf', 'confTrend', 'confRange', 'confLoc'], 'consensus');
  if (cons3.length) runKind('consensus3', cons3, ['raw', 'conf', 'confTrend', 'confRange', 'confLoc'], 'consensus');


  function deskCollect(selected) {
    const out = [];
    const cache = new Map();
    const pools = [patEvents, newEvents, advEvents, adv2Events];
    for (const c of selected) {
      const plan = PLANS.find((p) => p.name === c.planR);
      if (!plan) continue;
      let evs = null;
      if (c.kind === 'consensus2') evs = cons2;
      else if (c.kind === 'consensus3') evs = cons3;
      else {
        for (const pool of pools) { const f = pool.filter((e) => e.pattern === c.kind); if (f.length) { evs = f; break; } }
      }
      if (!evs || !evs.length) continue;
      const use = c.mode === 'raw' ? evs : evs.filter((d) => modePass[c.mode] && modePass[c.mode](feats(d)));
      for (const d of use) {
        const trade = replayTrade(bars, d.index, d.side > 0 ? 'buy' : 'sell', tf, atrArr[d.index], plan, cache);
        if (!trade || trade.grossR == null) continue;
        const exitI = trade.exitI != null ? trade.exitI : Math.min(N - 1, d.index + plan.horizon);
        out.push({
          tf, kind: c.kind, mode: c.mode, plan: c.planR, signalI: d.index, exitI,
          tSignal: bars[d.index].t, tExit: bars[exitI] ? bars[exitI].t : bars[N - 1].t,
          grossR: trade.grossR, netBASE: trade.net ? trade.net.BASE : null, netTRIPLE: trade.net ? trade.net.TRIPLE : null,
          rankClosed: c.train50.closed, rankExp: c.train50.expTRIPLE || 0,
          seg: d.index < mid50 - PURGE ? 'train50' : (d.index >= mid50 + PURGE ? 'test50' : 'gap'),
        });
      }
    }
    return out;
  }

  console.log(`[huntbtccombo] ${SYMBOL} [${tf}] bars=${N} patEvents=${patEvents.length} newEvents=${newEvents.length} advEvents=${advEvents.length} adv2Events=${adv2Events.length} cons2=${cons2.length} cons3=${cons3.length} combos=${combos.length}`);
  return {
    tf, bars: N,
    from: new Date(bars[0].t).toISOString().slice(0, 10),
    to: new Date(bars[N - 1].t).toISOString().slice(0, 10),
    patEvents: patEvents.length, newEvents: newEvents.length, advEvents: advEvents.length, adv2Events: adv2Events.length, cons2: cons2.length, cons3: cons3.length,
    combos, deskCollect,
  };
}

function main() {
  const datasets = loadDatasets();
  console.log(`[huntbtccombo] ${SYMBOL} datasets: ${Object.keys(datasets).map((t) => `${t}=${datasets[t].length}`).join(' ')}`);
  const t0 = Date.now();
  const perTf = TFS.map((tf) => {
    const s = huntOne(tf, datasets[tf], datasets);
    /* strip deskCollect: its closure retains every event/indicator array for
       this TF (~1GB on 15m). The desk phase rebuilds one TF context at a time. */
    return { tf: s.tf, bars: s.bars, from: s.from, to: s.to, patEvents: s.patEvents, newEvents: s.newEvents, advEvents: s.advEvents, adv2Events: s.adv2Events, cons2: s.cons2, cons3: s.cons3, combos: s.combos };
  });
  const all = perTf.flatMap((s) => s.combos);
  // --- sequential verified-edge desk: select ONLY on train50, trade unseen test50 one-at-a-time
  let deskSel = [], deskMinN = null;
  for (const mn of [10, 5, 3]) {
    const sel = all.filter((c) => c.train50.winRate === 1 && c.train50.closed >= mn && c.train50.expTRIPLE != null && c.train50.expTRIPLE > 0);
    if (sel.length) { deskSel = sel; deskMinN = mn; break; }
  }
  const deskCands = [];
  for (const s of perTf) {
    const selTf = deskSel.filter((c) => c.tf === s.tf);
    if (!selTf.length) continue;
    const again = huntOne(s.tf, datasets[s.tf], datasets);   // fresh context, released next iteration
    if (again.deskCollect) deskCands.push(...again.deskCollect(selTf));
    try { if (global.gc) global.gc(); } catch (e) { }
  }
  deskCands.sort((a, b) => (a.tSignal - b.tSignal) || (b.rankClosed - a.rankClosed) || (b.rankExp - a.rankExp));
  const deskAccepted = [];
  let deskLastExitT = -Infinity;
  for (const t of deskCands) {
    if (t.tSignal > deskLastExitT) { deskAccepted.push(t); deskLastExitT = t.tExit; }
  }
  const deskStats = (list) => ({
    closed: list.length,
    winGross: list.filter((t) => t.grossR > 0).length,
    winTriple: list.filter((t) => t.netTRIPLE != null && t.netTRIPLE > 0).length,
    winRateGross: list.length ? +(list.filter((t) => t.grossR > 0).length / list.length).toFixed(4) : null,
    winRateTriple: list.length ? +(list.filter((t) => t.netTRIPLE != null && t.netTRIPLE > 0).length / list.length).toFixed(4) : null,
    expTRIPLE: list.length ? +(list.reduce((s2, t) => s2 + (t.netTRIPLE || 0), 0) / list.length).toFixed(4) : null,
    expBASE: list.length ? +(list.reduce((s2, t) => s2 + (t.netBASE || 0), 0) / list.length).toFixed(4) : null,
  });
  const sequentialDesk = {
    selectionBasis: 'train50 gross winRate=100% AND train50 expTRIPLE>0 (test50 never used in selection)',
    minTrain50Closed: deskMinN, edges: deskSel.length,
    edgeList: deskSel.slice(0, 60).map((c) => ({ tf: c.tf, kind: c.kind, mode: c.mode, plan: c.planR, train50Closed: c.train50.closed, train50ExpTRIPLE: c.train50.expTRIPLE })),
    candidatesTotal: deskCands.length,
    acceptedTotal: deskAccepted.length,
    skippedOverlap: deskCands.length - deskAccepted.length,
    train50InSample: deskStats(deskAccepted.filter((t) => t.seg === 'train50')),
    test50Unseen: deskStats(deskAccepted.filter((t) => t.seg === 'test50')),
  };
  console.log('SEQUENTIAL-DESK edges=' + deskSel.length + ' minN=' + deskMinN + ' candidates=' + deskCands.length + ' accepted=' + deskAccepted.length + ' test50 n=' + sequentialDesk.test50Unseen.closed + ' winTriple=' + sequentialDesk.test50Unseen.winRateTriple + ' expTRIPLE=' + sequentialDesk.test50Unseen.expTRIPLE);


  const byWin = (key) => (a, b) => ((b[key].winRate ?? -1) - (a[key].winRate ?? -1)) || (b[key].closed - a[key].closed) || ((b[key].expTRIPLE ?? -9) - (a[key].expTRIPLE ?? -9));
  const perfectWF = all.filter((c) => c.wfPooled.winRate === 1 && c.wfPooled.closed >= 5)
    .sort((a, b) => b.wfPooled.closed - a.wfPooled.closed || ((b.wfPooled.expTRIPLE ?? -9) - (a.wfPooled.expTRIPLE ?? -9)));
  const club65 = all.filter((c) => c.test65.winRate === 1 && c.test65.closed >= 5).sort((a, b) => b.test65.closed - a.test65.closed);
  const club50 = all.filter((c) => c.test50.winRate === 1 && c.test50.closed >= 10).sort((a, b) => b.test50.closed - a.test50.closed);
  const perfectTripleWF = all.filter((c) => c.wfPooled.winRateTriple === 1 && c.wfPooled.closed >= 5 && c.wfPooled.expTRIPLE != null && c.wfPooled.expTRIPLE > 0).sort((a, b) => b.wfPooled.closed - a.wfPooled.closed || ((b.wfPooled.expTRIPLE ?? -9) - (a.wfPooled.expTRIPLE ?? -9)));
  const championPerfectTriple = perfectTripleWF[0] || null;
  const wfLeader = all.filter((c) => c.wfPooled.closed >= 20 && c.wfPooled.expTRIPLE != null && c.wfPooled.expTRIPLE > 0).sort(byWin('wfPooled'));
  const wfLeader10 = all.filter((c) => c.wfPooled.closed >= 10 && c.wfPooled.expTRIPLE != null && c.wfPooled.expTRIPLE > 0).sort(byWin('wfPooled'));
  const championWF = wfLeader[0] || wfLeader10[0] || null;
  const championWFMinN = wfLeader.length ? 20 : 10;
  const championPerfect = perfectWF[0] || null;
  const top25 = all.filter((c) => c.test65.closed >= 15).sort(byWin('test65')).slice(0, 25);

  const fams = [...new Set(all.map((c) => c.family))].sort();
  const famSummary = {};
  for (const fam of fams) {
    const fc = all.filter((c) => c.family === fam);
    const big = fc.filter((c) => c.test65.closed >= 15);
    famSummary[fam] = {
      combos: fc.length,
      perfectWF: fc.filter((c) => c.wfPooled.winRate === 1 && c.wfPooled.closed >= 5).length,
      club65: fc.filter((c) => c.test65.winRate === 1 && c.test65.closed >= 5).length,
      club50: fc.filter((c) => c.test50.winRate === 1 && c.test50.closed >= 10).length,
      bestTest65Win15: big.length ? Math.max(...big.map((c) => c.test65.winRate ?? -1)) : null,
      posTriple15: big.filter((c) => c.test65.expTRIPLE != null && c.test65.expTRIPLE > 0).length,
      bigN: big.length,
    };
  }

  const slim = (c) => c && ({
    tf: c.tf, kind: c.kind, family: c.family, mode: c.mode, planR: c.planR,
    train65Win: c.train65.winRate, train65Closed: c.train65.closed,
    test65Closed: c.test65.closed, test65Win: c.test65.winRate, test65ExpTRIPLE: c.test65.expTRIPLE,
    test50Closed: c.test50.closed, test50Win: c.test50.winRate, test50ExpTRIPLE: c.test50.expTRIPLE,
    wfClosed: c.wfPooled.closed, wfWin: c.wfPooled.winRate, wfWinTriple: c.wfPooled.winRateTriple, wfExpTRIPLE: c.wfPooled.expTRIPLE, wfExpBASE: c.wfPooled.expBASE,
    wfFolds: c.wfFolds.map((f) => ({ win: f.winRate, n: f.closed, expTRIPLE: f.expTRIPLE })),
    split65At: c.split65At,
  });

  const payload = {
    tool: 'tools/eyeofra-huntbtccombo.js', generatedAt: new Date().toISOString(),
    liveDeploymentAllowed: false,
    method: 'BTC COMBINED hunt: Eye core families (12 patterns, harmonics/divergence/sweep/FVG, advanced ICT/Wyckoff/geometric/divergence/climax, advanced2 VWAP/CVD/Ichimoku/squeeze/Donchian, consensus2/3) x trimmed modes incl confDaily (completed-daily EMA50 agreement) x plans full0.5R/full1R/bankLock1R_h60/bankLock1R_h240/wideBank_h60, on BTCUSDT 15m/1H/4H/1D Binance WITH volume (2017->now, 15m=327667 bars). Validations: frozen 65/35 + 50/50 + 4-era WF pooled, purge 50. Perfect = WF-pooled 100% gross; winRateTriple tracked. Sequential desk: train50-selected perfect edges traded one-at-a-time on unseen test50. Candidates tested = ' + all.length + '. Gate unchanged.',
    candidatesTested: all.length, symbol: SYMBOL, timeframes: TFS,
    datasets: perTf.map((s) => ({ tf: s.tf, bars: s.bars, from: s.from, to: s.to, patEvents: s.patEvents, newEvents: s.newEvents, advEvents: s.advEvents, adv2Events: s.adv2Events, cons2: s.cons2, cons3: s.cons3 })),
    championWF: slim(championWF), championWFMinN: championWF ? championWFMinN : null,
    championPerfect: slim(championPerfect),
    perfectWF: perfectWF.slice(0, 50).map(slim),
    perfectTripleWF: perfectTripleWF.slice(0, 50).map(slim),
    championPerfectTriple: slim(championPerfectTriple),
    sequentialDesk,
    club65: club65.slice(0, 50).map(slim), club50: club50.map(slim),
    wfLeaderboardTop20: wfLeader.slice(0, 20).map(slim),
    top25: top25.map(slim), famSummary,
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const tag = (c) => c ? `${c.kind} · ${c.mode} · ${c.planR} · ${c.tf}` : '—';
  const L = [];
  L.push('# Eye of Ra - BTC COMBINED Strongest Hunt (Eye core + 15m + bank/wide exits + daily mode + sequential desk)');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** Gate unchanged.');
  L.push('- BTCUSDT with volume: ' + perTf.map((s) => s.tf + ' (' + s.bars.toLocaleString() + ' bars)').join(' + ') + ', 2017-2026. **' + all.length + ' combos**, frozen 65/35 + 50/50 + 4-era WF verified. Eye detectors remain the core; app lessons enter only as daily-trend filter + bank/wide exits + sequential desk.');
  L.push('- ⚠️ Every % carries its n. Perfect means zero losses *pooled across eras* — check the n before believing it.');
  L.push('');
  L.push('## 🔥 DEEPEST PERFECT RECORD — walk-forward pooled, zero losses');
  L.push('');
  if (championPerfect) {
    const c = championPerfect;
    L.push(`**${SYMBOL} ${c.tf} — ${tag(c)}** (${c.family})`);
    L.push('');
    L.push(`- WF pooled: **${c.wfPooled.closed}/${c.wfPooled.closed} wins (100.00%), zero losses**, exp TRIPLE ${fx(c.wfPooled.expTRIPLE)}R`);
    L.push(`- Era by era: ${c.wfFolds.map((f, i) => `Era${i + 1} ${pct(f.winRate)} (n=${f.closed})`).join(' · ')}`);
    L.push(`- Frozen tests: 65/35 test ${pct(c.test65.winRate)} (n=${c.test65.closed}) · 50/50 deep test ${pct(c.test50.winRate)} (n=${c.test50.closed})`);
    if (c.wfPooled.closed >= 20) L.push('- 🔥 **Verified no-loss profile at real depth (>=20 pooled).**');
    else L.push(`- Perfect, sample n=${c.wfPooled.closed} pooled — strongest candidate, still growing toward proof at >=20.`);
  } else {
    L.push('No perfect pooled record in this advanced hunt. See Top-1 verified below.');
  }
  L.push('');
  L.push('## 🏆 TOP 1 VERIFIED DELTA — walk-forward pooled champion (n>=20, exp TRIPLE > 0)');
  L.push('');
  if (championWF) {
    const c = championWF;
    L.push(`**${SYMBOL} ${c.tf} — ${tag(c)}** (${c.family}) — WF pooled **${pct(c.wfPooled.winRate)} (n=${c.wfPooled.closed})**, exp TRIPLE ${fx(c.wfPooled.expTRIPLE)}R · eras: ${c.wfFolds.map((f, i) => `${pct(f.winRate)} (${f.closed})`).join(' · ')}`);
    if (c.wfPooled.winRate !== 1) L.push('- Honest note: strongest *verified edge* found; pooled record is not literally lossless. The deepest zero-loss record is above.');
  } else L.push('None met the bar.');
  L.push('');
  L.push(`## 🎯 Perfect WF records (≥5 pooled): ${perfectWF.length} · Frozen 65/35 club (≥5): ${club65.length} · Deep-test 50/50 club (≥10): ${club50.length}`);
  L.push('');
  L.push('| # | TF | Kind | Family | Mode | Plan | WF pooled (W/L) | WF n | Exp TRIPLE | Test65 |');
  L.push('|---|----|------|--------|------|------|-----------------|------|------------|--------|');
  perfectWF.slice(0, 30).forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.tf} | ${c.kind} | ${c.family} | ${c.mode} | ${c.planR} | **${c.wfPooled.wins}/${c.wfPooled.losses}** | ${c.wfPooled.closed} | ${fx(c.wfPooled.expTRIPLE)} | ${pct(c.test65.winRate)} (${c.test65.closed}) |`);
  });
  if (!perfectWF.length) L.push('| — | none perfect pooled | | | | | | | | |');
  L.push('');
  L.push('## ✅ Walk-forward leaderboard (pooled n≥20, exp TRIPLE > 0)');
  L.push('');
  L.push('| # | TF | Kind | Family | Mode | Plan | WF win | WF n | WF exp TRIPLE | Eras (win/n) |');
  L.push('|---|----|------|--------|------|------|--------|------|---------------|-------------|');
  wfLeader.slice(0, 20).forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.tf} | ${c.kind} | ${c.family} | ${c.mode} | ${c.planR} | **${pct(c.wfPooled.winRate)}** | ${c.wfPooled.closed} | ${fx(c.wfPooled.expTRIPLE)} | ${c.wfFolds.map((f) => `${pct(f.winRate)} (${f.closed})`).join(' · ')} |`);
  });
  if (!wfLeader.length) L.push('| — | none | | | | | | | | |');
  L.push('');
  L.push('## Family scoreboard');
  L.push('');
  L.push('| Family | Combos | Perfect WF | Club 65/35 | Club 50/50 | Best test65 (≥15) | Positive triple |');
  L.push('|--------|--------|------------|------------|------------|-------------------|-----------------|');
  for (const [fam, m] of Object.entries(famSummary)) {
    L.push(`| ${fam} | ${m.combos} | ${m.perfectWF} | ${m.club65} | ${m.club50} | ${m.bestTest65Win15 == null ? '—' : pct(m.bestTest65Win15)} | ${m.posTriple15}/${m.bigN} |`);
  }
  L.push('');
  L.push('');
  L.push('## Sequential verified-edge desk (selected on train50 only, traded one-at-a-time, no overlap)');
  L.push('');
  L.push('- Edges selected: ' + sequentialDesk.edges + ' (train50 100% gross win, min train n=' + sequentialDesk.minTrain50Closed + ', train exp TRIPLE > 0). Candidates ' + sequentialDesk.candidatesTotal + ', accepted sequential ' + sequentialDesk.acceptedTotal + ', skipped overlap ' + sequentialDesk.skippedOverlap + '.');
  L.push('- Unseen test50 desk: n=' + sequentialDesk.test50Unseen.closed + ', win after triple cost ' + pct(sequentialDesk.test50Unseen.winRateTriple) + ' (' + sequentialDesk.test50Unseen.winTriple + '/' + sequentialDesk.test50Unseen.closed + '), exp TRIPLE ' + fx(sequentialDesk.test50Unseen.expTRIPLE) + 'R. Train50 in-sample desk: n=' + sequentialDesk.train50InSample.closed + ', win after triple cost ' + pct(sequentialDesk.train50InSample.winRateTriple) + ', exp TRIPLE ' + fx(sequentialDesk.train50InSample.expTRIPLE) + 'R.');
  L.push('- Perfect AFTER triple cost (WF pooled, expTRIPLE>0): ' + perfectTripleWF.length + ' combos at >=5; deepest ' + (championPerfectTriple ? championPerfectTriple.tf + ' ' + tag(championPerfectTriple) + ' n=' + championPerfectTriple.wfPooled.closed : 'none') + '.');
  L.push('## Top 25 by frozen-test win rate (≥15 test trades)');
  L.push('');
  L.push('| TF | Kind | Family | Mode | Plan | Train win (n) | Test win | Test n | Exp TRIPLE | WF pooled |');
  L.push('|----|------|--------|------|------|---------------|----------|--------|------------|-----------|');
  top25.forEach((c) => {
    L.push(`| ${c.tf} | ${c.kind} | ${c.family} | ${c.mode} | ${c.planR} | ${pct(c.train65.winRate)} (${c.train65.closed}) | ${pct(c.test65.winRate)} | ${c.test65.closed} | ${fx(c.test65.expTRIPLE)} | ${pct(c.wfPooled.winRate)} (${c.wfPooled.closed}) |`);
  });
  L.push('');
  L.push(`_Runtime ${Math.round((Date.now() - t0) / 1000)}s · generated by \`tools/eyeofra-huntbtccombo.js\` (detectors: src/lib/eyeofra/advanced.js, data: tools/eyeofra-fetchbtcvol.js) · research only._`);
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`\nBTC COMBO HUNT DONE: candidates=${all.length} perfectWF=${perfectWF.length} club65=${club65.length} club50=${club50.length}`);
  if (championPerfect) console.log(`PERFECT-DEEPEST ${championPerfect.tf} ${championPerfect.kind} ${championPerfect.mode} ${championPerfect.planR} wfN=${championPerfect.wfPooled.closed} expTRIPLE=${fx(championPerfect.wfPooled.expTRIPLE)}`);
  if (championWF) console.log(`TOP1-WF ${championWF.tf} ${championWF.kind} ${championWF.mode} ${championWF.planR} wfWin=${pct(championWF.wfPooled.winRate)} wfN=${championWF.wfPooled.closed} wfExpTRIPLE=${fx(championWF.wfPooled.expTRIPLE)}`);
  if (championPerfectTriple) console.log('PERFECT-TRIPLE-DEEPEST ' + championPerfectTriple.tf + ' ' + championPerfectTriple.kind + ' ' + championPerfectTriple.mode + ' ' + championPerfectTriple.planR + ' wfN=' + championPerfectTriple.wfPooled.closed + ' expTRIPLE=' + fx(championPerfectTriple.wfPooled.expTRIPLE));
  console.log('DESK-TEST50 n=' + sequentialDesk.test50Unseen.closed + ' winTriple=' + pct(sequentialDesk.test50Unseen.winRateTriple) + ' expTRIPLE=' + fx(sequentialDesk.test50Unseen.expTRIPLE) + ' edges=' + sequentialDesk.edges + ' accepted=' + sequentialDesk.acceptedTotal);
  console.log(`wrote ${OUT_MD}\nwrote ${OUT_JSON}`);
}

function equivTest() {
  const ds = loadDatasets();
  let checked = 0, wins = 0, losses = 0, opens = 0;
  for (const tf of ['4H', '1D']) {
    const bars = ds[tf];
    const atrArr = Core.atr(bars, 14);
    for (let i = 100; i < bars.length - 70; i += 997) {
      for (const sideWord of ['buy', 'sell']) {
        for (const targetR of [0.5, 1]) {
          const slow = Evaluator.structuralPlan(bars, i, sideWord, { lookback: 5, stopBufferATR: 0.12, targetRs: [targetR] });
          const fast = fastPlan(bars, i, sideWord, atrArr[i], targetR);
          if (!slow && !fast) continue;
          if (!slow || !fast) throw new Error('plan null mismatch ' + tf + ' ' + i);
          if (Math.abs(slow.entry - fast.entry) > 1e-12 || Math.abs(slow.stop - fast.stop) > 1e-9 || Math.abs(slow.targets[0] - fast.target) > 1e-9) throw new Error('plan mismatch ' + tf + ' ' + i + ' ' + sideWord);
          const record = Ledger.confirm({ instrument: SYMBOL, observedAt: bars[i].t, decisionAt: bars[i].t, evidence: { ruleId: 'EQUIV' }, plan: { ...slow, timeframe: tf } });
          const rep = Replay.replay(record, bars.slice(i + 1, i + 67), { startIndex: 0, maxBars: 60 });
          const fo = fastOutcome(bars, i, fast.side, fast.stop, fast.target, 60);
          const slowGross = rep.outcome === 'WIN' ? record.plan.rewardR[record.plan.targets.length - 1] : rep.outcome === 'LOSS' ? -1 : null;
          const fastGross = fo.outcome === 'WIN' ? targetR : fo.outcome === 'LOSS' ? -1 : null;
          if (rep.outcome !== fo.outcome) throw new Error('outcome mismatch ' + tf + ' ' + i + ' ' + sideWord + ' ' + targetR + ' slow=' + rep.outcome + ' fast=' + fo.outcome);
          if (slowGross !== fastGross) throw new Error('gross mismatch ' + tf + ' ' + i);
          checked++; if (fo.outcome === 'WIN') wins++; else if (fo.outcome === 'LOSS') losses++; else opens++;
        }
      }
    }
  }
  console.log('EQUIVTEST PASS checked=' + checked + ' win=' + wins + ' loss=' + losses + ' open=' + opens);
}
if (process.argv.includes('--equivtest')) equivTest(); else main();
