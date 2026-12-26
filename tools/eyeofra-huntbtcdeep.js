'use strict';
/* SENTINEL PRIME · EYE OF RA — BTC ADVANCED WORLD-CLASS HUNT (research only).
   Owner order: go deeper — sophisticated indicators/patterns from TradingView
   and everywhere, most advanced world-class build. Research (2026-12-26)
   converged on: ICT/SMC structure (BOS/CHoCH close-only breaks, order-block
   mitigation, equal-high/low liquidity raids, premium/discount zones),
   Wyckoff springs/upthrusts + turtle-soup reclaim, geometric patterns
   (double tops/bottoms, head & shoulders, triangles), hidden-divergence and
   OBV divergence, volume-climax reversals — detectors in
   src/lib/eyeofra/advanced.js (unit-tested, causal) — plus Kaufman
   efficiency-ratio / choppiness / squeeze-release / VWAP-deviation features
   as new stacks (confLoc, confSqueeze, confER, confVol).
   Everything hunted together on BTCUSDT (Binance, WITH volume refetched by
   tools/eyeofra-fetchbtcvol.js): 12 core patterns x 17 stacks + existing new
   families x 5 stacks + ALL advanced kinds x 6 stacks, x plan 0.5R/1R,
   TFs 1H/4H/1D (2017->now). Validations from one shared replay cache:
   frozen 65/35 + 50/50 deep test + 4-era walk-forward pooled (purge 50).
   Perfect record = WF-pooled 100% sorted by pooled n; Top-1 verified delta
   = best WF-pooled win rate at n>=20 with triple-cost expectancy > 0.
   Candidates declared; n beside every %. Gate unchanged;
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
const Patterns = require('../src/lib/eyeofra/patterns');
const AppInd = require('../src/lib/indicators');
const Harmonics = require('../src/lib/eyeofra/harmonics');
const Divergence = require('../src/lib/eyeofra/divergence');
const Liquidity = require('../src/lib/eyeofra/liquidity');
const Adv = require('../src/lib/eyeofra/advanced');
const Adv2 = require('../src/lib/eyeofra/advanced2');

const TOOLS = __dirname;
const SYMBOL = 'BTCUSDT';
const OUT_JSON = path.join(TOOLS, 'eyeofra-huntbtcdeep-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-huntbtcdeep.md');
const DEMO_COST = Hunt.DEMO_COST;
const PURGE = 50;
const TFS = ['1H', '4H', '1D'];
const HTF_OF = { '1H': '4H', '4H': '1D', '1D': '1W' };
const PAT_KINDS = ['threeBlackCrows', 'threeWhiteSoldiers', 'tweezersBottom', 'tweezersTop', 'morningStar', 'eveningStar', 'bullishEngulfing', 'bearishEngulfing', 'hammer', 'hangingMan', 'invertedHammer', 'shootingStar'];
const PAT_MODES = ['raw', 'conf', 'score2', 'confStoch', 'confRoc', 'confAdx25', 'confST', 'confSlope', 'confWide', 'confAll', 'confHTF', 'confTrend', 'confRange', 'confLoc', 'confSqueeze', 'confER', 'confVol', 'confSession'];
const NEW_MODES = ['raw', 'conf', 'confTrend', 'confRange', 'confLoc', 'confSession'];
const ADV_MODES = ['raw', 'conf', 'confTrend', 'confRange', 'confLoc', 'confSqueeze', 'confSession'];
const PLANS = [0.5, 1];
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
  return { '1H': bars1h, '4H': bars4, '1D': bars1d, '1W': bars1w };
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

function replayTrade(bars, i, sideWord, tf, atrAtI, targetR, cache) {
  const key = i + '|' + sideWord + '|' + targetR;
  if (cache.has(key)) return cache.get(key);
  let out = null;
  if (i + 1 < bars.length) {
    const plan0 = Evaluator.structuralPlan(bars, i, sideWord, { lookback: 5, stopBufferATR: 0.12, targetRs: [targetR] });
    if (plan0) {
      const record = Ledger.confirm({
        instrument: SYMBOL, observedAt: bars[i].t, decisionAt: bars[i].t,
        evidence: { ruleId: 'EYE_OF_RA_HUNTBTCDEEP' },
        plan: { ...plan0, timeframe: tf },
      });
      const rep = Replay.replay(record, bars.slice(i + 1, i + 67), { startIndex: 0, maxBars: 60 });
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
          for (const k of ['signals', 'closed', 'wins', 'losses', 'open', 'skips', 'sumBASE', 'sumTRIPLE']) wfPooled[k] += g[k];
        }
        combos.push({
          symbol: SYMBOL, tf, kind, family: fam, mode, planR,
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

  console.log(`[huntbtcdeep] ${SYMBOL} [${tf}] bars=${N} patEvents=${patEvents.length} newEvents=${newEvents.length} advEvents=${advEvents.length} adv2Events=${adv2Events.length} cons2=${cons2.length} cons3=${cons3.length} combos=${combos.length}`);
  return {
    tf, bars: N,
    from: new Date(bars[0].t).toISOString().slice(0, 10),
    to: new Date(bars[N - 1].t).toISOString().slice(0, 10),
    patEvents: patEvents.length, newEvents: newEvents.length, advEvents: advEvents.length, adv2Events: adv2Events.length, cons2: cons2.length, cons3: cons3.length,
    combos,
  };
}

function main() {
  const datasets = loadDatasets();
  console.log(`[huntbtcdeep] ${SYMBOL} datasets: ${Object.keys(datasets).map((t) => `${t}=${datasets[t].length}`).join(' ')}`);
  const t0 = Date.now();
  const perTf = TFS.map((tf) => huntOne(tf, datasets[tf], datasets));
  const all = perTf.flatMap((s) => s.combos);

  const byWin = (key) => (a, b) => ((b[key].winRate ?? -1) - (a[key].winRate ?? -1)) || (b[key].closed - a[key].closed) || ((b[key].expTRIPLE ?? -9) - (a[key].expTRIPLE ?? -9));
  const perfectWF = all.filter((c) => c.wfPooled.winRate === 1 && c.wfPooled.closed >= 5)
    .sort((a, b) => b.wfPooled.closed - a.wfPooled.closed || ((b.wfPooled.expTRIPLE ?? -9) - (a.wfPooled.expTRIPLE ?? -9)));
  const club65 = all.filter((c) => c.test65.winRate === 1 && c.test65.closed >= 5).sort((a, b) => b.test65.closed - a.test65.closed);
  const club50 = all.filter((c) => c.test50.winRate === 1 && c.test50.closed >= 10).sort((a, b) => b.test50.closed - a.test50.closed);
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
    wfClosed: c.wfPooled.closed, wfWin: c.wfPooled.winRate, wfExpTRIPLE: c.wfPooled.expTRIPLE, wfExpBASE: c.wfPooled.expBASE,
    wfFolds: c.wfFolds.map((f) => ({ win: f.winRate, n: f.closed, expTRIPLE: f.expTRIPLE })),
    split65At: c.split65At,
  });

  const payload = {
    tool: 'tools/eyeofra-huntbtcdeep.js', generatedAt: new Date().toISOString(),
    liveDeploymentAllowed: false,
    method: 'BTC DEEP hunt (advanced2 detectors: VWAP-reversion, CVD divergence, Ichimoku cloud breakout, squeeze breakout, Donchian breakout; cross-family consensus2/3 same-bar voting across pattern/new-family/advanced sources; confSession killzone stack 07-10+13-17 UTC): research-based advanced detectors (src/lib/eyeofra/advanced.js: ICT BOS/CHoCH, order-block mitigation, equal-liquidity raids, Wyckoff springs/upthrusts, double tops/bottoms, head & shoulders, triangle breakouts, hidden RSI divergence, OBV divergence, volume-climax reversals) + 12 core patterns + harmonics/divergence/liquidity/FVG, modes incl new confLoc (premium/discount), confSqueeze (BB/KC squeeze release), confER (Kaufman efficiency>=0.3), confVol (no climax exhaustion), confTrend/confRange, x plan 0.5R/1R, on BTCUSDT Binance WITH volume 1H/4H + aggregated 1D (2017->now). Validations: frozen 65/35 + 50/50 + 4-era WF pooled, purge 50, shared bounded-slice replay cache. Perfect = WF-pooled 100% by pooled n; Top-1 verified delta = best WF-pooled win at n>=20 expTRIPLE>0. Candidates tested = ' + all.length + '. Gate unchanged.',
    candidatesTested: all.length, symbol: SYMBOL, timeframes: TFS,
    datasets: perTf.map((s) => ({ tf: s.tf, bars: s.bars, from: s.from, to: s.to, patEvents: s.patEvents, newEvents: s.newEvents, advEvents: s.advEvents, adv2Events: s.adv2Events, cons2: s.cons2, cons3: s.cons3 })),
    championWF: slim(championWF), championWFMinN: championWF ? championWFMinN : null,
    championPerfect: slim(championPerfect),
    perfectWF: perfectWF.slice(0, 50).map(slim),
    club65: club65.slice(0, 50).map(slim), club50: club50.map(slim),
    wfLeaderboardTop20: wfLeader.slice(0, 20).map(slim),
    top25: top25.map(slim), famSummary,
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const tag = (c) => c ? `${c.kind} · ${c.mode} · ${c.planR}R · ${c.tf}` : '—';
  const L = [];
  L.push('# 👑 Eye of Ra — BTC DEEP Advanced Hunt (consensus + advanced2)');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** Gate unchanged.');
  L.push(`- Built from professional research: ICT/SMC structure (BOS/CHoCH, order blocks, equal-liquidity raids, premium/discount), Wyckoff springs, geometric patterns (doubles, head & shoulders, triangles), hidden/OBV divergence, volume climaxes — plus Kaufman efficiency, squeeze-release and volume-guard stacks. BTCUSDT with volume: 1H (${perTf.find((s) => s.tf === '1H').bars.toLocaleString()} bars) + 4H (${perTf.find((s) => s.tf === '4H').bars.toLocaleString()}) + 1D (${perTf.find((s) => s.tf === '1D').bars.toLocaleString()}), 2017→2026. **${all.length} combos**, frozen 65/35 + 50/50 + 4-era walk-forward verified.`);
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
    L.push(`| ${i + 1} | ${c.tf} | ${c.kind} | ${c.family} | ${c.mode} | ${c.planR}R | **${c.wfPooled.wins}/${c.wfPooled.losses}** | ${c.wfPooled.closed} | ${fx(c.wfPooled.expTRIPLE)} | ${pct(c.test65.winRate)} (${c.test65.closed}) |`);
  });
  if (!perfectWF.length) L.push('| — | none perfect pooled | | | | | | | | |');
  L.push('');
  L.push('## ✅ Walk-forward leaderboard (pooled n≥20, exp TRIPLE > 0)');
  L.push('');
  L.push('| # | TF | Kind | Family | Mode | Plan | WF win | WF n | WF exp TRIPLE | Eras (win/n) |');
  L.push('|---|----|------|--------|------|------|--------|------|---------------|-------------|');
  wfLeader.slice(0, 20).forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.tf} | ${c.kind} | ${c.family} | ${c.mode} | ${c.planR}R | **${pct(c.wfPooled.winRate)}** | ${c.wfPooled.closed} | ${fx(c.wfPooled.expTRIPLE)} | ${c.wfFolds.map((f) => `${pct(f.winRate)} (${f.closed})`).join(' · ')} |`);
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
  L.push('## Top 25 by frozen-test win rate (≥15 test trades)');
  L.push('');
  L.push('| TF | Kind | Family | Mode | Plan | Train win (n) | Test win | Test n | Exp TRIPLE | WF pooled |');
  L.push('|----|------|--------|------|------|---------------|----------|--------|------------|-----------|');
  top25.forEach((c) => {
    L.push(`| ${c.tf} | ${c.kind} | ${c.family} | ${c.mode} | ${c.planR}R | ${pct(c.train65.winRate)} (${c.train65.closed}) | ${pct(c.test65.winRate)} | ${c.test65.closed} | ${fx(c.test65.expTRIPLE)} | ${pct(c.wfPooled.winRate)} (${c.wfPooled.closed}) |`);
  });
  L.push('');
  L.push(`_Runtime ${Math.round((Date.now() - t0) / 1000)}s · generated by \`tools/eyeofra-huntbtcdeep.js\` (detectors: src/lib/eyeofra/advanced.js, data: tools/eyeofra-fetchbtcvol.js) · research only._`);
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`\nBTC ADV HUNT DONE: candidates=${all.length} perfectWF=${perfectWF.length} club65=${club65.length} club50=${club50.length}`);
  if (championPerfect) console.log(`PERFECT-DEEPEST ${championPerfect.tf} ${championPerfect.kind} ${championPerfect.mode} ${championPerfect.planR}R wfN=${championPerfect.wfPooled.closed} expTRIPLE=${fx(championPerfect.wfPooled.expTRIPLE)}`);
  if (championWF) console.log(`TOP1-WF ${championWF.tf} ${championWF.kind} ${championWF.mode} ${championWF.planR}R wfWin=${pct(championWF.wfPooled.winRate)} wfN=${championWF.wfPooled.closed} wfExpTRIPLE=${fx(championWF.wfPooled.expTRIPLE)}`);
  console.log(`wrote ${OUT_MD}\nwrote ${OUT_JSON}`);
}

main();
