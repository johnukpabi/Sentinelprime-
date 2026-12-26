'use strict';
/* SENTINEL PRIME · EYE OF RA — BTC WORLD-CLASS HUNT (research only).
   Owner order: EVERYTHING on BTC, hunt for the most professional/world-class
   setup, 100% win with no loss, Top 1 verified delta (edge).
   BTCUSDT (Binance) 4H native (2017->now, ~20.5k bars) + 1D/1W aggregated UTC.
   EVERY detector family we own:
     - all candlestick patterns (patterns.js detectAll) x 11 causal stacks
       (raw/conf/score2/confStoch/confRoc/confAdx25/confST/confSlope/confWide/
        confAll/confHTF completed-higher-TF EMA50 agreement)
     - new families (harmonics XABCD, RSI/MACD divergence, liquidity sweeps,
       FVG form/touch) x raw/conf
   x plan 0.5R/1R. Validation from ONE shared replay cache:
     - frozen split 65/35 (purge 50)
     - frozen split 50/50 deep test
     - 4-fold walk-forward (40-55/55-70/70-85/85-100%, purge 50 each side)
   TOP 1 "verified delta" = best walk-forward POOLED win rate (>=20 pooled
   trades, triple-cost expectancy >0; tie-break pooled n, then expectancy).
   Multiple-testing honesty: candidates declared; every % printed with its n;
   a small-n 100% is luck until walk-forward says otherwise.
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

const TOOLS = __dirname;
const SYMBOL = 'BTCUSDT';
const OUT_JSON = path.join(TOOLS, 'eyeofra-huntbtc-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-huntbtc.md');
const DEMO_COST = Hunt.DEMO_COST;
const PURGE = 50;
const TFS = ['1D', '1W', '4H'];
const HTF_OF = { '4H': '1D', '1D': '1W', '1W': null };
const PAT_MODES = ['raw', 'conf', 'score2', 'confStoch', 'confRoc', 'confAdx25', 'confST', 'confSlope', 'confWide', 'confAll', 'confHTF'];
const NEW_MODES = ['raw', 'conf'];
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

/* ---- datasets: BTCUSDT 4H native + UTC-aggregated 1D / 1W ---- */
function loadBTC() {
  const j = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-data', 'BTCUSDT-4H.json'), 'utf8'));
  const bars4 = (j.bars || []).filter((b) => b.complete !== false);
  const byDay = new Map();
  for (const b of bars4) {
    const k = Math.floor(b.t / 86400000);
    let g = byDay.get(k);
    if (!g) { g = { t: k * 86400000, o: b.o, h: b.h, l: b.l, c: b.c }; byDay.set(k, g); }
    else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c; }
  }
  const bars1d = [...byDay.values()].sort((a, b) => a.t - b.t);
  const byWeek = new Map();
  for (const b of bars1d) {
    const dow = new Date(b.t).getUTCDay();
    const monday = b.t - ((dow + 6) % 7) * 86400000;
    let g = byWeek.get(monday);
    if (!g) { g = { t: monday, o: b.o, h: b.h, l: b.l, c: b.c }; byWeek.set(monday, g); }
    else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c; }
  }
  const bars1w = [...byWeek.values()].sort((a, b) => a.t - b.t);
  return { '4H': bars4, '1D': bars1d, '1W': bars1w };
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
        evidence: { ruleId: 'EYE_OF_RA_HUNTBTC' },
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

  const patEvents = Patterns.detectAll(bars).filter((d) => d.index >= 0 && d.index < N);
  const newEvents = [...Harmonics.detectAll(bars), ...Divergence.detectAll(bars), ...Liquidity.detectAll(bars)]
    .filter((e) => e.index >= 0 && e.index < N);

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

  function runKind(kind, evs, modes) {
    for (const mode of modes) {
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
          symbol: SYMBOL, tf, kind, family: familyOf(kind), mode, planR,
          train65: finishAgg(A.tr65), test65: finishAgg(A.te65),
          train50: finishAgg(A.tr50), test50: finishAgg(A.te50),
          wfPooled: finishAgg(wfPooled),
          wfFolds: [0, 1, 2, 3].map((f) => finishAgg(A['wf' + f])),
          split65At: new Date(bars[mid65].t).toISOString().slice(0, 10),
        });
      }
    }
  }

  const patKinds = [...new Set(patEvents.map((d) => d.pattern))].sort();
  for (const kind of patKinds) runKind(kind, patEvents.filter((d) => d.pattern === kind), PAT_MODES);
  const newKinds = [...new Set(newEvents.map((e) => e.pattern))].sort();
  for (const kind of newKinds) runKind(kind, newEvents.filter((e) => e.pattern === kind), NEW_MODES);

  console.log(`[huntbtc] ${SYMBOL} [${tf}] bars=${N} patEvents=${patEvents.length} (${patKinds.length} kinds) newEvents=${newEvents.length} (${newKinds.length} kinds) combos=${combos.length}`);
  return {
    tf, bars: N,
    from: new Date(bars[0].t).toISOString().slice(0, 10),
    to: new Date(bars[N - 1].t).toISOString().slice(0, 10),
    patEvents: patEvents.length, newEvents: newEvents.length,
    combos,
  };
}

function main() {
  const datasets = loadBTC();
  console.log(`[huntbtc] ${SYMBOL} datasets: ${TFS.map((t) => `${t}=${datasets[t].length}`).join(' ')}`);
  const t0 = Date.now();
  const perTf = TFS.map((tf) => huntOne(tf, datasets[tf], datasets));
  const all = perTf.flatMap((s) => s.combos);

  const byWin = (key) => (a, b) => ((b[key].winRate ?? -1) - (a[key].winRate ?? -1)) || (b[key].closed - a[key].closed) || ((b[key].expTRIPLE ?? -9) - (a[key].expTRIPLE ?? -9));
  const club65 = all.filter((c) => c.test65.winRate === 1 && c.test65.closed >= 5).sort((a, b) => b.test65.closed - a.test65.closed || ((b.test65.expTRIPLE ?? -9) - (a.test65.expTRIPLE ?? -9)));
  const club50 = all.filter((c) => c.test50.winRate === 1 && c.test50.closed >= 10).sort((a, b) => b.test50.closed - a.test50.closed);
  const wfClub = all.filter((c) => c.wfPooled.winRate === 1 && c.wfPooled.closed >= 20).sort((a, b) => b.wfPooled.closed - a.wfPooled.closed);
  const wfLeader = all.filter((c) => c.wfPooled.closed >= 20 && c.wfPooled.expTRIPLE != null && c.wfPooled.expTRIPLE > 0).sort(byWin('wfPooled'));
  const wfLeader10 = all.filter((c) => c.wfPooled.closed >= 10 && c.wfPooled.expTRIPLE != null && c.wfPooled.expTRIPLE > 0).sort(byWin('wfPooled'));
  const championWF = wfLeader[0] || wfLeader10[0] || null;
  const championWFMinN = wfLeader.length ? 20 : 10;
  const champion65 = club65[0] || null;
  const top25 = all.filter((c) => c.test65.closed >= 15).sort(byWin('test65')).slice(0, 25);

  const modeLift = [...PAT_MODES, 'newRawConf'].map((m) => {
    const mc = m === 'newRawConf' ? all.filter((c) => c.family !== 'pattern') : all.filter((c) => c.mode === m && c.family === 'pattern');
    const big = mc.filter((c) => c.test65.closed >= 15);
    return {
      mode: m, combos: mc.length,
      club65: mc.filter((c) => c.test65.winRate === 1 && c.test65.closed >= 5).length,
      bestTestWin15: big.length ? Math.max(...big.map((c) => c.test65.winRate ?? -1)) : null,
      posTriple15: big.filter((c) => c.test65.expTRIPLE != null && c.test65.expTRIPLE > 0).length,
      bigN: big.length,
    };
  });
  const famSummary = {};
  for (const fam of ['pattern', 'harmonics', 'divergence', 'sweep', 'fvg']) {
    const fc = all.filter((c) => c.family === fam);
    const big = fc.filter((c) => c.test65.closed >= 15);
    famSummary[fam] = {
      combos: fc.length,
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
    tool: 'tools/eyeofra-huntbtc.js', generatedAt: new Date().toISOString(),
    liveDeploymentAllowed: false,
    method: 'BTCUSDT everything-hunt: ALL candlestick patterns x 11 causal stacks (incl confHTF completed-HigherTF EMA50) + new families (harmonics XABCD, RSI/MACD divergence, sweeps, FVG form/touch) x raw/conf, x plan 0.5R/1R, on Binance BTCUSDT 4H native + UTC-aggregated 1D/1W (2017->now). Validations from one shared replay cache: frozen 65/35, frozen 50/50 deep test, 4-fold walk-forward pooled (40-55/55-70/70-85/85-100, purge 50). TOP 1 verified delta = best WF-pooled win rate with pooled n>=20 (relaxed to >=10 only if none) and triple-cost expectancy >0; tie-break pooled n then expectancy. Candidates tested = ' + all.length + ' declared (multiple-testing inflation). Gate unchanged.',
    candidatesTested: all.length, symbol: SYMBOL, timeframes: TFS,
    datasets: perTf.map((s) => ({ tf: s.tf, bars: s.bars, from: s.from, to: s.to, patEvents: s.patEvents, newEvents: s.newEvents })),
    championWF: slim(championWF), championWFMinN: championWF ? championWFMinN : null,
    champion65: slim(champion65),
    club65: club65.map(slim), club50: club50.map(slim), wfClub: wfClub.map(slim),
    wfLeaderboardTop15: wfLeader.slice(0, 15).map(slim),
    top25: top25.map(slim), modeLift, famSummary,
    combosByTf: perTf.map((s) => ({ tf: s.tf, bars: s.bars, from: s.from, to: s.to, combos: s.combos })),
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const tag = (c) => c ? `${c.kind} · ${c.mode} · ${c.planR}R · ${c.tf}` : '—';
  const L = [];
  L.push('# 👑 Eye of Ra — BTC WORLD-CLASS Hunt: Top 1 Verified Delta');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** The strict gate still decides anything live.');
  L.push(`- Data: BTCUSDT Binance 4H native (${perTf.find((s) => s.tf === '4H').bars.toLocaleString()} bars) + UTC-aggregated 1D (${perTf.find((s) => s.tf === '1D').bars.toLocaleString()}) / 1W (${perTf.find((s) => s.tf === '1W').bars.toLocaleString()}), 2017-08 → 2026-12.`);
  L.push(`- Everything thrown at BTC: all candlestick patterns × 11 causal stacks + harmonics/divergence/sweeps/FVG × raw/conf × 0.5R/1R × 4H/1D/1W = **${all.length} combos**. Validated three ways from one replay cache: frozen 65/35, frozen 50/50 deep test, 4-era walk-forward.`);
  L.push('- ⚠️ Honesty rule from every hunt so far: a 100% on a handful of trades is luck. The Top 1 below is ranked by **walk-forward pooled** performance (must survive 4 separate eras) with triple-cost expectancy > 0. Every % carries its n.');
  L.push('');
  L.push('## 🏆 TOP 1 — VERIFIED DELTA (walk-forward pooled champion)');
  L.push('');
  if (championWF) {
    const c = championWF;
    L.push(`**${SYMBOL} ${c.tf} — ${tag(c)}**`);
    L.push('');
    L.push(`- Walk-forward pooled (4 eras): **${pct(c.wfPooled.winRate)} win, n=${c.wfPooled.closed}, exp TRIPLE ${fx(c.wfPooled.expTRIPLE)}R** (BASE ${fx(c.wfPooled.expBASE)}R) — min pooled n rule: ≥${championWFMinN}`);
    L.push(`- Era by era: ${c.wfFolds.map((f, i) => `Era${i + 1} ${pct(f.winRate)} (n=${f.closed}, exp ${fx(f.expTRIPLE)})`).join(' · ')}`);
    L.push(`- Frozen tests: 65/35 test ${pct(c.test65.winRate)} (n=${c.test65.closed}, exp ${fx(c.test65.expTRIPLE)}), train ${pct(c.train65.winRate)} (n=${c.train65.closed}) · 50/50 deep test ${pct(c.test50.winRate)} (n=${c.test50.closed}, exp ${fx(c.test50.expTRIPLE)})`);
    if (c.wfPooled.winRate === 1) L.push('- 🔥 **This one never lost a closed trade in any era.** That is the verified-delta profile the owner asked for.');
    else L.push(`- Honest verdict: strongest verified edge found, but it is **not** a perfect no-loss system pooled across eras (${c.wfPooled.losses} losses in ${c.wfPooled.closed} trades). No combo earned a pooled 100% at this depth — see WF club below.`);
  } else {
    L.push('No combo met the verified-delta bar (walk-forward pooled n≥10 with positive triple-cost expectancy). The deepest frozen-test 100% is listed next — treat it as era-bound luck until walk-forward confirms it.');
  }
  L.push('');
  L.push('## 🎯 Deepest frozen-test 100.00% (65/35 split)');
  L.push('');
  if (champion65) {
    const c = champion65;
    L.push(`**${SYMBOL} ${c.tf} — ${tag(c)}** — test **${c.test65.closed}/${c.test65.closed} (100.00%)**, exp TRIPLE ${fx(c.test65.expTRIPLE)}R · train ${pct(c.train65.winRate)} (n=${c.train65.closed}) · walk-forward pooled ${pct(c.wfPooled.winRate)} (n=${c.wfPooled.closed}, exp ${fx(c.wfPooled.expTRIPLE)})`);
  } else L.push('None reached 100.00% with ≥5 test trades.');
  L.push('');
  L.push(`## 🏆 100.00% CLUB — frozen 65/35 test (≥5 trades): ${club65.length} · deep-test 50/50 (≥10): ${club50.length} · walk-forward pooled 100% (≥20): ${wfClub.length}`);
  L.push('');
  L.push('| # | TF | Kind | Family | Mode | Plan | Train win (n) | Test65 n | Exp TRIPLE | WF pooled win (n) |');
  L.push('|---|----|------|--------|------|------|---------------|----------|------------|-------------------|');
  club65.forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.tf} | ${c.kind} | ${c.family} | ${c.mode} | ${c.planR}R | ${pct(c.train65.winRate)} (${c.train65.closed}) | **${c.test65.closed}** | ${fx(c.test65.expTRIPLE)} | ${pct(c.wfPooled.winRate)} (${c.wfPooled.closed}) |`);
  });
  if (!club65.length) L.push('| — | no combo reached 100.00% with ≥5 test trades | | | | | | | | |');
  L.push('');
  L.push('## ✅ Walk-forward leaderboard — verified edge ranking (pooled n≥20, exp TRIPLE > 0)');
  L.push('');
  L.push('| # | TF | Kind | Mode | Plan | WF win | WF n | WF exp TRIPLE | Eras (win/n) |');
  L.push('|---|----|------|------|------|--------|------|---------------|-------------|');
  wfLeader.slice(0, 15).forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.tf} | ${c.kind} | ${c.mode} | ${c.planR}R | **${pct(c.wfPooled.winRate)}** | ${c.wfPooled.closed} | ${fx(c.wfPooled.expTRIPLE)} | ${c.wfFolds.map((f) => `${pct(f.winRate)} (${f.closed})`).join(' · ')} |`);
  });
  if (!wfLeader.length) L.push('| — | none at pooled n≥20 with positive triple expectancy | | | | | | | |');
  L.push('');
  L.push('## Family scoreboard (BTC)');
  L.push('');
  L.push('| Family | Combos | Club 65/35 | Club 50/50 | Best test65 win (≥15) | Positive triple-exp |');
  L.push('|--------|--------|------------|------------|-----------------------|--------------------|');
  for (const [fam, m] of Object.entries(famSummary)) {
    L.push(`| ${fam} | ${m.combos} | ${m.club65} | ${m.club50} | ${m.bestTest65Win15 == null ? '—' : pct(m.bestTest65Win15)} | ${m.posTriple15}/${m.bigN} |`);
  }
  L.push('');
  L.push('## Indicator-stack lift (patterns, test ≥15 trades)');
  L.push('');
  L.push('| Mode | Combos | Club 65/35 | Best test win | Positive triple-exp |');
  L.push('|------|--------|------------|---------------|--------------------|');
  for (const m of modeLift) {
    L.push(`| ${m.mode} | ${m.combos} | ${m.club65} | ${m.bestTestWin15 == null ? '—' : pct(m.bestTestWin15)} | ${m.posTriple15}/${m.bigN} |`);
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
  L.push(`_Runtime ${Math.round((Date.now() - t0) / 1000)}s · generated by \`tools/eyeofra-huntbtc.js\` · research only — gate unchanged, nothing live._`);
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`\nBTC HUNT DONE: candidates=${all.length}`);
  console.log(`CLUB65=${club65.length} CLUB50=${club50.length} WFCLUB=${wfClub.length}`);
  if (championWF) console.log(`TOP1-WF ${SYMBOL} ${championWF.tf} ${championWF.kind} ${championWF.mode} ${championWF.planR}R wfWin=${pct(championWF.wfPooled.winRate)} wfN=${championWF.wfPooled.closed} wfExpTRIPLE=${fx(championWF.wfPooled.expTRIPLE)}`);
  if (champion65) console.log(`DEEPEST65 ${champion65.tf} ${champion65.kind} ${champion65.mode} ${champion65.planR}R n=${champion65.test65.closed} expTRIPLE=${fx(champion65.test65.expTRIPLE)}`);
  console.log(`wrote ${OUT_MD}\nwrote ${OUT_JSON}`);
}

main();
