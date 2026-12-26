'use strict';
/* SENTINEL PRIME · EYE OF RA — candle-by-candle backtester (research only).
   Mode 1 (default, patterns): EVERY bar is judged as it closes. Named patterns
   (lib/eyeofra/patterns) are traded raw and with one-per-family confluence
   (trend EMA/ADX-DI + momentum RSI/MACD counted once + Bollinger %B location).
   Mode 2 (--candidate=<id>): sequential every-bar replay of a hunt100 candidate
   (no checkpoint sampling) using the exact hunt decide() + Ledger/Replay/Costs.
   Plans are sealed (Ledger.confirm) and replayed candle-by-candle, stop-first.
   Trades may overlap (independent-signal research accounting, declared on the sheet);
   full-history sequential results are IN-SAMPLE — frozen-split proof stays in hunt100. */
const fs = require('fs');
const path = require('path');
const Hunt = require('./eyeofra-hunt100');
const Core = require('../src/lib/eyeofra/core');
const Features = require('../src/lib/eyeofra/features');
const Structure = require('../src/lib/eyeofra/structure');
const Zones = require('../src/lib/eyeofra/zones');
const Ledger = require('../src/lib/eyeofra/ledger');
const Replay = require('../src/lib/eyeofra/replay');
const Costs = require('../src/lib/eyeofra/execution-cost');
const Evaluator = require('../src/lib/eyeofra/candidate-evaluator');
const Ind = require('../src/lib/eyeofra/indicators');
const Patterns = require('../src/lib/eyeofra/patterns');

const TOOLS = __dirname;
const REPORT = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-hunt100-report.json'), 'utf8'));
const OUT_JSON = path.join(TOOLS, 'eyeofra-backtest-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-backtest.md');
const DEMO_COST = Hunt.DEMO_COST;
const fx = (x, d = 4) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(d));

function replayTrade(bars, i, sideWord, symbol, tf, atrAtI, maxBars) {
  if (i + 1 >= bars.length) return null;
  const plan0 = Evaluator.structuralPlan(bars, i, sideWord, { lookback: 5, stopBufferATR: 0.12, targetRs: [1] });
  if (!plan0) return null;
  const record = Ledger.confirm({
    instrument: symbol, observedAt: bars[i].t, decisionAt: bars[i].t,
    evidence: { ruleId: 'EYE_OF_RA_BACKTEST' },
    plan: { ...plan0, timeframe: tf },
  });
  const rep = Replay.replay(record, bars.slice(i + 1), { startIndex: 0, maxBars });
  let grossR = null;
  if (rep.outcome === 'WIN') grossR = record.plan.rewardR[record.plan.targets.length - 1];
  else if (rep.outcome === 'LOSS') grossR = -1;
  const net = {};
  if (grossR !== null) for (const c of Costs.stress(record.plan, { atr: atrAtI, assumption: DEMO_COST })) net[c.condition] = grossR - c.costR;
  return { outcome: rep.outcome, grossR, net };
}

function emptyAgg(pattern, mode) {
  return { pattern, mode, signals: 0, closed: 0, wins: 0, losses: 0, open: 0, skips: 0, sumBASE: 0, sumTRIPLE: 0 };
}
function addTrade(agg, trade) {
  agg.signals++;
  if (!trade) { agg.skips++; return; }
  if (trade.outcome === 'WIN') agg.wins++;
  else if (trade.outcome === 'LOSS') agg.losses++;
  else if (trade.outcome === 'OPEN') agg.open++;
  if (trade.grossR !== null) {
    agg.closed++;
    agg.sumBASE += trade.net.BASE || 0;
    agg.sumTRIPLE += trade.net.TRIPLE || 0;
  }
}
const finishAgg = (a) => ({
  ...a,
  winRate: a.closed ? +(a.wins / a.closed).toFixed(4) : null,
  expBASE: a.closed ? +(a.sumBASE / a.closed).toFixed(4) : null,
  expTRIPLE: a.closed ? +(a.sumTRIPLE / a.closed).toFixed(4) : null,
});

function runPatterns(symbol) {
  const ds = REPORT.datasets.find((d) => d.symbol === symbol);
  if (!ds) throw new Error('symbol not in arsenal: ' + symbol);
  const { symbol: sym, tf, bars } = Hunt.loadDataset(ds.file);
  const atrArr = Core.atr(bars, 14);
  const closes = Ind.closesOf(bars);
  const mac = Ind.macd(bars);
  const bb = Ind.bollinger(bars, 20, 2);
  const adxObj = Ind.adx(bars, 14);
  const ind = {
    closes, emaSlow: Core.ema(closes, 50), rsi: Ind.rsi(bars, 14),
    macdHist: mac.hist, pctb: bb.pctb, adx: adxObj.adx, plusDI: adxObj.plusDI, minusDI: adxObj.minusDI,
  };
  const dets = Patterns.detectAll(bars);
  const aggs = new Map();
  const get = (pattern, mode) => {
    const k = pattern + '|' + mode;
    if (!aggs.has(k)) aggs.set(k, emptyAgg(pattern, mode));
    return aggs.get(k);
  };
  for (const det of dets) {
    const trade = replayTrade(bars, det.index, det.side > 0 ? 'buy' : 'sell', sym, tf, atrArr[det.index], 60);
    addTrade(get(det.pattern, 'raw'), trade);
    const conf = Ind.confluenceAt(ind, det.index, det.side);
    if (conf.pass) addTrade(get(det.pattern, 'conf'), trade);
  }
  const results = [...aggs.values()].map(finishAgg).sort((a, b) => (b.expTRIPLE ?? -9) - (a.expTRIPLE ?? -9));
  console.log(`[backtest] ${sym} [${tf}] bars=${bars.length} signals=${dets.length} pattern-modes=${results.length}`);
  for (const r of results.slice(0, 4)) console.log(`  ${r.pattern} ${r.mode}: n=${r.closed} win=${r.winRate == null ? '—' : (r.winRate * 100).toFixed(1) + '%'} expTRIPLE=${fx(r.expTRIPLE)}`);
  return {
    symbol: sym, tf, file: ds.file, source: ds.source, bars: bars.length,
    from: new Date(bars[0].t).toISOString().slice(0, 10), to: new Date(bars[bars.length - 1].t).toISOString().slice(0, 10),
    signals: dets.length, results,
  };
}

function buildAllRows(bars) {
  const prepared = Features.prepare(bars);
  const structStates = Structure.analyse(bars);
  const cursor = Zones.createCursor(bars, { structureStates: structStates });
  const rows = new Map();
  for (let i = 0; i < bars.length; i++) {
    const snap = cursor.step(i);
    if (i < 300) continue;
    const dna = Features.contextualDNA(bars, i, prepared);
    if (!dna || !Number.isFinite(dna.atr) || !(dna.atr > 0)) continue;
    rows.set(i, {
      t: bars[i].t, close: bars[i].c, atr: dna.atr,
      trend: Math.sign((structStates[i] && structStates[i].trend) || 0),
      dDem: snap.distanceToDemandATR, dSup: snap.distanceToSupplyATR,
      closeRet: dna.numeric.closeReturnATR,
      acceptHi: dna.events && dna.events.acceptHigh_20 ? 1 : 0,
      acceptLo: dna.events && dna.events.acceptLow_20 ? 1 : 0,
    });
  }
  if (global.gc) global.gc();
  return rows;
}

function runCandidate(cand) {
  const ds = REPORT.datasets.find((d) => d.symbol === cand.symbol);
  const { symbol, tf, bars } = Hunt.loadDataset(ds.file);
  const rows = buildAllRows(bars);
  let finals = 0, wins = 0, losses = 0, open = 0, skips = 0;
  const agg = { BASE: { n: 0, sum: 0 }, DOUBLE: { n: 0, sum: 0 }, TRIPLE: { n: 0, sum: 0 } };
  const idxs = [...rows.keys()].sort((a, b) => a - b);
  for (const i of idxs) {
    const row = rows.get(i);
    const plan = Hunt.decide(row, cand.params);
    if (!plan) continue;
    finals++;
    try {
      const record = Ledger.confirm({
        instrument: symbol, observedAt: row.t, decisionAt: row.t,
        evidence: { ruleId: 'EYE_OF_RA_BACKTEST_CANDIDATE', candidateId: cand.id },
        plan: { ...plan, timeframe: tf },
      });
      const rep = Replay.replay(record, bars.slice(i + 1), { startIndex: 0, maxBars: Hunt.REPLAY_CAP });
      let grossR = null;
      if (rep.outcome === 'WIN') { grossR = record.plan.rewardR[record.plan.targets.length - 1]; wins++; }
      else if (rep.outcome === 'LOSS') { grossR = -1; losses++; }
      else if (rep.outcome === 'OPEN') open++;
      if (grossR !== null) for (const c of Costs.stress(record.plan, { atr: row.atr, assumption: DEMO_COST })) { agg[c.condition].n++; agg[c.condition].sum += grossR - c.costR; }
    } catch (e) { skips++; }
  }
  const closed = wins + losses;
  const exp = {};
  for (const c of ['BASE', 'DOUBLE', 'TRIPLE']) exp[c] = agg[c].n ? +(agg[c].sum / agg[c].n).toFixed(4) : null;
  console.log(`[backtest-candidate] ${cand.id} ${symbol}: every-bar finals=${finals} wins=${wins} losses=${losses} open=${open} skips=${skips} closed=${closed}`);
  return {
    mode: 'candidate-sequential-every-bar', id: cand.id, symbol, tf, file: ds.file,
    bars: bars.length, rowsBuilt: rows.size,
    params: cand.params,
    sequential: { finals, wins, losses, open, skips, closed, winRate: closed ? +(wins / closed).toFixed(4) : null, expectancyNetR: exp },
    reportTrain: cand.train, reportTest: cand.test || null,
  };
}

function main() {
  const candId = (process.argv.find((a) => a.startsWith('--candidate=')) || '').slice(12) || null;
  let payload;
  if (candId) {
    const cand = REPORT.candidates.find((c) => c.id === candId);
    if (!cand) throw new Error('candidate not found in hunt100 report: ' + candId);
    payload = { tool: 'tools/eyeofra-backtest.js', mode: 'candidate', generatedAt: new Date().toISOString(), liveDeploymentAllowed: false, candidate: runCandidate(cand) };
  } else {
    const symArg = (process.argv.find((a) => a.startsWith('--symbols=')) || '').slice(10) || 'USOIL,BTCUSDT';
    const symbols = symArg.split(',').map((s) => s.trim()).filter(Boolean);
    payload = {
      tool: 'tools/eyeofra-backtest.js', mode: 'patterns', generatedAt: new Date().toISOString(), liveDeploymentAllowed: false,
      method: 'every bar judged at close; named patterns raw vs one-per-family confluence (trend EMA50/ADX-DI + momentum RSI/MACD once + Bollinger %B); structural 1R plans sealed in Ledger, replayed stop-first up to 60 bars, BASE/DOUBLE/TRIPLE declared demo costs; overlapping independent signals (declared); full-history sequential = in-sample research, frozen proof remains hunt100.',
      symbols: symbols.map(runPatterns),
    };
  }
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const L = [];
  L.push('# Eye of Ra — Candle-by-Candle Backtest (research only)');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** Full-history sequential results are in-sample research, not frozen proof. Frozen proof remains the hunt100 split; the strict gate audit is in `eyeofra-gate.md`.');
  if (payload.mode === 'patterns') {
    L.push('- Method: every bar judged at its close · patterns raw vs confluence (trend + momentum-once + volatility) · sealed 1R structural plans · replay stop-first ≤60 bars · declared demo costs BASE/DOUBLE/TRIPLE · overlapping signals counted independently (declared).');
    for (const s of payload.symbols) {
      L.push('');
      L.push(`## ${s.symbol} · ${s.tf} — ${s.bars} bars (${s.from} → ${s.to}, ${s.source}) · ${s.signals} pattern signals`);
      L.push('');
      L.push('| Pattern | Mode | Closed | Win% | Exp BASE | Exp TRIPLE | Open | Skip |');
      L.push('|---------|------|--------|------|----------|------------|------|------|');
      for (const r of s.results) {
        L.push(`| ${r.pattern} | ${r.mode} | ${r.closed} | ${r.winRate == null ? '—' : (r.winRate * 100).toFixed(1) + '%'} | ${fx(r.expBASE)} | ${fx(r.expTRIPLE)} | ${r.open} | ${r.skips} |`);
      }
    }
  } else {
    const c = payload.candidate;
    L.push(`## Sequential every-bar replay — \`${c.id}\` ${c.symbol} ${c.tf}`);
    L.push('');
    L.push(`- Params: ${JSON.stringify(c.params)}`);
    L.push(`- Every-bar (no checkpoint sampling, rows=${c.rowsBuilt}): finals ${c.sequential.finals}, closed ${c.sequential.closed}, wins ${c.sequential.wins}, losses ${c.sequential.losses}, open ${c.sequential.open}, skips ${c.sequential.skips}`);
    L.push(`- Win rate ${(c.sequential.winRate == null ? '—' : (c.sequential.winRate * 100).toFixed(1) + '%')} · expectancy BASE ${fx(c.sequential.expectancyNetR.BASE)} / DOUBLE ${fx(c.sequential.expectancyNetR.DOUBLE)} / TRIPLE ${fx(c.sequential.expectancyNetR.TRIPLE)}R`);
    if (c.reportTest) L.push(`- For comparison, frozen hunt100 test: closed ${c.reportTest.closed}, win ${(c.reportTest.winRate * 100).toFixed(1)}%, exp TRIPLE ${fx(c.reportTest.expectancyNetR.TRIPLE)}R (checkpoint-sampled, purged split).`);
    L.push('- Every-bar sequential results trade far more often (overlapping signals) — they measure the rule as a live candle-by-candle hunter would see it, and are in-sample. Do not compare win% directly with the frozen split.');
  }
  L.push('');
  L.push('_Generated by `tools/eyeofra-backtest.js`. Research only._');
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`wrote ${OUT_MD}`);
  console.log(`wrote ${OUT_JSON}`);
}

main();
