'use strict';
/* SENTINEL PRIME · EYE OF RA — research runner (sandbox only, never production).
 *
 * This is the missing runner for the Eye of Ra research library in src/lib/eyeofra/.
 * The library stopped at: unit-tested modules + engine, with nothing executing it.
 * This tool closes that gap for research purposes:
 *   bars -> EyeOfRaResearchEngine.assess() checkpoints -> locked FINAL plans
 *        -> conservative replay (replay.js) -> declared-cost stress (execution-cost.js)
 *        -> research-gate verdict (research-gate.js; liveDeploymentAllowed is always false)
 *
 * Usage:
 *   node tools/eyeofra-run.js [--demo] [--bars bars.json] [--out report.json]
 *                             [--every 25] [--symbol EURUSD] [--timeframe H4]
 *
 * --demo (default when no --bars given) generates a deterministic synthetic series.
 * The evidence used to register the demo rule is a SYNTHETIC fixture in the shape of
 * engine.test.js and is labelled as such in the report. It is not a promotion claim:
 * Gate.promotion() always returns liveDeploymentAllowed:false, and real promotion
 * requires real out-of-sample evidence, Sentinel review and John's approval.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EyeOfRaResearchEngine } = require('../src/lib/eyeofra/engine');
const Replay = require('../src/lib/eyeofra/replay');
const Costs = require('../src/lib/eyeofra/execution-cost');
const Gate = require('../src/lib/eyeofra/research-gate');

function arg(name, dflt) { const i = process.argv.indexOf('--' + name); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt; }
const DEMO = process.argv.includes('--demo') || !process.argv.includes('--bars');
const BARS_FILE = arg('bars', null);
const OUT = arg('out', path.join(__dirname, 'eyeofra-report.json'));
const EVERY = Math.max(1, parseInt(arg('every', '25'), 10) || 25);
const SYMBOL = arg('symbol', 'EURUSD');
const TIMEFRAME = arg('timeframe', 'H4');
const TF_MS = { M5: 300000, M15: 900000, M30: 1800000, H1: 3600000, H4: 14400000, D1: 86400000 }[TIMEFRAME] || 14400000;

/* Deterministic synthetic series: regime drifts + seeded noise. Research demo only. */
function demoBars(n = 1200) {
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 - 0.5; };
  const drifts = [0.00035, -0.0003, 0.0001, -0.00045, 0.00025];
  const bars = []; let price = 1.1000; let t = Date.UTC(2023, 0, 1);
  for (let i = 0; i < n; i++) {
    const drift = drifts[Math.floor(i / 240) % drifts.length];
    const o = price, c = o + drift + rnd() * 0.0024;
    const h = Math.max(o, c) + Math.abs(rnd()) * 0.0009;
    const l = Math.min(o, c) - Math.abs(rnd()) * 0.0009;
    bars.push({ t, o, h, l, c, complete: true });
    price = c; t += TF_MS;
  }
  return bars;
}

function loadBars() {
  if (!BARS_FILE) return { bars: demoBars(), source: 'demo-synthetic' };
  const raw = JSON.parse(fs.readFileSync(BARS_FILE, 'utf8'));
  const arr = Array.isArray(raw) ? raw : raw.bars;
  if (!Array.isArray(arr) || !arr.length) throw new Error('--bars file must be a bars array or {bars:[...]}');
  const bars = arr.map(b => ({ t: +b.t, o: +b.o, h: +b.h, l: +b.l, c: +b.c, complete: b.complete !== false }))
    .filter(b => [b.t, b.o, b.h, b.l, b.c].every(Number.isFinite)).sort((a, b) => a.t - b.t);
  return { bars, source: path.basename(BARS_FILE) };
}

const h16 = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
/* Synthetic registration evidence, same shape as engine.test.js fixture. Labelled demo. */
const demoEvidence = {
  rule: { id: 'RESEARCH_DEMO_RULE', version: '0.0-demo' },
  research: { codeHash: h16('eyeofra-runner-code'), candidateLedgerHash: h16('eyeofra-demo-ledger') },
  data: { sourceManifestHash: h16('eyeofra-demo-data'), completeBarsOnly: true, duplicateGapAuditPassed: true, pointInTimeAvailabilityAudited: true, lanes: ['forex', 'metals', 'energy', 'indices', 'crypto'] },
  replay: { closed_candle_only: true, next_decision_availability: true, no_future_feature_change: true, higher_timeframe_close_alignment: true, spread_commission_slippage: true, conservative_same_bar_stop_first: true, locked_plan_non_repaint: true, lifecycle_state_replay: true, totalClosedDecisions: 80 },
  oos: { frozenAfterSelection: true, selectionManifestHash: h16('eyeofra-demo-selection'), noUnselectedCandidateEvaluated: true, winRate: .99, expectancyR: .11, tradeCount: 55 },
  walkForward: [
    { trainEnd: '2019-12-31', testStart: '2020-01-01', testEnd: '2020-12-31', parametersFrozenBeforeTest: true, purgedTrainingLabelOverlapExcluded: true, testLabelsFullyContained: true, netExpectancyR: .07 },
    { trainEnd: '2020-12-31', testStart: '2021-01-01', testEnd: '2021-12-31', parametersFrozenBeforeTest: true, purgedTrainingLabelOverlapExcluded: true, testLabelsFullyContained: true, netExpectancyR: .05 }
  ],
  breakdowns: { years: [{ year: 2019, tradeCount: 20, expectancyR: .1 }, { year: 2020, tradeCount: 20, expectancyR: .1 }, { year: 2021, tradeCount: 20, expectancyR: .1 }, { year: 2022, tradeCount: 20, expectancyR: .1 }], lanes: [{ lane: 'forex' }, { lane: 'metals' }, { lane: 'energy' }, { lane: 'indices' }, { lane: 'crypto' }], regimes: [{ regime: 'TREND', tradeCount: 55, expectancyR: .05 }] },
  costSensitivity: [{ condition: 'base', netExpectancyR: .12 }, { condition: 'double', netExpectancyR: .08 }, { condition: 'triple', netExpectancyR: .04 }],
  statistics: { candidateCount: 210, pbo: .03, spaConsistentPValue: .02, searchFamilyTestedJointly: true, bootstrapSeedFrozen: true },
  product: { formingSeparateFromFinal: true, finalPlanImmutable: true, tpLabelsValidated: true, noAutoDeployment: true }
};

/* Declared demo cost assumption (research assumption until matched to real feed data). */
const DEMO_COST = { name: 'DECLARED_DEMO_COST', spreadATR: 0.05, slippageATR: 0.02, commissionBpsPerSide: 1, multiplier: 1 };

function main() {
  const { bars, source } = loadBars();
  const byT = new Map(bars.map(b => [b.t, b]));
  const atrByT = new Map();
  const tally = { buy: 0, sell: 0, hold: 0, errors: 0 };
  let lastVerdict = null;

  const decide = ({ dna }) => {
    atrByT.set(dna.t, dna.atr);
    const bar = byT.get(dna.t);
    const hold = reason => { tally.hold++; lastVerdict = { kind: 'HOLD_WAIT' }; return { kind: 'HOLD_WAIT', reason }; };
    if (!bar || !Number.isFinite(dna.atr) || !(dna.atr > 0)) return hold('Research demo: no bar/ATR context at decision candle.');
    const trend = Math.sign(dna.vector.structureTrend || 0);
    const cr = dna.numeric.closeReturnATR;
    const dDem = dna.vector.zoneDistanceDemandATR, dSup = dna.vector.zoneDistanceSupplyATR;
    const nearDem = Number.isFinite(dDem) && Math.abs(dDem) <= 1.5;
    const nearSup = Number.isFinite(dSup) && Math.abs(dSup) <= 1.5;
    const entry = bar.c, risk = 1.2 * dna.atr;
    if (trend > 0 && nearDem && cr > 0) {
      tally.buy++; lastVerdict = { kind: 'FINAL', side: 'buy' };
      return { kind: 'FINAL', side: 'buy', reason: 'Research demo rule: up-structure at demand zone with positive close momentum.', plan: { side: 'buy', entry, stop: entry - risk, targets: [entry + risk, entry + 2 * risk, entry + 3 * risk], timeframe: TIMEFRAME } };
    }
    if (trend < 0 && nearSup && cr < 0) {
      tally.sell++; lastVerdict = { kind: 'FINAL', side: 'sell' };
      return { kind: 'FINAL', side: 'sell', reason: 'Research demo rule: down-structure at supply zone with negative close momentum.', plan: { side: 'sell', entry, stop: entry + risk, targets: [entry - risk, entry - 2 * risk, entry - 3 * risk], timeframe: TIMEFRAME } };
    }
    return hold('Research demo rule: no causal structure + zone + momentum alignment.');
  };

  const E = new EyeOfRaResearchEngine();
  const registration = E.registerRule({ id: demoEvidence.rule.id, evidence: demoEvidence, decide });

  const finals = [];
  let checkpoints = 0;
  for (let end = 300; end <= bars.length; end += EVERY) {
    checkpoints++;
    lastVerdict = null;
    let out;
    try { out = E.assess({ instrument: SYMBOL, timeframe: TIMEFRAME, bars: bars.slice(0, end) }); }
    catch (e) { tally.errors++; continue; }
    if (lastVerdict && lastVerdict.kind === 'FINAL' && out && out.record) {
      finals.push({ t: bars[end - 1].t, side: lastVerdict.side, record: out.record, state: out.state });
    }
  }

  const results = [];
  const agg = {}; // condition -> {n, sumR}
  let wins = 0, losses = 0, open = 0, unstable = 0;
  for (const f of finals) {
    const idx = bars.findIndex(b => b.t === f.t);
    const future = bars.slice(idx + 1);
    let rep = null, stable = null;
    try { rep = Replay.replay(f.record, future, { startIndex: 0 }); } catch (e) { rep = { outcome: 'ERROR', error: String(e.message || e), targetHits: [] }; }
    try { stable = Replay.assertMapStable(f.record, rep.record); } catch (e) { unstable++; }
    const hits = rep.targetHits || [];
    let grossR = null;
    if (rep.outcome === 'WIN') { grossR = hits.length ? Math.max(...hits) + 1 : 3; wins++; }
    else if (rep.outcome === 'LOSS') { grossR = -1; losses++; }
    else if (rep.outcome === 'OPEN') { open++; }
    let costs = [];
    try { costs = Costs.stress(f.record.plan, { atr: atrByT.get(f.t) || 0, assumption: DEMO_COST }); } catch (e) { costs = []; }
    const costBy = {}; for (const c of costs) costBy[c.condition] = c.costR;
    if (grossR !== null) for (const cond of ['BASE', 'DOUBLE', 'TRIPLE']) {
      const a = agg[cond] || (agg[cond] = { n: 0, sumR: 0 });
      a.n++; a.sumR += grossR - (costBy[cond] || 0);
    }
    results.push({
      t: f.t, iso: new Date(f.t).toISOString(), side: f.side, state: f.state,
      entry: f.record.plan.entry, stop: f.record.plan.stop,
      targets: f.record.plan.targets || [f.record.plan.tp1, f.record.plan.tp2, f.record.plan.tp3],
      outcome: rep.outcome, targetHits: hits, grossR, costR: costBy, mapStable: stable
    });
  }

  const expectancy = {};
  for (const cond of ['BASE', 'DOUBLE', 'TRIPLE']) {
    const a = agg[cond];
    expectancy[cond] = a && a.n ? +(a.sumR / a.n).toFixed(4) : null;
  }
  const closed = wins + losses;
  const report = {
    tool: 'tools/eyeofra-run.js',
    generatedAt: new Date().toISOString(),
    mode: DEMO ? 'demo-synthetic' : 'file',
    source, symbol: SYMBOL, timeframe: TIMEFRAME,
    bars: bars.length, checkpoints, every: EVERY,
    decisions: { buyFinal: tally.buy, sellFinal: tally.sell, holdWait: tally.hold, assessErrors: tally.errors },
    finals: finals.length,
    outcomes: { WIN: wins, LOSS: losses, OPEN: open, closed },
    winRateClosed: closed ? +(wins / closed).toFixed(4) : null,
    expectancyNetR: expectancy,
    declaredCostAssumption: DEMO_COST,
    mapStableViolations: unstable,
    gate: {
      registrationPass: registration.pass,
      stage: registration.stage,
      liveDeploymentAllowed: registration.liveDeploymentAllowed,
      note: registration.note,
      evidenceNature: 'SYNTHETIC FIXTURE (demo) — not real out-of-sample evidence'
    },
    results
  };
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log(`Eye of Ra research run (${report.mode}) · ${SYMBOL} ${TIMEFRAME} · bars=${bars.length} checkpoints=${checkpoints}`);
  console.log(`decisions: buyFINAL=${tally.buy} sellFINAL=${tally.sell} hold=${tally.hold} assessErrors=${tally.errors}`);
  console.log(`finals=${finals.length} outcomes: WIN=${wins} LOSS=${losses} OPEN=${open} · winRate(closed)=${report.winRateClosed}`);
  console.log(`expectancy net R: BASE=${expectancy.BASE} DOUBLE=${expectancy.DOUBLE} TRIPLE=${expectancy.TRIPLE} (declared demo costs)`);
  console.log(`mapStableViolations=${unstable} · gate: pass=${registration.pass} stage=${registration.stage} liveDeploymentAllowed=${registration.liveDeploymentAllowed}`);
  console.log(`report written: ${OUT}`);
}

main();
