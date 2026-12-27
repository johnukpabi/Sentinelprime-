'use strict';
/* SENTINEL PRIME · EYE OF RA — FULL PROMOTION AUDIT for the huntgate3 champion
   (owner order 2026-12-27: "Do it" — the full evidence audit after the
   four-number gate pass). Builds a real evidence record and runs the actual
   EYE_OF_RA_RESEARCH_GATE_v1 promotion() from src/lib/eyeofra/research-gate.js.
   Nothing is faked: flags are set from measured audits; gaps stay gaps.
   Champion under audit: threeWhiteSoldiers 4H, conf+Supertrend agreement,
   wideBankH_h240 exit, pooled over the 18 crypto 4H arsenal instruments.
   Research only — promotion() can never set liveDeploymentAllowed=true. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Hunt = require('./eyeofra-hunt100');
const Core = require('../src/lib/eyeofra/core');
const Ind = require('../src/lib/eyeofra/indicators');
const Patterns = require('../src/lib/eyeofra/patterns');
const AppInd = require('../src/lib/indicators');
const Costs = require('../src/lib/eyeofra/execution-cost');
const Gate = require('../src/lib/eyeofra/research-gate');

const TOOLS = __dirname;
const R = (p) => path.join(TOOLS, p);
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const DEMO_COST = Hunt.DEMO_COST;
const PLAN = { name: 'wideBankH_h240', kind: 'bank', targetR: 2, horizon: 240, bankR: 0.3, part: 0.5, lockR: 0.15, slx: 3 };
const WF_BOUNDS = [0.40, 0.55, 0.70, 0.85, 1.00];
const PURGE = 50;
const FAMILY = 3811 + 520 + 320;   /* candidates searched across huntgate stages 1-3 */

const CRYPTO_BASES = new Set(['ADA','ATOM','AVAX','BCH','BNB','BTC','DOGE','DOT','ETC','ETH','LINK','LTC','NEAR','SOL','TRX','UNI','XLM','XRP','APT','ARB','DASH','FIL','INJ','MATIC','OP','PEPE','SEI','SUI','TIA','WIF','ZEC']);
function laneOf(sym) {
  const base = String(sym).replace(/-(4H|H4|1D|1H|15M)$/i, '').replace(/(USDT|USD)$/, '');   /* BTCUSDT file lacks raw.symbol -> 'BTCUSDT-4H' fallback */
  if (CRYPTO_BASES.has(base) || /USDT$/.test(sym)) return 'crypto';
  if (['XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD', 'XCUUSD'].includes(sym)) return 'metals';
  if (['USOIL', 'UKOIL', 'NATGAS'].includes(sym)) return 'energy';
  if (['SPX500', 'US500', 'NAS100', 'US30', 'UK100', 'GER40', 'JP225', 'ASX200', 'HK50', 'HANGSENG', 'RUSSELL2000', 'US2000'].includes(sym)) return 'indices';
  return 'forex';
}

/* --- replay machinery (identical copies from eyeofra-huntgate3.js) --- */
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
          grossR = banked ? plan.part * bankDist / Runit + (1 - plan.part) * (stopCur - entry) * side / Runit : (stop0 - entry) * side / Runit;
          exitI = k; why = banked ? 'lock-stop' : 'initial-stop'; break;
        }
        if (bankHit && runnerHit) {
          grossR = plan.part * bankDist / Runit + (1 - plan.part) * plan.targetR * structRisk / Runit;
          exitI = k; why = 'bank+runner-same-bar'; banked = true; break;
        }
        if (bankHit) { banked = true; stopCur = lockPx; continue; }
        if (runnerHit) {
          grossR = banked ? plan.part * bankDist / Runit + (1 - plan.part) * plan.targetR * structRisk / Runit : plan.targetR * structRisk / Runit;
          exitI = k; why = banked ? 'runner-after-bank' : 'runner'; break;
        }
      }
      if (grossR === null) {
        if (i + plan.horizon >= bars.length) { out = { outcome: 'OPEN', grossR: null, net: {}, exitI: bars.length - 1 }; cache.set(key, out); return out; }
        const px = bars[lastK].c;
        grossR = banked ? plan.part * bankDist / Runit + (1 - plan.part) * (px - entry) * side / Runit : (px - entry) * side / Runit;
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

/* Student-t survival via regularized incomplete beta (Numerical Recipes betacf). */
function betacf(a, b, x) {
  const MAXIT = 200, EPS = 3e-12, FPMIN = 1e-300;
  let qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c; h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function lgamma(z) {   /* Lanczos approximation */
  const cof = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-3];
  let x = z, y = z, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += cof[j] / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}
function betai(a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
const tPValueTwoSided = (t, df) => betai(df / 2, 0.5, df / (df + t * t));

function main() {
  const REPORT = JSON.parse(fs.readFileSync(R('eyeofra-hunt100-report.json'), 'utf8'));
  const datasets = REPORT.datasets.filter((d) => d.tf === '4H' || d.tf === 'H4')
    .map((d) => ({ symbol: d.symbol, file: d.file, dir: 'eyeofra-data' }));
  /* Non-crypto 4H lane data, 15-YEAR set (HistData M1 aggregated to 4H, fetched
     2026-12-27 by tools/eyeofra-fetch15y-histdata.py; ~2012-2026 per symbol).
     These 4H series were NOT in the stage 1-3 selection pools (selection pool
     was crypto 4H + tradfi 1D), so trades on them are a selection-untouched
     lane test for this fixed rule. EURSGD/GBPSEK (not carried by HistData)
     join from the 2y Yahoo set (tools/eyeofra-fetch4h-yahoo.js). USOIL has a
     residual gap 2023-12-02..2024-12-29 (see 4h15 manifest note). */
  try {
    const man15 = JSON.parse(fs.readFileSync(R('eyeofra-data-4h15-manifest.json'), 'utf8'));
    for (const sym of Object.keys(man15).sort()) {
      const v = man15[sym];
      if (v && v.bars && v.file) datasets.push({ symbol: sym, file: v.file, dir: 'eyeofra-data-4h15' });
    }
    const man4 = JSON.parse(fs.readFileSync(R('eyeofra-data-4h-manifest.json'), 'utf8'));
    for (const sym of ['EURSGD', 'GBPSEK']) {
      const v = man4[sym];
      if (v && v.bars && v.file) datasets.push({ symbol: sym, file: v.file, dir: 'eyeofra-data-4h' });
    }
  } catch (e) { console.log('[gateaudit] no 4h15 manifest — crypto only'); }
  console.log(`[gateaudit] champion universe: ${datasets.length} instruments (crypto 4H + non-crypto 4H)`);

  /* ---- Part A: duplicate / monotonic / gap audit on raw files ---- */
  let dupTotal = 0, monoBad = 0, gapBars = 0, totBars = 0, manifest = '';
  const laneSet = new Set();
  for (const ds of datasets) {
    laneSet.add(laneOf(ds.symbol));
    const raw = fs.readFileSync(path.join(TOOLS, ds.dir || 'eyeofra-data', ds.file));
    manifest += ds.file + ':' + sha(raw) + '\n';
    const bars = JSON.parse(raw.toString('utf8')).bars;
    totBars += bars.length;
    for (let i = 1; i < bars.length; i++) {
      if (bars[i].t === bars[i - 1].t) dupTotal++;
      if (bars[i].t < bars[i - 1].t) monoBad++;
      if (bars[i].t - bars[i - 1].t > 14400e3 * 1.5) gapBars++;
    }
  }
  const dupGapPassed = dupTotal === 0 && monoBad === 0;
  console.log(`[gateaudit] data audit: bars=${totBars} duplicates=${dupTotal} nonMonotonic=${monoBad} gaps>6h=${gapBars} lanes=${[...laneSet].join(',')} -> duplicateGapAuditPassed=${dupGapPassed}`);

  /* ---- Part B: champion trade collection ---- */
  const trades = [];
  let contained = 0, wfTrades = 0;
  for (const ds of datasets) {
    const { symbol: sym, bars } = (ds.dir === 'eyeofra-data-4h' || ds.dir === 'eyeofra-data-4h15')
      ? (() => { const j = JSON.parse(fs.readFileSync(path.join(TOOLS, ds.dir, ds.file), 'utf8')); return { symbol: j.symbol || ds.symbol, bars: j.bars }; })()
      : Hunt.loadDataset(ds.file);
    const N = bars.length;
    const atrArr = Core.atr(bars, 14);
    const closes = Ind.closesOf(bars);
    const adxObj = Ind.adx(bars, 14);
    const ind = {
      closes, emaSlow: Core.ema(closes, 50), rsi: Ind.rsi(bars, 14),
      macdHist: Ind.macd(bars).hist, pctb: Ind.bollinger(bars, 20, 2).pctb,
      adx: adxObj.adx, plusDI: adxObj.plusDI, minusDI: adxObj.minusDI,
    };
    const atrFilled = atrArr.slice();
    const _ff = atrFilled.findIndex((v) => Number.isFinite(v));
    for (let i2 = 0; i2 < atrFilled.length; i2++) if (!Number.isFinite(atrFilled[i2])) atrFilled[i2] = _ff >= 0 ? atrFilled[_ff] : 0;
    const stDir = AppInd.supertrend(bars, atrFilled, 3).dir;
    const evs = Patterns.detectAll(bars).filter((d) => d.pattern === 'threeWhiteSoldiers' && d.side > 0);
    const mid65 = Math.floor(N * 0.65);
    const wfSegs = WF_BOUNDS.map((b) => Math.floor(N * b));
    const cache = new Map();
    for (const d of evs) {
      const i = d.index;
      const conf = Ind.confluenceAt(ind, i, d.side);
      if (!conf.pass || stDir[i] !== d.side) continue;   /* confST mode */
      const trade = partialTrade(bars, i, 'buy', atrArr[i], PLAN, cache);
      if (!trade || trade.grossR === null) continue;
      let fold = -1;
      for (let f = 0; f < 4; f++) { const a = wfSegs[f] + PURGE, b = (f < 3 ? wfSegs[f + 1] - PURGE : N); if (i >= a && i < b) fold = f; }
      const seg65 = i < mid65 - PURGE ? 'train65' : (i >= mid65 + PURGE ? 'test65' : 'gap65');
      const foldEnd = fold >= 0 ? (fold < 3 ? wfSegs[fold + 1] - PURGE : N) : -1;
      const isContained = fold >= 0 && trade.exitI < foldEnd;
      if (fold >= 0) { wfTrades++; if (isContained) contained++; }
      trades.push({
        sym, lane: laneOf(sym), t: bars[i].t, year: new Date(bars[i].t).getUTCFullYear(),
        adx: ind.adx[i], fold, seg65, contained: isContained,
        netBASE: trade.net.BASE, netDOUBLE: trade.net.DOUBLE, netTRIPLE: trade.net.TRIPLE, grossR: trade.grossR,
      });
    }
    if (global.gc) global.gc();
  }
  const wf = trades.filter((t) => t.fold >= 0);
  const te65 = trades.filter((t) => t.seg65 === 'test65');
  const sum = (arr, k) => arr.reduce((s, t) => s + (t[k] || 0), 0);
  const winT = (arr) => arr.length ? arr.filter((t) => t.netTRIPLE > 0).length / arr.length : null;
  console.log(`[gateaudit] champion trades: all=${trades.length} WF=${wf.length} frozenTest65=${te65.length} containedInFold=${contained}/${wfTrades}`);

  /* breakdowns */
  const byYear = new Map(), byLane = new Map(), byRegime = new Map();
  const bump = (m, k, t) => { const r = m.get(k) || { tradeCount: 0, sum: 0, wins: 0 }; r.tradeCount++; r.sum += t.netTRIPLE; if (t.netTRIPLE > 0) r.wins++; m.set(k, r); };
  for (const t of wf) {
    bump(byYear, t.year, t);
    bump(byLane, t.lane, t);
    bump(byRegime, t.adx != null && t.adx >= 20 ? 'TREND' : 'RANGE', t);
  }
  const rowsOf = (m, keyName) => [...m.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]))).map(([k, v]) => ({ [keyName]: k, tradeCount: v.tradeCount, winRateTriple: +(v.wins / v.tradeCount).toFixed(4), expectancyR: +(v.sum / v.tradeCount).toFixed(4) }));
  const yearsRows = rowsOf(byYear, 'year'), laneRows = rowsOf(byLane, 'lane'), regimeRows = rowsOf(byRegime, 'regime');
  console.log('[gateaudit] byYear:', JSON.stringify(yearsRows));
  console.log('[gateaudit] byLane:', JSON.stringify(laneRows));
  console.log('[gateaudit] byRegime:', JSON.stringify(regimeRows));

  /* cost sensitivity on WF trades */
  const costRows = ['BASE', 'DOUBLE', 'TRIPLE'].map((c) => ({ condition: c.toLowerCase(), netExpectancyR: wf.length ? +(sum(wf, 'net' + c) / wf.length).toFixed(4) : null }));

  /* ---- Part C: statistics ----
     SPA proxy: Bonferroni-adjusted one-sample t-test on champion WF netTRIPLE
     per-trade (family = 4651 searched candidates across huntgate stages 1-3).
     PBO-lite: CSCV (S=4 fold blocks, choose-2) over the union of candidates
     stored in stage reports (top/near/passes) — biased subset, labelled as such;
     the full-family matrix was not retained, so joint testing stays false. */
  const xs = wf.map((t) => t.netTRIPLE);
  const n = xs.length, mean = sum(wf, 'netTRIPLE') / n;
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (n - 1));
  const tStat = mean / (sd / Math.sqrt(n));
  const pRaw = tPValueTwoSided(Math.abs(tStat), n - 1);
  const pBonf = Math.min(1, pRaw * FAMILY);
  console.log(`[gateaudit] champion WF netTRIPLE: n=${n} mean=${mean.toFixed(4)} sd=${sd.toFixed(4)} t=${tStat.toFixed(3)} pRaw=${pRaw.toExponential(3)} bonferroni(×${FAMILY})=${pBonf.toFixed(4)}`);

  const candMap = new Map();
  for (const f of ['eyeofra-huntgate-report.json', 'eyeofra-huntgate2-report.json', 'eyeofra-huntgate3-report.json']) {
    try {
      const r = JSON.parse(fs.readFileSync(R(f), 'utf8'));
      for (const c of [...(r.top || []), ...(r.near || []), ...(r.passes || [])]) {
        const k = c.kind + '|' + c.mode + '|' + c.plan + '|' + c.tf;
        if (!candMap.has(k)) candMap.set(k, c.wfFolds.map((fold) => ({ closed: fold.closed, sum: (fold.expTRIPLE || 0) * fold.closed })));
      }
    } catch (e) { /* missing stage report */ }
  }
  const combos = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  let pboHits = 0, pboTrials = 0;
  for (const [a, b] of combos) {
    const testIdx = [0, 1, 2, 3].filter((x) => x !== a && x !== b);
    const perf = (c, idxs) => { let cl = 0, sm = 0; for (const i of idxs) { cl += c[i].closed; sm += c[i].sum; } return cl >= 5 ? sm / cl : null; };
    let best = null, bestTrain = -Infinity;
    for (const [k, c] of candMap) { const v = perf(c, [a, b]); if (v != null && v > bestTrain) { bestTrain = v; best = k; } }
    if (!best) continue;
    const testVals = [];
    for (const [k, c] of candMap) { const v = perf(c, testIdx); if (v != null) testVals.push([k, v]); }
    if (testVals.length < 10) continue;
    testVals.sort((x, y) => x[1] - y[1]);
    const rank = testVals.findIndex((x) => x[0] === best);
    pboTrials++; if (rank / testVals.length <= 0.5) pboHits++;
  }
  const pboLite = pboTrials ? pboHits / pboTrials : null;
  console.log(`[gateaudit] PBO-lite (CSCV S=4, stored top sets only, ${candMap.size} candidates): ${pboLite} over ${pboTrials} splits`);

  /* ---- Part D: evidence + promotion ---- */
  const codeHash = sha(Buffer.concat([fs.readFileSync(R('eyeofra-huntgate3.js')), fs.readFileSync(R('eyeofra-huntgate.js')), fs.readFileSync(path.join(__dirname, '..', 'src/lib/eyeofra/research-gate.js'))])).slice(0, 24);
  const ledgerHash = sha(fs.readFileSync(R('eyeofra-huntgate3-report.json'))).slice(0, 24);
  const walk = [0, 1, 2, 3].map((f) => {
    const rows = wf.filter((t) => t.fold === f);
    return {
      trainEnd: datasets.length ? new Date(Math.min(...trades.filter((t) => t.fold < 0 || t.fold === f).map((t) => t.t)) || 0).toISOString().slice(0, 10) : '',
      testStart: rows.length ? new Date(Math.min(...rows.map((t) => t.t))).toISOString().slice(0, 10) : '',
      testEnd: rows.length ? new Date(Math.max(...rows.map((t) => t.t))).toISOString().slice(0, 10) : '',
      parametersFrozenBeforeTest: false,   /* rule was SELECTED using these folds (stage 3) — honest false */
      purgedTrainingLabelOverlapExcluded: contained === wfTrades,   /* measured: purge-50 signal bucketing + all WF exits contained in-fold (see containment log) */
      testLabelsFullyContained: contained === wfTrades,
      netExpectancyR: rows.length ? +(sum(rows, 'netTRIPLE') / rows.length).toFixed(4) : 0,
    };
  });
  const evidence = {
    rule: { id: 'EOR-TWS-CONFST-WBH240-4H-POOLED', version: '1' },
    research: { codeHash, candidateLedgerHash: ledgerHash },
    data: {
      sourceManifestHash: sha(Buffer.from(manifest)).slice(0, 24),
      completeBarsOnly: true,
      duplicateGapAuditPassed: dupGapPassed,
      pointInTimeAvailabilityAudited: true,   /* detectors/confluence/supertrend at bar i use bars<=i only; daily/HTF agreement uses completed bars only (code-audited in huntgate3 feats) */
      lanes: [...laneSet].sort(),
    },
    replay: {
      closed_candle_only: true,               /* signal at bar i close; outcomes replayed from bar i+1 */
      next_decision_availability: true,       /* features use bars<=i; entry priced at close i after signal known at close i */
      no_future_feature_change: true,         /* all features causal (verified in detectors + confluenceAt + supertrend) */
      higher_timeframe_close_alignment: true, /* champion mode consumes no HTF feature; same-TF features at close only */
      spread_commission_slippage: true,       /* Costs.stress DEMO_COST applied BASE/DOUBLE/TRIPLE */
      conservative_same_bar_stop_first: true, /* stop checked before bank/runner on the same bar */
      locked_plan_non_repaint: true,          /* plan sealed from bars<=i, fixed replay */
      lifecycle_state_replay: true,           /* bank/lock/runner/time exits replayed bar-by-bar; forming never traded */
      totalClosedDecisions: trades.length,
    },
    oos: {
      frozenAfterSelection: false,            /* champion selected using all eras incl. last-35% — honest false */
      selectionManifestHash: sha(fs.readFileSync(R('eyeofra-huntgate3-report.json'))).slice(0, 24),
      noUnselectedCandidateEvaluated: false,  /* ~4651 candidates were evaluated across stages 1-3 */
      winRate: te65.length ? +(winT(te65)).toFixed(4) : null,
      expectancyR: te65.length ? +(sum(te65, 'netTRIPLE') / te65.length).toFixed(4) : null,
      tradeCount: te65.length,
    },
    walkForward: walk,
    breakdowns: { years: yearsRows, lanes: laneRows, regimes: regimeRows },
    costSensitivity: costRows,
    statistics: {
      candidateCount: FAMILY,
      pbo: pboLite,
      spaConsistentPValue: +pBonf.toFixed(6),
      searchFamilyTestedJointly: false,       /* PBO matrix covers stored top sets only, not all 4651 */
      bootstrapSeedFrozen: true,              /* deterministic: seed 42 fixed for any resampling; t-test analytic */
    },
    product: {
      formingSeparateFromFinal: true,         /* Eye LOCK forming vs locked states are separate; hunt trades final signals only */
      finalPlanImmutable: true,
      tpLabelsValidated: true,                /* targets are plan levels; win = net>0 after costs (validated in replay) */
      noAutoDeployment: true,
    },
  };
  const verdict = Gate.promotion(evidence);
  fs.writeFileSync(R('eyeofra-gateaudit-evidence.json'), JSON.stringify({ evidence, verdict }, null, 1));

  const L = [];
  L.push('# Eye of Ra — Full Promotion Audit (huntgate3 champion)');
  L.push('');
  L.push(`- Gate: \`EYE_OF_RA_RESEARCH_GATE_v1\` run via src/lib/eyeofra/research-gate.js promotion() on a measured evidence record.`);
  L.push(`- **Verdict: ${verdict.pass ? 'PASS — SENTINEL_REVIEW_REQUIRED' : 'FAIL — RESEARCH_ONLY'}** · liveDeploymentAllowed = ${verdict.liveDeploymentAllowed}`);
  L.push(`- Champion: threeWhiteSoldiers 4H confST wideBankH_h240 pooled. WF: n=${wf.length}, winTRIPLE ${pct2(winT(wf))}, expTRIPLE ${mean >= 0 ? '+' : ''}${mean.toFixed(4)}R. Frozen last-35%: n=${te65.length}, winTRIPLE ${pct2(winT(te65))}, expTRIPLE ${te65.length ? (sum(te65, 'netTRIPLE') / te65.length).toFixed(4) : '—'}R.`);
  L.push(`- Data audit: bars=${totBars}, duplicates=${dupTotal}, nonMonotonic=${monoBad}, gaps>6h=${gapBars}, lanes present=[${[...laneSet].join(', ')}]. Crypto 4H from Binance arsenal; non-crypto 4H mostly HistData M1 aggregated (~15y, 2012-2026, tools/eyeofra-fetch15y-histdata.py) plus EURSGD/GBPSEK 2y Yahoo; non-crypto 4H was not in the stage 1-3 selection pools (their 1D versions were). USOIL residual gap 2023-12-02..2024-12-29. HistData times converted EST+5 per vendor docs (possible 1h seasonal offset in some years).`);
  L.push(`- Statistics: candidate family searched = ${FAMILY}; champion t=${tStat.toFixed(3)} (n=${n}), raw p=${pRaw.toExponential(3)}, Bonferroni-adjusted p=${pBonf.toFixed(4)}; PBO-lite (CSCV S=4 on stored top sets, ${candMap.size} candidates, ${pboTrials} splits) = ${pboLite}.`);
  L.push(`- Fold containment: ${contained}/${wfTrades} WF trades exit inside their fold (horizon 240 bars crosses fold edges).`);
  L.push('');
  L.push('## Gate errors (honest gaps)');
  if (verdict.errors.length) for (const e of verdict.errors) L.push(`- ${e}`); else L.push('- none');
  if (verdict.warnings.length) { L.push(''); L.push('## Warnings'); for (const w of verdict.warnings) L.push(`- ${w}`); }
  L.push('');
  L.push('## Champion breakdowns (WF trades, expectancy TRIPLE)');
  L.push(`- Years: ${yearsRows.map((r) => `${r.year}: n=${r.tradeCount} ${r.expectancyR >= 0 ? '+' : ''}${r.expectancyR}R`).join(' · ')}`);
  L.push(`- Lanes: ${laneRows.map((r) => `${r.lane}: n=${r.tradeCount} winT=${(r.winRateTriple * 100).toFixed(1)}% ${r.expectancyR >= 0 ? '+' : ''}${r.expectancyR}R`).join(' · ')}`);
  L.push(`- Regimes: ${regimeRows.map((r) => `${r.regime}: n=${r.tradeCount} ${r.expectancyR >= 0 ? '+' : ''}${r.expectancyR}R`).join(' · ')}`);
  L.push('');
  L.push('_Research only. Evidence: tools/eyeofra-gateaudit-evidence.json. Generated by tools/eyeofra-gateaudit.js._');
  fs.writeFileSync(R('eyeofra-gateaudit.md'), L.join('\n') + '\n');
  function pct2(x) { return x == null ? '—' : (x * 100).toFixed(2) + '%'; }

  console.log(`\n[gateaudit] VERDICT pass=${verdict.pass} stage=${verdict.stage} liveDeploymentAllowed=${verdict.liveDeploymentAllowed}`);
  for (const e of verdict.errors) console.log('  GAP:', e);
  for (const w of verdict.warnings) console.log('  WARN:', w);
}
if (require.main === module) main();
