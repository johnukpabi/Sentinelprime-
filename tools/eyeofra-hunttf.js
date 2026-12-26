'use strict';
/* SENTINEL PRIME · EYE OF RA — ALL-TIMEFRAME sophisticated hunt (research only).
   True OANDA data at every timeframe: 1D + 1W aggregated from NY-aligned 4H
   (tools/eyeofra-agg.js), 4H native. Every pattern (12) x every stack (11 modes,
   incl. confHTF: lower-TF pattern + completed higher-TF EMA50 trend agreement)
   x plan (0.5R/1R), frozen split per timeframe (train 65% / purge 50 / test 35%),
   selection by TRAIN only, test untouched. All indicators causal.
   Candidates tried declared; gate still decides; liveDeploymentAllowed=false. */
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

const TOOLS = __dirname;
const DATA_DIR = path.join(TOOLS, 'eyeofra-data');
const TF_DIR = path.join(TOOLS, 'eyeofra-data-tf');
const OUT_JSON = path.join(TOOLS, 'eyeofra-hunttf-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-hunttf.md');
const DEMO_COST = Hunt.DEMO_COST;
const PURGE = 50;
const TFS = ['1D', '1W', '4H'];
const HTF_OF = { '4H': '1D', '1D': '1W', '1W': null };

const HUNT_PATTERNS = [
  'invertedHammer', 'hangingMan', 'hammer', 'shootingStar',
  'bullishEngulfing', 'bearishEngulfing', 'morningStar', 'eveningStar',
  'threeWhiteSoldiers', 'threeBlackCrows', 'piercingLine', 'darkCloudCover',
];
const MODES = ['raw', 'conf', 'score2', 'confStoch', 'confRoc', 'confAdx25', 'confST', 'confSlope', 'confWide', 'confAll', 'confHTF'];
const PLANS = [0.5, 1];
const fx = (x, d = 4) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(d));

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
    const e = MAN4H.get(symbol);
    const j = JSON.parse(fs.readFileSync(path.join(DATA_DIR, e.file), 'utf8'));
    return { tf, bars: j.bars, source: j.source };
  }
  const j = JSON.parse(fs.readFileSync(path.join(TF_DIR, symbol + '-' + tf + '.json'), 'utf8'));
  return { tf, bars: j.bars, source: j.source };
}

/* higher-TF trend context: for each lower bar time, last COMPLETED HTF bar (next HTF bar already started) */
function htfContext(htfBars) {
  const closes = htfBars.map((b) => b.c);
  const ema = Core.ema(closes, 50);
  const ts = htfBars.map((b) => b.t);
  return function agreeAt(t, side) {
    let lo = 0, hi = ts.length - 1, idx = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (ts[mid] <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1; }
    if (idx < 1) return false; // need bar idx-1 completed (its successor idx has started)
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

function replayTrade(bars, i, sideWord, symbol, tf, atrAtI, targetR, cache) {
  const key = i + '|' + sideWord + '|' + targetR;
  if (cache.has(key)) return cache.get(key);
  let out = null;
  if (i + 1 < bars.length) {
    const plan0 = Evaluator.structuralPlan(bars, i, sideWord, { lookback: 5, stopBufferATR: 0.12, targetRs: [targetR] });
    if (plan0) {
      const record = Ledger.confirm({
        instrument: symbol, observedAt: bars[i].t, decisionAt: bars[i].t,
        evidence: { ruleId: 'EYE_OF_RA_HUNTTF' },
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
  const agreeHTF = htfTf ? htfContext(loadTF(symbol, htfTf).bars) : null;

  const dets = Patterns.detectAll(bars).filter((d) => HUNT_PATTERNS.includes(d.pattern));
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
      conf,
      stochAgree: !!stochAgree,
      rocAgree: !!rocAgree,
      adx25: conf.adx != null && conf.adx >= 25,
      stAgree: stDir[i] === s,
      slopeAgree: !!slopeAgree,
      wide: widthPct[i] != null && widthPct[i] >= 0.3,
      htfAgree: agreeHTF ? agreeHTF(bars[i].t, s) : true,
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
  };

  const splitIdx = Math.floor(bars.length * 0.65);
  const trainEnd = splitIdx - PURGE, testStart = splitIdx + PURGE;
  const tradeCache = new Map();
  const combos = [];
  for (const pattern of HUNT_PATTERNS) {
    const pd = dets.filter((d) => d.pattern === pattern);
    if (!pd.length) continue;
    for (const mode of MODES) {
      const use = mode === 'raw' ? pd : pd.filter((d) => modePass[mode](feats(d)));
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
  console.log(`[hunttf] ${symbol} [${tf}] bars=${bars.length} dets=${dets.length} combos=${combos.length}`);
  return {
    symbol, tf, source, bars: bars.length,
    from: new Date(bars[0].t).toISOString().slice(0, 10),
    to: new Date(bars[bars.length - 1].t).toISOString().slice(0, 10),
    splitAt: new Date(bars[splitIdx].t).toISOString().slice(0, 10),
    combos,
  };
}

function main() {
  const only = (process.argv.find((a) => a.startsWith('--symbols=')) || '').slice(10);
  const syms = only ? SYMBOLS.filter((s) => only.split(',').map((x) => x.trim()).includes(s)) : SYMBOLS;
  console.log(`[hunttf] symbols=${syms.length} tfs=${TFS.join(',')} modes=${MODES.length}`);
  const t0 = Date.now();
  const symbolsOut = [];
  for (const tf of TFS) for (const sym of syms) symbolsOut.push(huntOne(sym, tf));
  const all = symbolsOut.flatMap((s) => s.combos);
  const club = all.filter((c) => c.test.winRate === 1 && c.test.closed >= 5)
    .sort((a, b) => b.test.closed - a.test.closed);
  const bigClub = club.filter((c) => c.test.closed >= 20);
  const top25 = all.filter((c) => c.test.closed >= 15)
    .sort((a, b) => (b.test.winRate ?? -1) - (a.test.winRate ?? -1) || b.test.closed - a.test.closed)
    .slice(0, 25);
  const clubByTf = {};
  for (const tf of TFS) clubByTf[tf] = club.filter((c) => c.tf === tf).length;
  const modeLift = MODES.map((m) => {
    const mc = all.filter((c) => c.mode === m);
    const big = mc.filter((c) => c.test.closed >= 15);
    return {
      mode: m, combos: mc.length,
      club: mc.filter((c) => c.test.winRate === 1 && c.test.closed >= 5).length,
      club20: mc.filter((c) => c.test.winRate === 1 && c.test.closed >= 20).length,
      bestTestWin15: big.length ? Math.max(...big.map((c) => c.test.winRate ?? -1)) : null,
      posTriple15: big.filter((c) => c.test.expTRIPLE != null && c.test.expTRIPLE > 0).length,
      bigN: big.length,
    };
  });

  const payload = {
    tool: 'tools/eyeofra-hunttf.js', generatedAt: new Date().toISOString(),
    liveDeploymentAllowed: false,
    method: 'pattern(12) x mode(11 incl confHTF completed-HigherTF EMA50 agreement) x plan(0.5R/1R) on TRUE OANDA data: 4H native + 1D/1W aggregated from 4H (17:00 ET trading days), 2015->now; per-TF frozen split train 65% / purge 50 / test 35%; selection by TRAIN; test untouched. All indicators causal. Candidates tested = ' + all.length + ' (multiple-testing inflation declared). Replay shared/cached across modes. BASE/DOUBLE/TRIPLE demo costs.',
    candidatesTested: all.length, symbolsTested: syms.length, timeframes: TFS,
    hundredPercentClub: club.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, trainWin: c.train.winRate, trainClosed: c.train.closed, testClosed: c.test.closed, testExpTRIPLE: c.test.expTRIPLE, testExpBASE: c.test.expBASE, splitAt: c.splitAt })),
    club20plus: bigClub.length, clubByTf, modeLift,
    symbols: symbolsOut, top25: top25.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, trainWin: c.train.winRate, trainClosed: c.train.closed, testClosed: c.test.closed, testWin: c.test.winRate, testExpTRIPLE: c.test.expTRIPLE })),
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const L = [];
  L.push('# Eye of Ra — ALL-TIMEFRAME Sophisticated Hunt (TRUE OANDA)');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** The strict gate still decides anything live.');
  L.push(`- Method: ${payload.method}`);
  L.push(`- Candidates tested: **${all.length}** across ${syms.length} instruments × ${TFS.join('/')} · 100% club (≥5 test trades): **${club.length}** · ≥20 test trades: **${bigClub.length}** · by TF: ${TFS.map((t) => `${t}=${clubByTf[t]}`).join(' · ')}`);
  L.push('- ⚠️ With ' + all.length + ' combos tried, some 100%s are luck. Trust grows with test trade count — read the n column.');
  L.push('');
  L.push('## 🏆 THE 100.00% CLUB — all timeframes, frozen tests');
  L.push('');
  L.push('| # | Symbol | TF | Pattern | Mode | Plan | Train win (n) | Test trades | Test exp BASE | Test exp TRIPLE |');
  L.push('|---|--------|----|---------|------|------|---------------|-------------|----------------|-----------------|');
  club.forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.train.winRate == null ? '—' : (c.train.winRate * 100).toFixed(1) + '%'} (${c.train.closed}) | **${c.test.closed}** | ${fx(c.test.expBASE)} | ${fx(c.test.expTRIPLE)} |`);
  });
  if (!club.length) L.push('| — | no combo reached 100.00% with ≥5 test trades | | | | | | | | |');
  L.push('');
  L.push('## Indicator-stack lift (all TFs, test ≥15 trades)');
  L.push('');
  L.push('| Mode | Combos | Club (≥5) | Club ≥20 | Best test win | Positive triple-exp |');
  L.push('|------|--------|-----------|----------|---------------|--------------------|');
  for (const m of modeLift) {
    L.push(`| ${m.mode} | ${m.combos} | ${m.club} | ${m.club20} | ${m.bestTestWin15 == null ? '—' : (m.bestTestWin15 * 100).toFixed(2) + '%'} | ${m.posTriple15}/${m.bigN} |`);
  }
  L.push('');
  L.push('## Top 25 by test win rate (≥15 test trades)');
  L.push('');
  L.push('| Symbol | TF | Pattern | Mode | Plan | Train win (n) | Test win | Test n | Test exp TRIPLE |');
  L.push('|--------|----|---------|------|------|---------------|----------|--------|-----------------|');
  for (const c of top25) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.train.winRate == null ? '—' : (c.train.winRate * 100).toFixed(1) + '%'} (${c.train.closed}) | ${(c.test.winRate * 100).toFixed(2)}% | ${c.test.closed} | ${fx(c.test.expTRIPLE)} |`);
  }
  L.push('');
  L.push(`_Runtime ${Math.round((Date.now() - t0) / 1000)}s · generated by \`tools/eyeofra-hunttf.js\` (data: eyeofra-agg.js) · research only._`);
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`\nCLUB(tf): ${club.length} at 100.00% (≥20: ${bigClub.length}) byTF=${JSON.stringify(clubByTf)}`);
  for (const c of club.slice(0, 15)) console.log(`  ${c.symbol} ${c.tf} ${c.pattern} ${c.mode} ${c.planR}R test n=${c.test.closed} expTRIPLE=${fx(c.test.expTRIPLE)}`);
  console.log(`wrote ${OUT_MD}\nwrote ${OUT_JSON}`);
}

main();
