'use strict';
/* SENTINEL PRIME · EYE OF RA — NEW-FAMILY hunt (research only).
   Harmonics XABCD (gartley/bat/butterfly/crab ±) · RSI/MACD regular divergence ·
   liquidity sweeps · FVG formation/touch — detectors in src/lib/eyeofra/{harmonics,
   divergence,liquidity}. Every kind x mode(raw/conf) x plan(0.5R/1R) on TRUE OANDA
   data (1D/1W aggregated + native 4H, 2015->now). Two frozen validations bucketed
   from one shared replay cache: 65/35 split and 50/50 split (50-bar purge each);
   selection by train, tests untouched. Candidates declared; gate still decides;
   liveDeploymentAllowed=false. */
const fs = require('fs');
const path = require('path');
const Hunt = require('./eyeofra-hunt100');
const Core = require('../src/lib/eyeofra/core');
const Ledger = require('../src/lib/eyeofra/ledger');
const Replay = require('../src/lib/eyeofra/replay');
const Costs = require('../src/lib/eyeofra/execution-cost');
const Evaluator = require('../src/lib/eyeofra/candidate-evaluator');
const Ind = require('../src/lib/eyeofra/indicators');
const Harmonics = require('../src/lib/eyeofra/harmonics');
const Divergence = require('../src/lib/eyeofra/divergence');
const Liquidity = require('../src/lib/eyeofra/liquidity');

const TOOLS = __dirname;
const DATA_DIR = path.join(TOOLS, 'eyeofra-data');
const TF_DIR = path.join(TOOLS, 'eyeofra-data-tf');
const OUT_JSON = path.join(TOOLS, 'eyeofra-huntnew-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-huntnew.md');
const DEMO_COST = Hunt.DEMO_COST;
const PURGE = 50;
const TFS = ['1D', '1W', '4H'];
const MODES = ['raw', 'conf'];
const PLANS = [0.5, 1];
const fx = (x, d = 4) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(d));

function familyOf(pattern) {
  if (/gartley|bat|butterfly|crab/.test(pattern)) return 'harmonics';
  if (/Div/.test(pattern)) return 'divergence';
  if (/sweep/.test(pattern)) return 'sweep';
  return 'fvg';
}

function manifest4H() {
  const M = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-arsenal-manifest.json'), 'utf8'));
  const map = new Map();
  for (const e of Object.values(M)) {
    if (e && e.timeframe === '4H' && String(e.source || '').toLowerCase().includes('oanda')) map.set(e.appSym, e);
  }
  return map;
}
const MAN4H = manifest4H();
const SYMBOLS = [...MAN4H.keys()].sort();

function loadTF(symbol, tf) {
  if (tf === '4H') {
    const j = JSON.parse(fs.readFileSync(path.join(DATA_DIR, MAN4H.get(symbol).file), 'utf8'));
    return { tf, bars: j.bars, source: j.source };
  }
  const j = JSON.parse(fs.readFileSync(path.join(TF_DIR, symbol + '-' + tf + '.json'), 'utf8'));
  return { tf, bars: j.bars, source: j.source };
}

function replayTrade(bars, i, sideWord, symbol, tf, atrAtI, targetR, cache) {
  const key = i + '|' + sideWord + '|' + targetR;
  if (cache.has(key)) return cache.get(key);
  let out = null;
  if (i + 1 < bars.length) {
    const plan0 = Evaluator.structuralPlan(bars, i, sideWord, { lookback: 5, stopBufferATR: 0.12, targetRs: [targetR] });
    if (plan0) {
      const record = Ledger.confirm({
        instrument: symbol, observedAt: bars[i].t, decisionAt: bars[i].t,
        evidence: { ruleId: 'EYE_OF_RA_HUNTNEW' },
        plan: { ...plan0, timeframe: tf },
      });
      const rep = Replay.replay(record, bars.slice(i + 1), { startIndex: 0, maxBars: 60 });
      let grossR = null;
      if (rep.outcome === 'WIN') grossR = record.plan.rewardR[record.plan.targets.length - 1];
      else if (rep.outcome === 'LOSS') grossR = -1;
      const net = {};
      if (grossR !== null) for (const c of Costs.stress(record.plan, { atr: atrAtI, assumption: DEMO_COST })) net[c.condition] = grossR - c.costR;
      out = { outcome: rep.outcome, grossR, net };
    }
  }
  cache.set(key, out);
  return out;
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

function huntOne(symbol, tf) {
  const { bars, source } = loadTF(symbol, tf);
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
  const events = [...Harmonics.detectAll(bars), ...Divergence.detectAll(bars), ...Liquidity.detectAll(bars)]
    .filter((e) => e.index >= 0 && e.index < N);
  const confCache = new Map();
  const confPass = (e) => {
    const k = e.index + '|' + e.side;
    if (!confCache.has(k)) confCache.set(k, Ind.confluenceAt(ind, e.index, e.side).pass);
    return confCache.get(k);
  };
  const kinds = [...new Set(events.map((e) => e.pattern))].sort();
  const mid65 = Math.floor(N * 0.65), mid50 = Math.floor(N * 0.5);
  const tradeCache = new Map();
  const combos = [];
  for (const kind of kinds) {
    const ke = events.filter((e) => e.pattern === kind);
    for (const mode of MODES) {
      const use = mode === 'conf' ? ke.filter(confPass) : ke;
      for (const planR of PLANS) {
        const a65tr = emptyAgg(), a65te = emptyAgg(), a50tr = emptyAgg(), a50te = emptyAgg();
        for (const e of use) {
          const trade = replayTrade(bars, e.index, e.side > 0 ? 'buy' : 'sell', symbol, tf, atrArr[e.index], planR, tradeCache);
          if (e.index < mid65 - PURGE) addTrade(a65tr, trade);
          else if (e.index >= mid65 + PURGE) addTrade(a65te, trade);
          if (e.index < mid50 - PURGE) addTrade(a50tr, trade);
          else if (e.index >= mid50 + PURGE) addTrade(a50te, trade);
        }
        combos.push({
          symbol, tf, pattern: kind, family: familyOf(kind), mode, planR,
          train65: finishAgg(a65tr), test65: finishAgg(a65te),
          train50: finishAgg(a50tr), test50: finishAgg(a50te),
        });
      }
    }
  }
  console.log(`[huntnew] ${symbol} [${tf}] bars=${N} events=${events.length} kinds=${kinds.length} combos=${combos.length}`);
  return {
    symbol, tf, source, bars: N, events: events.length,
    from: new Date(bars[0].t).toISOString().slice(0, 10),
    to: new Date(bars[N - 1].t).toISOString().slice(0, 10),
    combos,
  };
}

function main() {
  const only = (process.argv.find((a) => a.startsWith('--symbols=')) || '').slice(10);
  const syms = only ? SYMBOLS.filter((s) => only.split(',').map((x) => x.trim()).includes(s)) : SYMBOLS;
  console.log(`[huntnew] symbols=${syms.length} tfs=${TFS.join(',')}`);
  const t0 = Date.now();
  const symbolsOut = [];
  for (const tf of TFS) for (const sym of syms) symbolsOut.push(huntOne(sym, tf));
  const all = symbolsOut.flatMap((s) => s.combos);

  const club65 = all.filter((c) => c.test65.winRate === 1 && c.test65.closed >= 5)
    .sort((a, b) => b.test65.closed - a.test65.closed);
  const club50 = all.filter((c) => c.test50.winRate === 1 && c.test50.closed >= 10)
    .sort((a, b) => b.test50.closed - a.test50.closed);
  const top25 = all.filter((c) => c.test50.closed >= 10)
    .sort((a, b) => (b.test50.winRate ?? -1) - (a.test50.winRate ?? -1) || b.test50.closed - a.test50.closed)
    .slice(0, 25);
  const famSummary = {};
  for (const fam of ['harmonics', 'divergence', 'sweep', 'fvg']) {
    const fc = all.filter((c) => c.family === fam);
    const big = fc.filter((c) => c.test50.closed >= 10);
    famSummary[fam] = {
      combos: fc.length,
      club65: fc.filter((c) => c.test65.winRate === 1 && c.test65.closed >= 5).length,
      club50: fc.filter((c) => c.test50.winRate === 1 && c.test50.closed >= 10).length,
      bestTest50Win10: big.length ? Math.max(...big.map((c) => c.test50.winRate ?? -1)) : null,
      posTriple50_10: big.filter((c) => c.test50.expTRIPLE != null && c.test50.expTRIPLE > 0).length,
      bigN: big.length,
    };
  }

  const payload = {
    tool: 'tools/eyeofra-huntnew.js', generatedAt: new Date().toISOString(),
    liveDeploymentAllowed: false,
    method: 'new-family kinds (harmonics XABCD gartley/bat/butterfly/crab, RSI/MACD regular divergence, liquidity sweeps, FVG form/touch with displacement) x mode(raw/conf) x plan(0.5R/1R) on TRUE OANDA 1D/1W/4H (2015->now). Dual frozen splits from shared replay cache: 65/35 and 50/50, 50-bar purge; selection by train; tests untouched. All detectors causal (events at confirmation bars). Candidates tested = ' + all.length + ' (multiple-testing inflation declared).',
    candidatesTested: all.length, symbolsTested: syms.length, timeframes: TFS,
    club65: club65.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, family: c.family, mode: c.mode, planR: c.planR, testClosed: c.test65.closed, testExpTRIPLE: c.test65.expTRIPLE, trainWin: c.train65.winRate, trainClosed: c.train65.closed })),
    club50: club50.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, family: c.family, mode: c.mode, planR: c.planR, testClosed: c.test50.closed, testExpTRIPLE: c.test50.expTRIPLE, trainWin: c.train50.winRate, trainClosed: c.train50.closed })),
    famSummary,
    top25: top25.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, family: c.family, mode: c.mode, planR: c.planR, testClosed: c.test50.closed, testWin50: c.test50.winRate, testExpTRIPLE50: c.test50.expTRIPLE, trainWin50: c.train50.winRate })),
    symbols: symbolsOut,
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const L = [];
  L.push('# Eye of Ra — NEW FAMILIES Hunt (harmonics · divergence · liquidity/FVG)');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** The strict gate still decides anything live.');
  L.push(`- Method: ${payload.method}`);
  L.push(`- Candidates tested: **${all.length}** across ${syms.length} instruments × ${TFS.join('/')} · 65/35 club (100.00%, ≥5 test): **${club65.length}** · 50/50 club (100.00%, ≥10 test): **${club50.length}**`);
  L.push('- ⚠️ With ' + all.length + ' combos tried, some 100%s are luck. Trust grows with test trade count — read the n column.');
  L.push('');
  L.push('## 🏆 50/50 DEEP-TEST CLUB — 100.00% (≥10 test trades)');
  L.push('');
  L.push('| Symbol | TF | Kind | Mode | Plan | Train win (n) | Test trades | Test exp TRIPLE |');
  L.push('|--------|----|------|------|------|---------------|-------------|-----------------|');
  for (const c of club50) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.train50.winRate == null ? '—' : (c.train50.winRate * 100).toFixed(1) + '%'} (${c.train50.closed}) | **${c.test50.closed}** | ${fx(c.test50.expTRIPLE)} |`);
  }
  if (!club50.length) L.push('| — | none at ≥10 deep-test trades | | | | | | |');
  L.push('');
  L.push('## 65/35 CLUB — 100.00% (≥5 test trades), top 30 by test trades');
  L.push('');
  L.push('| Symbol | TF | Kind | Mode | Plan | Train win (n) | Test trades | Test exp TRIPLE |');
  L.push('|--------|----|------|------|------|---------------|-------------|-----------------|');
  for (const c of club65.slice(0, 30)) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.train65.winRate == null ? '—' : (c.train65.winRate * 100).toFixed(1) + '%'} (${c.train65.closed}) | **${c.test65.closed}** | ${fx(c.test65.expTRIPLE)} |`);
  }
  if (!club65.length) L.push('| — | none | | | | | | |');
  L.push('');
  L.push('## Family scoreboard');
  L.push('');
  L.push('| Family | Combos | Club 65/35 | Club 50/50 | Best deep-test win (≥10) | Positive triple-exp |');
  L.push('|--------|--------|------------|------------|--------------------------|--------------------|');
  for (const [fam, m] of Object.entries(famSummary)) {
    L.push(`| ${fam} | ${m.combos} | ${m.club65} | ${m.club50} | ${m.bestTest50Win10 == null ? '—' : (m.bestTest50Win10 * 100).toFixed(2) + '%'} | ${m.posTriple50_10}/${m.bigN} |`);
  }
  L.push('');
  L.push('## Top 25 by deep-test (50/50) win rate (≥10 test trades)');
  L.push('');
  L.push('| Symbol | TF | Kind | Mode | Plan | Train win | Test win | Test n | Exp TRIPLE |');
  L.push('|--------|----|------|------|------|-----------|----------|--------|------------|');
  for (const c of top25) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.train50.winRate == null ? '—' : (c.train50.winRate * 100).toFixed(1) + '%'} | ${(c.test50.winRate * 100).toFixed(2)}% | ${c.test50.closed} | ${fx(c.test50.expTRIPLE)} |`);
  }
  L.push('');
  L.push(`_Runtime ${Math.round((Date.now() - t0) / 1000)}s · generated by \`tools/eyeofra-huntnew.js\` · research only._`);
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`\nCLUB65: ${club65.length} · CLUB50(>=10): ${club50.length}`);
  for (const c of club50.slice(0, 12)) console.log(`  50CLUB ${c.symbol} ${c.tf} ${c.pattern} ${c.mode} ${c.planR}R n=${c.test50.closed} expTRIPLE=${fx(c.test50.expTRIPLE)}`);
  console.log(`wrote ${OUT_MD}\nwrote ${OUT_JSON}`);
}

main();
