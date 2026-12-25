'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { scan, resolveConflicts } = require('../src/detector');
const { replayPlan, planFor, costPrice } = require('../src/replay');
const { partitionRows, untouchedOos } = require('../src/validation');
const { run, chain } = require('../src/pipeline');
const { measures, wilson95, meanR95 } = require('../src/reporting');
const { verifyChain, readiness } = require('../src/integrity');

function downtrendBars(n = 33) {
  const xs = [];
  for (let i = 0; i < n; i++) { const o = 100 - i * .16, c = o - .04; xs.push({ t: Date.UTC(2020, 0, 1) + i * 3600000, o, h: o + .07, l: c - .07, c }); }
  xs[30] = { t: xs[30].t, o: 95.20, h: 95.26, l: 94.66, c: 94.72 }; // bearish
  xs[31] = { t: xs[31].t, o: 94.68, h: 95.52, l: 94.62, c: 95.44 }; // bullish engulfing
  xs[32] = { t: xs[32].t, o: 95.44, h: 96.40, l: 95.34, c: 96.20 }; // resolves target in replay
  return xs;
}
const bars = downtrendBars(), s = scan(bars), event = s.events.find(x => x.index === 31);
assert(event, 'expected decision event');
assert(event.raw.some(x => x.patternId === 'bullish-engulfing'), 'expected causal bullish engulfing detection');
assert(event.selected.some(x => x.patternId === 'bullish-engulfing'), 'expected selected engulfing');
const conflict = resolveConflicts([{ patternId: 'a', geometry: 70, precedence: 1, conflict: 'x' }, { patternId: 'b', geometry: 70, precedence: 2, conflict: 'x' }]);
assert.equal(conflict.selected[0].patternId, 'b'); assert.equal(conflict.suppressed.length, 1);
const costs = { spreadModel: { adversePrice: .02 }, commissionModel: { roundTripPrice: .01 }, slippage: { base: .01, double: .02, triple: .03 } };
const match = event.selected.find(x => x.patternId === 'bullish-engulfing');
const plan = planFor({ bars: s.bars, index: event.index, atr: s.atr[event.index], match, costs, stress: 'base' });
assert(plan && plan.risk > 0 && plan.entryAt === bars[32].t, 'expected immutable next-bar plan');
assert(costPrice(costs, 'triple') > costPrice(costs, 'base'));
const ambiguous = replayPlan({ bars: [{ t: 1, o: 100, h: 102, l: 98, c: 100 }], entryIndex: 0, plan: { ...plan, direction: 'long', entry: 100, stop: 99, target: 101, risk: 1, targetR: 1, costPrice: 0, maxHoldBars: 1 } });
assert.equal(ambiguous.status, 'STOP'); assert.equal(ambiguous.conservative, true, 'same-bar target/stop must use stop-first');
const now = Date.UTC(2021, 0, 1), rows = [
  { event: { decisionAt: now + 1 }, outcome: { exitAt: now + 5 } },
  { event: { decisionAt: now + 8 }, outcome: { exitAt: now + 16 } },
  { event: { decisionAt: now + 18 }, outcome: { exitAt: now + 24 } }
];
const split = partitionRows(rows, { trainStart: now, trainEnd: now + 10, testStart: now + 15, testEnd: now + 30, embargoMs: 0 });
assert.equal(split.train.length, 1); assert.equal(split.purged.length, 1); assert.equal(split.test.length, 1);
assert.equal(untouchedOos(rows, { oosStart: now + 15, oosEnd: now + 22 }).kept.length, 0, 'outcome crossing OOS end must be excluded');

const reportingRows = [
  { type: 'REPLAY', state: 'REPLAYED', outcome: { netR: 1, status: 'TARGET', barsHeld: 2 } },
  { type: 'REPLAY', state: 'REPLAYED', outcome: { netR: -1, status: 'STOP', barsHeld: 1, conservative: true } },
  { type: 'REPLAY', state: 'ABSTAIN' }
];
const summary = measures(reportingRows);
assert.equal(summary.closed, 2); assert.equal(summary.abstained, 1); assert.equal(summary.falsePositives, 1);
assert(summary.winRateUncertainty && summary.winRateUncertainty.trials === 2, 'win rate must carry a denominator');
assert(meanR95([1, -1]) && wilson95(1, 2), 'uncertainty helpers must report small-sample uncertainty');
const chainRows = chain([{ type: 'fixture' }, { type: 'fixture-two' }]);
assert.equal(verifyChain(chainRows).valid, true, 'fresh chain must verify');
assert.equal(verifyChain([{ ...chainRows[0], type: 'tampered' }]).valid, false, 'tampering must be visible');
assert.equal(readiness({ quality: { researchEligible: false }, ledgerIntegrity: verifyChain([]), summary: { byStress: {} } }).releaseEligible, false, 'software must never self-approve release');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'amun-ra-research-'));
try {
  fs.mkdirSync(path.join(root, 'datasets'), { recursive: true });
  const raw = Buffer.from(JSON.stringify({ bars })), f = path.join(root, 'datasets', 'fixture.json'); fs.writeFileSync(f, raw);
  const manifest = { schema: 'AMUN_RA_DATA_MANIFEST_V1', runId: 'AMUNRA-TEST-001', asOf: new Date(bars.at(-1).t + 2 * 3600000).toISOString(), datasets: [{ id: 'fixture-h1', file: 'datasets/fixture.json', sha256: crypto.createHash('sha256').update(raw).digest('hex'), source: 'fixture', licence: { name: 'test-only', commercialResearchAllowed: true, recordedAt: new Date().toISOString(), evidence: 'fixture licence record' }, instrument: 'TEST', assetClass: 'forex', venue: 'fixture', broker: 'fixture', timeframe: 'H1', timezone: 'UTC', sessionCalendar: 'fixture', retrievedAt: new Date().toISOString(), completedBarsOnly: true, barCount: bars.length, firstBar: bars[0].t, lastBar: bars.at(-1).t, costs: { currency: 'USD', priceUnit: 'price', modelVersion: 'FIXTURE-COST-V1', ...costs } }] };
  const manifestPath = path.join(root, 'manifest.json'); fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const report = run({ root, manifestPath, write: false });
  assert.equal(report.status, 'RESEARCH_OUTPUT_ONLY'); assert.equal(report.releaseEligible, false); assert.equal(report.ledgerIntegrity.valid, true); assert.equal(report.readiness.releaseEligible, false); assert.equal(report.coverage.totalCells, 32); assert.equal(report.coverage.coveredCells, 1); assert.equal(report.coverage.complete, false); assert(report.ledger.some(x => x.type === 'RAW_MATCH')); assert(report.ledger.some(x => x.type === 'REPLAY' && x.stress === 'triple')); assert(report.ledger.every(x => x.runId === 'AMUNRA-TEST-001' && x.codeHash && x.dataManifestHash), 'every ledger row must carry reproducibility lineage');
} finally { fs.rmSync(root, { recursive: true, force: true }); }
console.log('AMUN-RA separate research core: PASS');
