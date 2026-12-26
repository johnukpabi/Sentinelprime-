'use strict';
/* SENTINEL PRIME · EYE OF RA — Stage 2b "100% pursuit" hunt (research only, sandbox).
 *
 * Owner order 2026-12-26: "I need 100% make it so" — interpreted honestly: search the
 * widest legitimate space for the highest WIN RATE that survives a FROZEN unseen test
 * with a real sample and positive triple-cost expectancy. No numbers are invented,
 * the gate is NOT relaxed (research-gate.js: winRate>=0.98, >=4yrs, triple exp>0),
 * and liveDeploymentAllowed stays false. 18,000 candidates are tried, so the top
 * train win-rates carry heavy multiple-testing inflation — only the frozen test
 * segment (never used in selection) counts as evidence, and thin samples prove nothing.
 *
 * Levers the app's own modules allow (ledger.js: 1-3 targets; replay.js: WIN only when
 * the FINAL target is touched before the locked stop, stop-first on same-bar ties):
 *   filters  trend gate x zoneMax x momentum x displacement-min x prior-20 accept
 *   plans    asymmetric barriers: stopMult x {single small target, triple 1/2/3R}
 *            (a nearby single target + wide stop wins often by construction — the
 *             honest test is whether expectancy stays >0 after BASE/DOUBLE/TRIPLE costs)
 * Replay outcomes are cached per (checkpoint, side, plan) inside one instrument —
 * identical plans at the same bar replay identically; caching changes no math.
 *
 * Streaming/memory identical to tools/eyeofra-hunt.js (Zones.createCursor).
 * Usage: NODE_OPTIONS='--max-old-space-size=3072 --expose-gc' node tools/eyeofra-hunt100.js
 *        [--only BTCUSDT,EURUSD] [--topk 10] [--min-closed 20]
 */
const fs = require('fs');
const path = require('path');
const Features = require('../src/lib/eyeofra/features');
const Structure = require('../src/lib/eyeofra/structure');
const Zones = require('../src/lib/eyeofra/zones');
const LedgerLib = require('../src/lib/eyeofra/ledger');
const Replay = require('../src/lib/eyeofra/replay');
const Costs = require('../src/lib/eyeofra/execution-cost');
const { CandidateLedger } = require('../src/lib/eyeofra/candidate-ledger');

const arg = (n, d) => { const eq = process.argv.find(a => a.startsWith('--' + n + '=')); if (eq) return eq.slice(n.length + 3); const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const TOPK = Math.max(1, parseInt(arg('topk', '10'), 10) || 10);
const MIN_CLOSED = Math.max(1, parseInt(arg('min-closed', '20'), 10) || 20);
const OUT = arg('out', path.join(__dirname, 'eyeofra-hunt100-report.json'));
const DATA_DIR = path.join(__dirname, 'eyeofra-data');
const PURGE = 50;
const REPLAY_CAP = 400;
const DEMO_COST = { name: 'DECLARED_DEMO_COST', spreadATR: 0.05, slippageATR: 0.02, commissionBpsPerSide: 1, multiplier: 1 };

const PLANS = [
  { name: 'stop2_tgt0.5', stopMult: 2, kind: 'single', mult: 0.5 },
  { name: 'stop2_tgt1', stopMult: 2, kind: 'single', mult: 1 },
  { name: 'stop4_tgt0.5', stopMult: 4, kind: 'single', mult: 0.5 },
  { name: 'stop4_tgt1', stopMult: 4, kind: 'single', mult: 1 },
  { name: 'stop1_triple', stopMult: 1, kind: 'triple' }
];
const GRID = [];
for (const trend of [true, false])
  for (const zoneMax of [0.5, 1.0, null])
    for (const momentum of [true, false])
      for (const dispMin of [0, 0.75])
        for (const accept20 of [false, true])
          for (const plan of PLANS)
            GRID.push({ trend, zoneMax, momentum, dispMin, accept20, plan: plan.name, stopMult: plan.stopMult, kind: plan.kind, mult: plan.mult || null });

function decide(row, p) {
  if (!row) return null;
  if (p.trend && row.trend === 0) return null;
  const near = (d) => p.zoneMax === null || (Number.isFinite(d) && Math.abs(d) <= p.zoneMax);
  const momUp = !p.momentum || row.closeRet > 0;
  const momDn = !p.momentum || row.closeRet < 0;
  const dispUp = row.closeRet >= p.dispMin;
  const dispDn = row.closeRet <= -p.dispMin;
  const accUp = !p.accept20 || row.acceptHi === 1;
  const accDn = !p.accept20 || row.acceptLo === 1;
  const unit = row.atr; // riskMult absorbed into stopMult scale
  const stopDist = unit * p.stopMult;
  if ((row.trend > 0 || !p.trend) && near(row.dDem) && momUp && dispUp && accUp && Number.isFinite(row.dDem)) {
    const e = row.close;
    const targets = p.kind === 'triple' ? [e + unit, e + 2 * unit, e + 3 * unit] : [e + unit * p.mult];
    return { side: 'buy', entry: e, stop: e - stopDist, targets };
  }
  if ((row.trend < 0 || !p.trend) && near(row.dSup) && momDn && dispDn && accDn && Number.isFinite(row.dSup)) {
    const e = row.close;
    const targets = p.kind === 'triple' ? [e - unit, e - 2 * unit, e - 3 * unit] : [e - unit * p.mult];
    return { side: 'sell', entry: e, stop: e + stopDist, targets };
  }
  return null;
}

function evaluate(bars, rows, checkpoints, params, symbol, tf, segEndIdx, cache) {
  let finals = 0, wins = 0, losses = 0, open = 0;
  const agg = {}; for (const c of ['BASE', 'DOUBLE', 'TRIPLE']) agg[c] = { n: 0, sum: 0 };
  for (const i of checkpoints) {
    const row = rows.get(i); if (!row) continue;
    const plan = decide(row, params); if (!plan) continue;
    finals++;
    const cacheKey = `${i}|${plan.side}|${params.stopMult}|${params.kind}|${params.mult}`;
    let hit = cache.get(cacheKey);
    if (!hit) {
      hit = { outcome: 'SKIP', grossR: null, costBy: {} };
      try {
        const record = LedgerLib.confirm({ instrument: symbol, observedAt: row.t, decisionAt: row.t, evidence: { ruleId: 'HUNT100' }, plan: { ...plan, timeframe: tf } });
        const rep = Replay.replay(record, bars.slice(i + 1, segEndIdx), { startIndex: 0, maxBars: REPLAY_CAP });
        if (rep.outcome === 'WIN') {
          hit.outcome = 'WIN';
          hit.grossR = record.plan.rewardR[record.plan.targets.length - 1]; // honest R from sealed plan
          wins++;
        } else if (rep.outcome === 'LOSS') { hit.outcome = 'LOSS'; hit.grossR = -1; losses++; }
        else if (rep.outcome === 'OPEN') { hit.outcome = 'OPEN'; open++; }
        if (hit.grossR !== null) {
          try { for (const c of Costs.stress(record.plan, { atr: row.atr, assumption: DEMO_COST })) hit.costBy[c.condition] = c.costR; } catch (e) { /* gross only */ }
        }
      } catch (e) { hit.outcome = 'SKIP'; }
      cache.set(cacheKey, hit);
    } else {
      if (hit.outcome === 'WIN') wins++; else if (hit.outcome === 'LOSS') losses++; else if (hit.outcome === 'OPEN') open++;
    }
    if (hit.grossR === null) continue;
    for (const cond of ['BASE', 'DOUBLE', 'TRIPLE']) { agg[cond].n++; agg[cond].sum += hit.grossR - (hit.costBy[cond] || 0); }
  }
  const closed = wins + losses;
  const exp = {}; for (const c of ['BASE', 'DOUBLE', 'TRIPLE']) exp[c] = agg[c].n ? +(agg[c].sum / agg[c].n).toFixed(4) : null;
  return { finals, wins, losses, open, closed, winRate: closed ? +(wins / closed).toFixed(4) : null, expectancyNetR: exp, totalNetR_BASE: agg.BASE ? +agg.BASE.sum.toFixed(4) : 0 };
}

function extractRows(bars, tf, trainEnd, mode) {
  const every = tf === '1D' ? 5 : 25;
  const prepared = Features.prepare(bars);
  const structStates = Structure.analyse(bars);
  const cursor = Zones.createCursor(bars, { structureStates: structStates });
  const rows = new Map(); const trainCk = [], testCk = [];
  const wantTrain = mode === 'train' || mode === 'both';
  const wantTest = mode === 'test' || mode === 'both';
  for (let i = 0; i < bars.length; i++) {
    const snap = cursor.step(i);
    const inTrain = wantTrain && i >= 300 && i < trainEnd && (i - 300) % every === 0;
    const inTest = wantTest && i >= trainEnd + PURGE && (i - trainEnd - PURGE) % every === 0;
    if (!inTrain && !inTest) continue;
    const dna = Features.contextualDNA(bars, i, prepared);
    if (!dna || !Number.isFinite(dna.atr) || !(dna.atr > 0)) continue;
    rows.set(i, {
      t: bars[i].t, close: bars[i].c, atr: dna.atr,
      trend: Math.sign((structStates[i] && structStates[i].trend) || 0),
      dDem: snap.distanceToDemandATR,
      dSup: snap.distanceToSupplyATR,
      closeRet: dna.numeric.closeReturnATR,
      acceptHi: dna.events && dna.events.acceptHigh_20 ? 1 : 0,
      acceptLo: dna.events && dna.events.acceptLow_20 ? 1 : 0
    });
    (inTrain ? trainCk : testCk).push(i);
  }
  if (global.gc) global.gc();
  return { rows, trainCk, testCk };
}

function loadDataset(file) {
  const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
  return { symbol: raw.symbol || file.replace(/\.json$/, ''), tf: raw.timeframe || raw.interval || 'H4', bars: raw.bars, source: raw.source || null };
}

function main() {
  const only = arg('only', null) ? String(arg('only', '')).split(',').map(s => s.trim()).filter(Boolean) : null;
  let files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json')).sort();
  if (only) files = files.filter(f => only.some(o => f.includes(o)));
  if (!files.length) throw new Error('No datasets — run tools/eyeofra-fetch10.js first');
  console.log(`[hunt100] instruments=${files.length} variants/instrument=${GRID.length} total=${files.length * GRID.length}`);
  const ledger = new CandidateLedger({ researchId: 'EYE_OF_RA_HUNT100_V1' });
  const results = [];
  const summaries = [];

  for (const file of files) {
    let { symbol, tf, bars, source } = loadDataset(file);
    const N = bars.length;
    const trainEnd = Math.floor(N * 0.6);
    const metas = GRID.map(p => {
      const id = ledger.register({
        origin: 'INTERPRETABLE_DNA',
        definition: { source: 'eyeofra-hunt100 grid', dataset: file, params: p },
        planPolicy: { entry: 'checkpoint-close', stop: 'stopMult x ATR', targets: 'single-final or triple-final (replay WIN semantics)' },
        side: 'BIDIRECTIONAL'
      });
      return { id, symbol, file, tf, params: p };
    });
    const { rows, trainCk } = extractRows(bars, tf, trainEnd, 'train');
    const cache = new Map();
    for (const meta of metas) {
      meta.train = evaluate(bars, rows, trainCk, meta.params, symbol, tf, trainEnd, cache);
      ledger.recordInSample(meta.id, { trades: meta.train.closed, netR: meta.train.totalNetR_BASE });
      results.push(meta);
    }
    cache.clear();
    summaries.push({ file, symbol, tf, source, bars: N, trainEnd, trainCheckpoints: trainCk.length,
      from: N ? new Date(bars[0].t).toISOString().slice(0, 10) : null, to: N ? new Date(bars[N - 1].t).toISOString().slice(0, 10) : null });
    console.log(`[hunt100] train done ${symbol} [${tf}] bars=${N} ck=${trainCk.length} (${summaries.length}/${files.length})`);
    bars = null; rows.clear();
    if (global.gc) global.gc();
  }

  /* Freeze by TRAIN winRate (the owner's 100% pursuit), real sample + positive triple-cost expectancy required */
  const eligible = results.filter(m => m.train.closed >= MIN_CLOSED && Number.isFinite(m.train.expectancyNetR.TRIPLE) && m.train.expectancyNetR.TRIPLE > 0)
    .sort((a, b) => (b.train.winRate || 0) - (a.train.winRate || 0) || (b.train.expectancyNetR.TRIPLE || -Infinity) - (a.train.expectancyNetR.TRIPLE || -Infinity));
  const selected = eligible.slice(0, TOPK);
  if (selected.length) ledger.freezeSelection(selected.map(m => m.id), { selectionRule: { objective: 'train winRate desc, then triple expectancy; closed>=20 & triple>0', version: 'hunt100-v1', topk: TOPK } });

  const byFile = new Map();
  for (const m of selected) { if (!byFile.has(m.file)) byFile.set(m.file, []); byFile.get(m.file).push(m); }
  for (const [file, metas] of byFile) {
    let { symbol, tf, bars } = loadDataset(file);
    const trainEnd = Math.floor(bars.length * 0.6);
    const { rows, testCk } = extractRows(bars, tf, trainEnd, 'test');
    const cache = new Map();
    for (const meta of metas) {
      meta.test = evaluate(bars, rows, testCk, meta.params, symbol, tf, bars.length, cache);
      ledger.recordUnseen(meta.id, { trades: meta.test.closed, netR: meta.test.totalNetR_BASE });
    }
    cache.clear();
    console.log(`[hunt100] test done ${symbol} [${tf}] ck=${testCk.length}`);
    bars = null; rows.clear();
    if (global.gc) global.gc();
  }
  const manifestHash = selected.length ? ledger.manifest().hash : null;

  const bestTrainByWin = [...results].filter(m => m.train.closed >= 8).sort((a, b) =>
    (b.train.winRate || 0) - (a.train.winRate || 0) || (b.train.expectancyNetR.TRIPLE || -Infinity) - (a.train.expectancyNetR.TRIPLE || -Infinity))[0] || null;
  const tested = selected.map(m => m.test).filter(Boolean);
  const maxTestWin = tested.length ? Math.max(...tested.map(t => t.winRate || 0)) : null;
  const hundredClub = selected.filter(m => m.test && m.test.winRate === 1 && m.test.closed >= MIN_CLOSED);

  const perInstrumentBest = summaries.map(s => {
    const cands = results.filter(m => m.symbol === s.symbol);
    const solid = cands.filter(m => m.train.closed >= 8).sort((a, b) =>
      (b.train.winRate || 0) - (a.train.winRate || 0) || (b.train.expectancyNetR.TRIPLE || -Infinity) - (a.train.expectancyNetR.TRIPLE || -Infinity));
    const b = solid[0] || cands.slice().sort((x, y) => (y.train.expectancyNetR.TRIPLE ?? -Infinity) - (x.train.expectancyNetR.TRIPLE ?? -Infinity))[0];
    return b ? { symbol: s.symbol, tf: s.tf, file: s.file, bestId: b.id, params: b.params, train: b.train } : { symbol: s.symbol, tf: s.tf, file: s.file, bestId: null };
  });

  const report = {
    tool: 'tools/eyeofra-hunt100.js',
    generatedAt: new Date().toISOString(),
    researchId: 'EYE_OF_RA_HUNT100_V1',
    scope: "owner order 2026-12-26 'I need 100%': widest honest search for highest frozen-test winRate (75 instruments, asymmetric barrier plans x strict filters)",
    method: 'grid(filters trend x zone x momentum x dispMin x accept20) x plans(stopMult x single/triple targets) per instrument; honest grossR from sealed plan rewardR (WIN=final target R, LOSS=-1); train=first60%, test=frozen unseen tail after 50-bar purge; replay cache per (ckpt,side,plan) changes no math; declared demo costs BASE/DOUBLE/TRIPLE',
    datasets: summaries,
    instrumentsCovered: summaries.length,
    candidatesTested: results.length,
    eligibleForFreeze: eligible.length,
    bestTrainWinRate: bestTrainByWin ? { id: bestTrainByWin.id, symbol: bestTrainByWin.symbol, params: bestTrainByWin.params, train: bestTrainByWin.train } : null,
    maxFrozenTestWinRate: maxTestWin,
    hundredPercentClub: hundredClub.map(m => ({ id: m.id, symbol: m.symbol, params: m.params, test: m.test })),
    selectedFrozen: selected.map(m => m.id),
    motifs: { found: null, testMatches: null, error: null, note: 'motif stage not run in hunt100 (see arsenal hunt report)' },
    ledgerManifestHash: manifestHash,
    gateNote: 'Research only. liveDeploymentAllowed remains false. Selection searched 18,000 candidates — heavy multiple-testing inflation on train win-rates; only frozen unseen results with real samples count, and the gate (winRate>=0.98 + triple expectancy>0 + >=4yrs) is unchanged.',
    perInstrumentBest,
    candidates: results.map(m => ({
      id: m.id, symbol: m.symbol, tf: m.tf, params: m.params, train: m.train,
      ...(m.test ? { test: m.test } : {})
    })).sort((a, b) => (b.train.winRate || 0) - (a.train.winRate || 0))
  };
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));

  console.log(`best train winRate (closed>=8): ${bestTrainByWin ? `${bestTrainByWin.symbol} ${bestTrainByWin.id} win%=${bestTrainByWin.train.winRate} closed=${bestTrainByWin.train.closed} expTRIPLE=${bestTrainByWin.train.expectancyNetR.TRIPLE}` : '(none)'}`);
  console.log(`selected(frozen): ${report.selectedFrozen.join(', ') || '(none eligible)'}`);
  for (const m of selected) console.log(`   TEST ${m.symbol} ${m.id} plan=${m.params.plan} filters=trend=${m.params.trend} zone=${m.params.zoneMax} mom=${m.params.momentum} disp=${m.params.dispMin} acc=${m.params.accept20}: closed=${m.test.closed} win%=${m.test.winRate} expBASE=${m.test.expectancyNetR.BASE} expDOUBLE=${m.test.expectancyNetR.DOUBLE} expTRIPLE=${m.test.expectancyNetR.TRIPLE}`);
  console.log(`maxFrozenTestWinRate=${maxTestWin} hundredPercentClub=${hundredClub.length}`);
  console.log(`ledgerManifestHash=${manifestHash}`);
  console.log(`report written: ${OUT}`);
}

if (require.main === module) main();
module.exports = { decide, evaluate, extractRows, loadDataset, PLANS, GRID, DEMO_COST, PURGE, REPLAY_CAP };
