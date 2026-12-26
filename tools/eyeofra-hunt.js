'use strict';
/* SENTINEL PRIME · EYE OF RA — Stage 2 candidate hunter, ARSENAL edition (research only, sandbox).
 *
 * Owner order 2026-12-26: 10yrs+ backtest over ALL 54 app instruments and more.
 * Reads every dataset in tools/eyeofra-data/ (built by tools/eyeofra-fetch10.js:
 * app D98 LIST 51 OANDA + BTC/ETH/SOL, plus extras = 75 instruments; crypto 4H
 * full listing history, tradfi daily 2013->now until OANDA-token 4H fills the 51).
 *
 * Method (unchanged discipline, streaming memory):
 *   features.prepare/contextualDNA — Candle DNA at each checkpoint (app modules)
 *   structure.analyse / zones.analyse — causal context, same defaults as engine.js
 *   ledger.confirm + replay.replay — locked plans, conservative replay
 *   execution-cost.stress — declared BASE/DOUBLE/TRIPLE costs
 *   candidate-ledger — register ALL candidates -> in-sample (train) -> freezeSelection
 *                      -> unseen test reloaded per survivor file (selection frozen first)
 * Chronology: train = first 60% of each dataset; test = frozen unseen tail after a
 * 50-bar purge gap. Datasets are processed ONE AT A TIME and released (bars/rows
 * nulled + gc) so 75 long histories fit the sandbox heap. Per-instrument best-train
 * table proves coverage of every instrument. Motif stage optional (--motifs=app3).
 * liveDeploymentAllowed remains false — this hunter cannot promote anything.
 *
 * Usage: node tools/eyeofra-hunt.js [--every N] [--topk 5] [--only BTCUSDT,EURUSD]
 *        [--motifs=app3] [--out tools/eyeofra-hunt-report.json]
 * Heap:  NODE_OPTIONS='--max-old-space-size=3072 --expose-gc' node tools/eyeofra-hunt.js
 */
const fs = require('fs');
const path = require('path');
const Features = require('../src/lib/eyeofra/features');
const Structure = require('../src/lib/eyeofra/structure');
const Zones = require('../src/lib/eyeofra/zones');
const LedgerLib = require('../src/lib/eyeofra/ledger');
const Replay = require('../src/lib/eyeofra/replay');
const Costs = require('../src/lib/eyeofra/execution-cost');
const MD = require('../src/lib/eyeofra/motif-discovery');
const { CandidateLedger } = require('../src/lib/eyeofra/candidate-ledger');

const arg = (n, d) => { const eq = process.argv.find(a => a.startsWith('--' + n + '=')); if (eq) return eq.slice(n.length + 3); const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const EVERY_ARG = arg('every', null) ? Math.max(1, parseInt(arg('every', '25'), 10) || 25) : null;
const TOPK = Math.max(1, parseInt(arg('topk', '5'), 10) || 5);
const OUT = arg('out', path.join(__dirname, 'eyeofra-hunt-report.json'));
const DATA_DIR = path.join(__dirname, 'eyeofra-data');
const PURGE = 50;
const REPLAY_CAP = 400;
const DEMO_COST = { name: 'DECLARED_DEMO_COST', spreadATR: 0.05, slippageATR: 0.02, commissionBpsPerSide: 1, multiplier: 1 };
const MOTIF_CAP = Math.max(500, parseInt(arg('motif-bars', '6000'), 10) || 6000);

const GRID = [];
for (const trend of [true, false])
  for (const zoneMax of [0.75, 1.0, 1.5, null])
    for (const momentum of [true, false])
      for (const riskMult of [1.0, 1.5])
        GRID.push({ trend, zoneMax, momentum, riskMult });

function decide(row, p) {
  if (!row) return null;
  const near = (d) => p.zoneMax === null || (Number.isFinite(d) && Math.abs(d) <= p.zoneMax);
  const momUp = !p.momentum || row.closeRet > 0;
  const momDn = !p.momentum || row.closeRet < 0;
  if (p.trend && row.trend === 0) return null;
  if ((row.trend > 0 || !p.trend) && near(row.dDem) && momUp && Number.isFinite(row.dDem)) {
    const risk = p.riskMult * row.atr, e = row.close;
    return { side: 'buy', entry: e, stop: e - risk, targets: [e + risk, e + 2 * risk, e + 3 * risk] };
  }
  if ((row.trend < 0 || !p.trend) && near(row.dSup) && momDn && Number.isFinite(row.dSup)) {
    const risk = p.riskMult * row.atr, e = row.close;
    return { side: 'sell', entry: e, stop: e + risk, targets: [e - risk, e - 2 * risk, e - 3 * risk] };
  }
  return null;
}

function evaluate(bars, rows, checkpoints, params, symbol, tf, segEndIdx) {
  let finals = 0, wins = 0, losses = 0, open = 0;
  const agg = {}; for (const c of ['BASE', 'DOUBLE', 'TRIPLE']) agg[c] = { n: 0, sum: 0 };
  for (const i of checkpoints) {
    const row = rows.get(i); if (!row) continue;
    const plan = decide(row, params); if (!plan) continue;
    finals++;
    let record;
    try {
      record = LedgerLib.confirm({ instrument: symbol, observedAt: row.t, decisionAt: row.t, evidence: { ruleId: 'HUNT' }, plan: { ...plan, timeframe: tf } });
    } catch (e) { continue; }
    let rep;
    try { rep = Replay.replay(record, bars.slice(i + 1, segEndIdx), { startIndex: 0, maxBars: REPLAY_CAP }); }
    catch (e) { continue; }
    let grossR = null;
    if (rep.outcome === 'WIN') { grossR = rep.targetHits && rep.targetHits.length ? Math.max(...rep.targetHits) + 1 : 3; wins++; }
    else if (rep.outcome === 'LOSS') { grossR = -1; losses++; }
    else if (rep.outcome === 'OPEN') { open++; }
    else continue;
    if (grossR === null) continue;
    let costBy = {};
    try { for (const c of Costs.stress(record.plan, { atr: row.atr, assumption: DEMO_COST })) costBy[c.condition] = c.costR; } catch (e) { /* costs unavailable: gross only */ }
    for (const cond of ['BASE', 'DOUBLE', 'TRIPLE']) { agg[cond].n++; agg[cond].sum += grossR - (costBy[cond] || 0); }
  }
  const closed = wins + losses;
  const exp = {}; for (const c of ['BASE', 'DOUBLE', 'TRIPLE']) exp[c] = agg[c].n ? +(agg[c].sum / agg[c].n).toFixed(4) : null;
  return { finals, wins, losses, open, closed, winRate: closed ? +(wins / closed).toFixed(4) : null, expectancyNetR: exp, totalNetR_BASE: agg.BASE ? +agg.BASE.sum.toFixed(4) : 0 };
}

/* Causal prefix analysis for the whole file, DNA rows only at wanted checkpoints.
 * Structure/zone state arrays are released before return (OOM fix, kept). */
function extractRows(bars, tf, trainEnd, mode) {
  const every = EVERY_ARG || (tf === '1D' ? 5 : 25);
  const prepared = Features.prepare(bars);
  const structStates = Structure.analyse(bars);
  /* Zones.analyse snapshots every zone at every bar — OOM on 10yr histories.
     The library's streaming cursor preserves the exact causal rules while
     retaining only current zone state (verified: 20,491 bars in ~17s / 63MB). */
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
      closeRet: dna.numeric.closeReturnATR
    });
    (inTrain ? trainCk : testCk).push(i);
  }
  if (global.gc) global.gc();
  return { rows, trainCk, testCk };
}

function loadDataset(file) {
  const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
  return { raw, symbol: raw.symbol || file.replace(/\.json$/, ''), tf: raw.timeframe || raw.interval || 'H4', bars: raw.bars, source: raw.source || null };
}

function main() {
  const only = arg('only', null) ? String(arg('only', '')).split(',').map(s => s.trim()).filter(Boolean) : null;
  let files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json')).sort();
  if (only) files = files.filter(f => only.some(o => f.includes(o)));
  if (!files.length) throw new Error('No datasets in ' + DATA_DIR + ' — run tools/eyeofra-fetch10.js first');
  const ledger = new CandidateLedger({ researchId: 'EYE_OF_RA_ARSENAL_V1' });
  const results = [];
  const summaries = [];

  /* Phase 1: register + train-evaluate every candidate, one dataset at a time */
  for (const file of files) {
    let { symbol, tf, bars, source } = loadDataset(file);
    const N = bars.length;
    const trainEnd = Math.floor(N * 0.6);
    const metas = GRID.map(p => {
      const id = ledger.register({
        origin: 'INTERPRETABLE_DNA',
        definition: { source: 'eyeofra-hunt arsenal v2', dataset: file, params: p },
        planPolicy: { entry: 'checkpoint-close', stop: 'risk-multiple-atr', targets: '1R/2R/3R' },
        side: 'BIDIRECTIONAL'
      });
      return { id, symbol, file, tf, params: p };
    });
    const { rows, trainCk } = extractRows(bars, tf, trainEnd, 'train');
    for (const meta of metas) {
      meta.train = evaluate(bars, rows, trainCk, meta.params, symbol, tf, trainEnd);
      ledger.recordInSample(meta.id, { trades: meta.train.closed, netR: meta.train.totalNetR_BASE });
      results.push(meta);
    }
    summaries.push({ file, symbol, tf, source, bars: N, trainEnd, trainCheckpoints: trainCk.length,
      from: N ? new Date(bars[0].t).toISOString().slice(0, 10) : null, to: N ? new Date(bars[N - 1].t).toISOString().slice(0, 10) : null });
    console.log(`[hunt] train done ${symbol} [${tf}] bars=${N} ck=${trainCk.length} (${summaries.length}/${files.length})`);
    bars = null; rows.clear();
    if (global.gc) global.gc();
  }

  /* Freeze selection BEFORE any test-segment bar is evaluated (top-K by train BASE expectancy) */
  const eligible = results.filter(m => m.train.closed >= 8).sort((a, b) =>
    (b.train.expectancyNetR.BASE || -Infinity) - (a.train.expectancyNetR.BASE || -Infinity) ||
    (b.train.winRate || 0) - (a.train.winRate || 0));
  const selected = eligible.slice(0, TOPK);
  if (selected.length) ledger.freezeSelection(selected.map(m => m.id), { selectionRule: { objective: 'train expectancy BASE, closed>=8', version: 'arsenal-v2', topk: TOPK } });

  /* Phase 2: reload each survivor's file once, extract test rows only, unseen-test */
  const byFile = new Map();
  for (const m of selected) { if (!byFile.has(m.file)) byFile.set(m.file, []); byFile.get(m.file).push(m); }
  for (const [file, metas] of byFile) {
    let { symbol, tf, bars } = loadDataset(file);
    const trainEnd = Math.floor(bars.length * 0.6);
    const { rows, testCk } = extractRows(bars, tf, trainEnd, 'test');
    for (const meta of metas) {
      meta.test = evaluate(bars, rows, testCk, meta.params, symbol, tf, bars.length);
      ledger.recordUnseen(meta.id, { trades: meta.test.closed, netR: meta.test.totalNetR_BASE });
    }
    console.log(`[hunt] test done ${symbol} [${tf}] ck=${testCk.length}`);
    bars = null; rows.clear();
    if (global.gc) global.gc();
  }
  const manifestHash = selected.length ? ledger.manifest().hash : null;

  /* Motif discovery (optional, annotations only): app crypto train slices, capped tail */
  let motifs = { found: null, testMatches: null, error: null, note: 'skipped (pass --motifs=app3 to run on BTC/ETH/SOL train slices)' };
  if (arg('motifs', null) === 'app3') {
    try {
      const series = [], testSeries = [];
      for (const pair of ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']) {
        const f = DATA_DIR + '/' + pair + '-4H.json';
        if (!fs.existsSync(f)) continue;
        const raw = JSON.parse(fs.readFileSync(f, 'utf8'));
        const te = Math.floor(raw.bars.length * 0.6);
        series.push({ instrument: pair, timeframe: 'H4', bars: raw.bars.slice(Math.max(0, te - MOTIF_CAP), te) });
        testSeries.push({ instrument: pair, timeframe: 'H4', bars: raw.bars.slice(te) });
      }
      const lib = MD.discover(series, { lengths: [2, 3], minOccurrences: 30, maxFeatures: 32 });
      const perSymbol = {}; let hitsTotal = 0;
      for (const s of testSeries) { const hits = MD.match(lib, s); perSymbol[s.instrument] = hits.length; hitsTotal += hits.length; }
      motifs = { found: lib.motifs.length, testMatches: hitsTotal, perSymbol, note: `train tail cap ${MOTIF_CAP} bars/symbol; match = library semantics at final test bar` };
    } catch (e) { motifs.error = String(e.message || e).slice(0, 200); }
  }

  /* Per-instrument best (train) — coverage proof for every instrument in the arena */
  const perInstrumentBest = summaries.map(s => {
    const cands = results.filter(m => m.symbol === s.symbol).sort((a, b) =>
      (b.train.expectancyNetR.BASE || -Infinity) - (a.train.expectancyNetR.BASE || -Infinity));
    const b = cands[0];
    return b ? { symbol: s.symbol, tf: s.tf, file: s.file, bestId: b.id, params: b.params, train: b.train } : { symbol: s.symbol, tf: s.tf, file: s.file, bestId: null };
  });

  const report = {
    tool: 'tools/eyeofra-hunt.js',
    generatedAt: new Date().toISOString(),
    researchId: 'EYE_OF_RA_ARSENAL_V1',
    scope: "owner order 2026-12-26: 10yrs+ backtest, all 54 app instruments + more (D98 LIST 51 OANDA + BTC/ETH/SOL + extras)",
    method: 'grid(trend x zoneMax x momentum x riskMult) on causal DNA/structure/zones per instrument; train=first60%, test=frozen unseen tail after 50-bar purge; replay cap 400; declared demo costs; grossR conv: WIN=maxHit+1, LOSS=-1, OPEN excluded; streaming per-dataset',
    datasets: summaries,
    instrumentsCovered: summaries.length,
    candidatesTested: results.length,
    selectedFrozen: selected.map(m => m.id),
    motifs,
    ledgerManifestHash: manifestHash,
    gateNote: 'Research only. liveDeploymentAllowed remains false (research-gate.js). Survivors still require real OOS evidence expansion + Sentinel review + John approval; multiple-testing across grid x instruments is NOT forgiven by this report.',
    perInstrumentBest,
    candidates: results.map(m => ({
      id: m.id, symbol: m.symbol, tf: m.tf, params: m.params, train: m.train,
      ...(m.test ? { test: m.test } : {})
    })).sort((a, b) => (b.train.expectancyNetR.BASE || -Infinity) - (a.train.expectancyNetR.BASE || -Infinity))
  };
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));

  for (const pb of perInstrumentBest) {
    if (pb.bestId) console.log(`BEST ${pb.symbol} [${pb.tf}] ${pb.bestId} trend=${pb.params.trend} zone=${pb.params.zoneMax} mom=${pb.params.momentum} risk=${pb.params.riskMult} | train closed=${pb.train.closed} win%=${pb.train.winRate} expBASE=${pb.train.expectancyNetR.BASE} expTRIPLE=${pb.train.expectancyNetR.TRIPLE}`);
    else console.log(`BEST ${pb.symbol} [${pb.tf}] (no candidate)`);
  }
  console.log(`selected(frozen): ${report.selectedFrozen.join(', ') || '(none eligible)'}`);
  for (const m of selected) console.log(`   TEST ${m.symbol} ${m.id}: closed=${m.test.closed} win%=${m.test.winRate} expBASE=${m.test.expectancyNetR.BASE} expDOUBLE=${m.test.expectancyNetR.DOUBLE} expTRIPLE=${m.test.expectancyNetR.TRIPLE}`);
  console.log(`motifs: found=${motifs.found} testMatches=${motifs.testMatches ?? '-'}${motifs.error ? ' error=' + motifs.error : ''}`);
  console.log(`ledgerManifestHash=${manifestHash}`);
  console.log(`report written: ${OUT}`);
}

main();
