'use strict';
/* SENTINEL PRIME · EYE OF RA — WALK-FORWARD hunt on TRUE OANDA daily/weekly (research only).
   Same 12 patterns x 11 stacks x 2 plans as hunttf, but validation is doubled:
   (A) 50/50 frozen split (deeper test slice), and
   (B) 4-fold expanding walk-forward — each fold trains on all bars before its slice
       (50-bar purge) and tests on the next 15% slice; slices at 40/55/70/85 -> 100%.
   WF-100 club = pooled WF win 100.00% with >=20 pooled trades AND no losing fold.
   Trade replay is computed once per (bar,side,plan) and bucketed — folds change only
   the accounting, never the trades. All indicators causal. Candidates declared.
   liveDeploymentAllowed=false; the strict gate still decides. */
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
const TF_DIR = path.join(TOOLS, 'eyeofra-data-tf');
const OUT_JSON = path.join(TOOLS, 'eyeofra-huntwf-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-huntwf.md');
const DEMO_COST = Hunt.DEMO_COST;
const PURGE = 50;
const TFS = ['1D', '1W'];
const HTF_OF = { '1D': '1W', '1W': null };
const FOLD_BOUNDS = [0.40, 0.55, 0.70, 0.85, 1.0];

const HUNT_PATTERNS = [
  'invertedHammer', 'hangingMan', 'hammer', 'shootingStar',
  'bullishEngulfing', 'bearishEngulfing', 'morningStar', 'eveningStar',
  'threeWhiteSoldiers', 'threeBlackCrows', 'piercingLine', 'darkCloudCover',
];
const MODES = ['raw', 'conf', 'score2', 'confStoch', 'confRoc', 'confAdx25', 'confST', 'confSlope', 'confWide', 'confAll', 'confHTF'];
const PLANS = [0.5, 1];
const fx = (x, d = 4) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(d));

function symbolList() {
  return fs.readdirSync(TF_DIR).filter((f) => f.endsWith('-1D.json')).map((f) => f.replace(/-1D\.json$/, '')).sort();
}
function loadTF(symbol, tf) {
  const j = JSON.parse(fs.readFileSync(path.join(TF_DIR, symbol + '-' + tf + '.json'), 'utf8'));
  return { tf, bars: j.bars, source: j.source };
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
function replayTrade(bars, i, sideWord, symbol, tf, atrAtI, targetR, cache) {
  const key = i + '|' + sideWord + '|' + targetR;
  if (cache.has(key)) return cache.get(key);
  let out = null;
  if (i + 1 < bars.length) {
    const plan0 = Evaluator.structuralPlan(bars, i, sideWord, { lookback: 5, stopBufferATR: 0.12, targetRs: [targetR] });
    if (plan0) {
      const record = Ledger.confirm({
        instrument: symbol, observedAt: bars[i].t, decisionAt: bars[i].t,
        evidence: { ruleId: 'EYE_OF_RA_HUNTWF' },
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
function sumAggs(list) {
  const s = emptyAgg();
  for (const a of list) for (const k of ['signals', 'closed', 'wins', 'losses', 'open', 'skips', 'sumBASE', 'sumTRIPLE']) s[k] += a[k];
  return s;
}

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
      stochAgree: !!stochAgree, rocAgree: !!rocAgree,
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

  /* bucket boundaries */
  const splitMid = Math.floor(N * 0.5);
  const B = FOLD_BOUNDS.map((f) => Math.floor(N * f));
  const foldOf = (i) => {
    for (let f = 0; f < 4; f++) if (i >= B[f] + PURGE && i < B[f + 1]) return f;
    return -1;
  };

  const tradeCache = new Map();
  const combos = [];
  for (const pattern of HUNT_PATTERNS) {
    const pd = dets.filter((d) => d.pattern === pattern);
    if (!pd.length) continue;
    for (const mode of MODES) {
      const use = mode === 'raw' ? pd : pd.filter((d) => modePass[mode](feats(d)));
      for (const planR of PLANS) {
        const sTr = emptyAgg(), sTe = emptyAgg();
        const folds = [emptyAgg(), emptyAgg(), emptyAgg(), emptyAgg()];
        for (const d of use) {
          const trade = replayTrade(bars, d.index, d.side > 0 ? 'buy' : 'sell', symbol, tf, atrArr[d.index], planR, tradeCache);
          if (d.index < splitMid - PURGE) addTrade(sTr, trade);
          else if (d.index >= splitMid + PURGE) addTrade(sTe, trade);
          const f = foldOf(d.index);
          if (f >= 0) addTrade(folds[f], trade);
        }
        const foldFin = folds.map(finishAgg);
        const pooled = finishAgg(sumAggs(folds));
        const foldWins = foldFin.filter((x) => x.closed >= 3).map((x) => x.winRate);
        combos.push({
          symbol, tf, pattern, mode, planR,
          splitTrain: finishAgg(sTr), splitTest: finishAgg(sTe),
          wfPooled: pooled, wfFolds: foldFin,
          wfMinFoldWin: foldWins.length ? Math.min(...foldWins) : null,
        });
      }
    }
  }
  console.log(`[huntwf] ${symbol} [${tf}] bars=${N} dets=${dets.length} combos=${combos.length}`);
  return {
    symbol, tf, source, bars: N,
    from: new Date(bars[0].t).toISOString().slice(0, 10),
    to: new Date(bars[N - 1].t).toISOString().slice(0, 10),
    combos,
  };
}

function main() {
  const syms = symbolList();
  console.log(`[huntwf] symbols=${syms.length} tfs=${TFS.join(',')} modes=${MODES.length}`);
  const t0 = Date.now();
  const symbolsOut = [];
  for (const tf of TFS) for (const sym of syms) symbolsOut.push(huntOne(sym, tf));
  const all = symbolsOut.flatMap((s) => s.combos);

  const wfClub = all.filter((c) => c.wfPooled.winRate === 1 && c.wfPooled.closed >= 20 && (c.wfMinFoldWin == null || c.wfMinFoldWin === 1))
    .sort((a, b) => b.wfPooled.closed - a.wfPooled.closed);
  const splitClub = all.filter((c) => c.splitTest.winRate === 1 && c.splitTest.closed >= 10)
    .sort((a, b) => b.splitTest.closed - a.splitTest.closed);
  const nearGate = all.filter((c) => c.wfPooled.closed >= 40 && c.wfPooled.winRate != null && c.wfPooled.winRate >= 0.98)
    .sort((a, b) => (b.wfPooled.winRate - a.wfPooled.winRate) || b.wfPooled.closed - a.wfPooled.closed);
  const bigWf = all.filter((c) => c.wfPooled.closed >= 40)
    .sort((a, b) => (b.wfPooled.winRate ?? -1) - (a.wfPooled.winRate ?? -1) || b.wfPooled.closed - a.wfPooled.closed)
    .slice(0, 20);

  const modeLift = MODES.map((m) => {
    const mc = all.filter((c) => c.mode === m);
    return {
      mode: m, combos: mc.length,
      wfClub: mc.filter((c) => c.wfPooled.winRate === 1 && c.wfPooled.closed >= 20).length,
      splitClub: mc.filter((c) => c.splitTest.winRate === 1 && c.splitTest.closed >= 10).length,
      gateSize98: mc.filter((c) => c.wfPooled.closed >= 40 && c.wfPooled.winRate != null && c.wfPooled.winRate >= 0.98).length,
    };
  });

  const payload = {
    tool: 'tools/eyeofra-huntwf.js', generatedAt: new Date().toISOString(),
    liveDeploymentAllowed: false,
    method: 'pattern(12) x mode(11 incl confHTF) x plan(0.5R/1R) on TRUE OANDA-aggregated 1D + 1W (2015->now). Two validations: (A) 50/50 frozen split purge50; (B) 4-fold expanding walk-forward (test slices 40-55/55-70/70-85/85-100%, purge50 each). WF-100 = pooled WF winRate 1.0, pooled closed>=20, every fold with >=3 closed also 100%. Trades computed once per (bar,side,plan), bucketed by fold. All indicators causal. Candidates tested = ' + all.length + ' (multiple-testing inflation declared).',
    candidatesTested: all.length, symbolsTested: syms.length, timeframes: TFS,
    wfClub: wfClub.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, wfClosed: c.wfPooled.closed, wfExpTRIPLE: c.wfPooled.expTRIPLE, wfExpBASE: c.wfPooled.expBASE, wfMinFoldWin: c.wfMinFoldWin, folds: c.wfFolds.map((f) => `${f.wins}/${f.closed}`), splitTestClosed: c.splitTest.closed, splitTestWin: c.splitTest.winRate })),
    splitClub: splitClub.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, testClosed: c.splitTest.closed, testExpTRIPLE: c.splitTest.expTRIPLE })),
    nearGate: nearGate.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, wfClosed: c.wfPooled.closed, wfWin: c.wfPooled.winRate, wfExpTRIPLE: c.wfPooled.expTRIPLE, wfMinFoldWin: c.wfMinFoldWin })),
    bigWf: bigWf.map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, wfClosed: c.wfPooled.closed, wfWin: c.wfPooled.winRate, wfExpTRIPLE: c.wfPooled.expTRIPLE })),
    modeLift,
    symbols: symbolsOut,
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const L = [];
  L.push('# Eye of Ra — WALK-FORWARD Hunt (TRUE OANDA daily/weekly)');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** The strict gate still decides anything live.');
  L.push(`- Method: ${payload.method}`);
  L.push(`- Candidates tested: **${all.length}** · **WF-100 club (pooled 100.00%, ≥20 trades, no losing fold): ${wfClub.length}** · 50/50-split club (≥10 test): ${splitClub.length} · gate-size near-misses (WF ≥98%, ≥40 trades): ${nearGate.length}`);
  L.push('- ⚠️ Multiple-testing inflation declared: with ' + all.length + ' combos, pooled samples and fold consistency are the trust metric.');
  L.push('');
  L.push('## 🏆 WF-100 CLUB — 100.00% on every walk-forward fold');
  L.push('');
  L.push('| Symbol | TF | Pattern | Mode | Plan | Pooled trades | Exp BASE | Exp TRIPLE | Folds W/N | 50/50 test |');
  L.push('|--------|----|---------|------|------|---------------|----------|------------|-----------|------------|');
  for (const c of wfClub) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | **${c.wfClosed}** | ${fx(c.wfExpBASE)} | ${fx(c.wfExpTRIPLE)} | ${c.folds.join(' · ')} | ${c.splitTestClosed} trades ${c.splitTestWin == null ? '—' : (c.splitTestWin * 100).toFixed(1) + '%'} |`);
  }
  if (!wfClub.length) L.push('| — | no combo held 100.00% across all folds at ≥20 pooled trades | | | | | | | | |');
  L.push('');
  L.push('## 🎯 Gate-size near-misses — WF pooled win ≥98% with ≥40 trades');
  L.push('');
  L.push('| Symbol | TF | Pattern | Mode | Plan | Pooled trades | Pooled win | Exp TRIPLE | Min fold win |');
  L.push('|--------|----|---------|------|------|---------------|------------|------------|--------------|');
  for (const c of nearGate) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.wfClosed} | ${(c.wfWin * 100).toFixed(2)}% | ${fx(c.wfExpTRIPLE)} | ${c.wfMinFoldWin == null ? '—' : (c.wfMinFoldWin * 100).toFixed(1) + '%'} |`);
  }
  if (!nearGate.length) L.push('| — | none reached 98% at 40+ pooled trades | | | | | | | |');
  L.push('');
  L.push('## 50/50-SPLIT CLUB — 100.00% on the deep test half (≥10 trades)');
  L.push('');
  L.push('| Symbol | TF | Pattern | Mode | Plan | Test trades | Exp TRIPLE |');
  L.push('|--------|----|---------|------|------|-------------|------------|');
  for (const c of splitClub.slice(0, 30)) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | **${c.testClosed}** | ${fx(c.testExpTRIPLE)} |`);
  }
  if (!splitClub.length) L.push('| — | none at ≥10 test trades | | | | | |');
  L.push('');
  L.push('## Stack lift (walk-forward)');
  L.push('');
  L.push('| Mode | Combos | WF-100 | Split club | Gate-size ≥98% |');
  L.push('|------|--------|--------|------------|---------------|');
  for (const m of modeLift) L.push(`| ${m.mode} | ${m.combos} | ${m.wfClub} | ${m.splitClub} | ${m.gateSize98} |`);
  L.push('');
  L.push('## Biggest WF samples (≥40 pooled trades), best win rates');
  L.push('');
  L.push('| Symbol | TF | Pattern | Mode | Plan | Pooled trades | Pooled win | Exp TRIPLE |');
  L.push('|--------|----|---------|------|------|---------------|------------|------------|');
  for (const c of bigWf) {
    L.push(`| ${c.symbol} | ${c.tf} | ${c.pattern} | ${c.mode} | ${c.planR}R | ${c.wfClosed} | ${(c.wfWin * 100).toFixed(2)}% | ${fx(c.wfExpTRIPLE)} |`);
  }
  L.push('');
  L.push(`_Runtime ${Math.round((Date.now() - t0) / 1000)}s · generated by \`tools/eyeofra-huntwf.js\` · research only._`);
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`\nWF-100 CLUB: ${wfClub.length} · splitClub(>=10): ${splitClub.length} · nearGate(>=40,>=98%): ${nearGate.length}`);
  for (const c of wfClub.slice(0, 10)) console.log(`  WF100 ${c.symbol} ${c.tf} ${c.pattern} ${c.mode} ${c.planR}R pooled=${c.wfClosed} expTRIPLE=${fx(c.wfExpTRIPLE)} folds=${c.folds.join(',')}`);
  for (const c of nearGate.slice(0, 8)) console.log(`  NEAR ${c.symbol} ${c.tf} ${c.pattern} ${c.mode} ${c.planR}R win=${(c.wfWin * 100).toFixed(2)}% n=${c.wfClosed} expTRIPLE=${fx(c.wfExpTRIPLE)}`);
  console.log(`wrote ${OUT_MD}\nwrote ${OUT_JSON}`);
}

main();
