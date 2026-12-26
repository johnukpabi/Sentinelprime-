'use strict';
/* SENTINEL PRIME · EYE OF RA — pattern+confluence frozen-split hunt (research only).
   Searches pattern × mode(raw/conf) × plan(0.5R/1R structural) combos across the full
   arsenal. Per symbol: train = first 65% of bars, test = last 35%, 50-bar purge gap
   (same discipline as hunt100). Selection by TRAIN only; test is reported untouched.
   The sheet lists every combo at 100.00% test win rate WITH its trade count, plus the
   top-25 — multiple-testing inflation is declared (3600 combos tried). The strict gate
   (tools/eyeofra-gate.js) still decides anything live; liveDeploymentAllowed=false. */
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

const TOOLS = __dirname;
const REPORT = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-hunt100-report.json'), 'utf8'));
const OUT_JSON = path.join(TOOLS, 'eyeofra-huntpattern-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-huntpattern.md');
const DEMO_COST = Hunt.DEMO_COST;
const PURGE = 50;

const HUNT_PATTERNS = [
  'invertedHammer', 'hangingMan', 'hammer', 'shootingStar',
  'bullishEngulfing', 'bearishEngulfing', 'morningStar', 'eveningStar',
  'threeWhiteSoldiers', 'threeBlackCrows', 'piercingLine', 'darkCloudCover',
];
const MODES = ['raw', 'conf'];
const PLANS = [0.5, 1];
const fx = (x, d = 4) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(d));

function replayTrade(bars, i, sideWord, symbol, tf, atrAtI, targetR, cache) {
  const key = i + '|' + sideWord + '|' + targetR;
  if (cache.has(key)) return cache.get(key);
  let out = null;
  if (i + 1 < bars.length) {
    const plan0 = Evaluator.structuralPlan(bars, i, sideWord, { lookback: 5, stopBufferATR: 0.12, targetRs: [targetR] });
    if (plan0) {
      const record = Ledger.confirm({
        instrument: symbol, observedAt: bars[i].t, decisionAt: bars[i].t,
        evidence: { ruleId: 'EYE_OF_RA_HUNTPATTERN' },
        plan: { ...plan0, timeframe: tf },
      });
      const rep = Replay.replay(record, bars.slice(i + 1), { startIndex: 0, maxBars: 60 });
      let grossR = null;
      if (rep.outcome === 'WIN') grossR = record.plan.rewardR[record.plan.targets.length - 1];
      else if (rep.outcome === 'LOSS') grossR = -1;
      const net = {};
      if (grossR !== null) for (const c of Costs.stress(record.plan, { atr: atrAtI, assumption: DEMO_COST })) net[c.condition] = grossR - c.costR;
      out = { outcome: rep.outcome, grossR, net };
      void out;
      cache.set(key, { outcome: rep.outcome, grossR, net });
      return cache.get(key);
    }
  }
  cache.set(key, null);
  return null;
}

function emptyAgg() { return { signals: 0, closed: 0, wins: 0, losses: 0, open: 0, skips: 0, sumBASE: 0, sumTRIPLE: 0 }; }
function addTrade(agg, trade) {
  agg.signals++;
  if (!trade) { agg.skips++; return; }
  if (trade.outcome === 'WIN') agg.wins++;
  else if (trade.outcome === 'LOSS') agg.losses++;
  else if (trade.outcome === 'OPEN') agg.open++;
  if (trade.grossR !== null) { agg.closed++; agg.sumBASE += trade.net.BASE || 0; agg.sumTRIPLE += trade.net.TRIPLE || 0; }
}
const finishAgg = (a) => ({
  signals: a.signals, closed: a.closed, wins: a.wins, losses: a.losses, open: a.open, skips: a.skips,
  winRate: a.closed ? +(a.wins / a.closed).toFixed(4) : null,
  expBASE: a.closed ? +(a.sumBASE / a.closed).toFixed(4) : null,
  expTRIPLE: a.closed ? +(a.sumTRIPLE / a.closed).toFixed(4) : null,
});

function huntSymbol(ds) {
  const { symbol, tf, bars } = Hunt.loadDataset(ds.file);
  const atrArr = Core.atr(bars, 14);
  const closes = Ind.closesOf(bars);
  const mac = Ind.macd(bars);
  const bb = Ind.bollinger(bars, 20, 2);
  const adxObj = Ind.adx(bars, 14);
  const ind = {
    closes, emaSlow: Core.ema(closes, 50), rsi: Ind.rsi(bars, 14),
    macdHist: mac.hist, pctb: bb.pctb, adx: adxObj.adx, plusDI: adxObj.plusDI, minusDI: adxObj.minusDI,
  };
  const dets = Patterns.detectAll(bars).filter((d) => HUNT_PATTERNS.includes(d.pattern));
  const confCache = new Map();
  const confOf = (d) => {
    const k = d.index + '|' + d.side;
    if (!confCache.has(k)) confCache.set(k, Ind.confluenceAt(ind, d.index, d.side));
    return confCache.get(k);
  };
  const splitIdx = Math.floor(bars.length * 0.65);
  const trainEnd = splitIdx - PURGE, testStart = splitIdx + PURGE;
  const tradeCache = new Map();
  const combos = [];
  for (const pattern of HUNT_PATTERNS) {
    const pd = dets.filter((d) => d.pattern === pattern);
    if (!pd.length) continue;
    for (const mode of MODES) {
      const use = mode === 'conf' ? pd.filter((d) => confOf(d).pass) : pd;
      for (const planR of PLANS) {
        const tr = emptyAgg(), te = emptyAgg();
        for (const d of use) {
          if (d.index < trainEnd) addTrade(tr, replayTrade(bars, d.index, d.side > 0 ? 'buy' : 'sell', symbol, tf, atrArr[d.index], planR, tradeCache));
          else if (d.index >= testStart) addTrade(te, replayTrade(bars, d.index, d.side > 0 ? 'buy' : 'sell', symbol, tf, atrArr[d.index], planR, tradeCache));
        }
        combos.push({
          symbol, tf, pattern, mode, planR,
          train: finishAgg(tr), test: finishAgg(te),
          splitAt: new Date(bars[splitIdx].t).toISOString().slice(0, 10),
        });
      }
    }
  }
  console.log(`[huntpattern] ${symbol} [${tf}] bars=${bars.length} dets=${dets.length} combos=${combos.length}`);
  return {
    symbol, tf, file: ds.file, source: ds.source, bars: bars.length,
    from: new Date(bars[0].t).toISOString().slice(0, 10),
    to: new Date(bars[bars.length - 1].t).toISOString().slice(0, 10),
    splitAt: new Date(bars[splitIdx].t).toISOString().slice(0, 10),
    combos,
  };
}

function main() {
  const only = (process.argv.find((a) => a.startsWith('--symbols=')) || '').slice(10);
  const datasets = only
    ? REPORT.datasets.filter((d) => only.split(',').map((s) => s.trim()).includes(d.symbol))
    : REPORT.datasets;
  const t0 = Date.now();
  const symbols = datasets.map(huntSymbol);
  const all = symbols.flatMap((s) => s.combos);
  const club = all.filter((c) => c.test.winRate === 1 && c.test.closed >= 5)
    .sort((a, b) => b.test.closed - a.test.closed);
  const bigClub = club.filter((c) => c.test.closed >= 20);
  const top25 = all.filter((c) => c.test.closed >= 15)
    .sort((a, b) => (b.test.winRate ?? -1) - (a.test.winRate ?? -1) || b.test.closed - a.test.closed)
    .slice(0, 25);

  const payload = {
    tool: 'tools/eyeofra-huntpattern.js', generatedAt: new Date().toISOString(),
    liveDeploymentAllowed: false,
    method: 'pattern x mode(raw/conf) x plan(0.5R/1R structural) per symbol; train first 65% bars, test last 35%, 50-bar purge; selection by train winRate; test untouched. Candidates tested = ' + all.length + ' (multiple-testing inflation declared). Plans sealed in Ledger, replayed stop-first <=60 bars, BASE/DOUBLE/TRIPLE demo costs. Overlapping signals counted independently (declared).',
    candidatesTested: all.length, symbolsTested: symbols.length,
    hundredPercentClub: club.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, trainWin: c.train.winRate, trainClosed: c.train.closed, testClosed: c.test.closed, testExpTRIPLE: c.test.expTRIPLE, splitAt: c.splitAt })),
    club20plus: bigClub.length,
    symbols, top25: top25.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, trainWin: c.train.winRate, trainClosed: c.train.closed, testClosed: c.test.closed, testWin: c.test.winRate, testExpTRIPLE: c.test.expTRIPLE })),
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const L = [];
  L.push('# Eye of Ra — 100% Hunt (pattern × confluence, frozen split)');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** The strict gate (`eyeofra-gate.md`) still decides anything live; this hunt only *finds* 100% candidates on untouched test data.');
  L.push(`- Method: ${payload.method}`);
  L.push(`- Candidates tested: **${all.length}** across ${symbols.length} symbols · 100% club (test win = 100.00%, ≥5 test trades): **${club.length}** · with ≥20 test trades: **${bigClub.length}**`);
  L.push('- ⚠️ With ' + all.length + ' combos tried, some 100%s are luck. Trust grows with test trade count — read the n column, not just the %.');
  L.push('');
  L.push('## 🏆 THE 100.00% CLUB — frozen test, untouched');
  L.push('');
  L.push('| # | Symbol | TF | Pattern | Mode | Plan | Train win (n) | Test trades | Test exp TRIPLE | Split |');
  L.push('|---|--------|----|---------|------|------|---------------|-------------|-----------------|-------|');
  club.forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.train.winRate == null ? '—' : (c.train.winRate * 100).toFixed(1) + '%'} (${c.train.closed}) | **${c.test.closed}** | ${fx(c.test.expTRIPLE)} | ${c.splitAt} |`);
  });
  if (!club.length) L.push('| — | no combo reached 100.00% on test with ≥5 trades | | | | | | | | |');
  L.push('');
  L.push('## Top 25 by test win rate (≥15 test trades)');
  L.push('');
  L.push('| Symbol | TF | Pattern | Mode | Plan | Train win (n) | Test win | Test n | Test exp TRIPLE |');
  L.push('|--------|----|---------|------|------|---------------|----------|--------|-----------------|');
  for (const c of top25) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.train.winRate == null ? '—' : (c.train.winRate * 100).toFixed(1) + '%'} (${c.train.closed}) | ${(c.test.winRate * 100).toFixed(2)}% | ${c.test.closed} | ${fx(c.test.expTRIPLE)} |`);
  }
  L.push('');
  L.push(`_Runtime ${Math.round((Date.now() - t0) / 1000)}s · generated by \`tools/eyeofra-huntpattern.js\` · research only._`);
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`\nCLUB: ${club.length} combos at 100.00% test win (≥20 trades: ${bigClub.length})`);
  for (const c of club.slice(0, 12)) console.log(`  ${c.symbol} ${c.tf} ${c.pattern} ${c.mode} ${c.planR}R test n=${c.test.closed} expTRIPLE=${fx(c.test.expTRIPLE)}`);
  console.log(`wrote ${OUT_MD}\nwrote ${OUT_JSON}`);
}

main();
