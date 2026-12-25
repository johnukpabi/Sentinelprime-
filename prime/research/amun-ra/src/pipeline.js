'use strict';
/* AMUN-RA offline research pipeline. It cannot call a network, server route,
   notifier, trading API, or production module. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { preflight } = require('../preflight');
const { scan } = require('./detector');
const { replayEvent, metrics } = require('./replay');
const { allBreakdowns } = require('./reporting');
const { verifyChain, readiness } = require('./integrity');
const { VERSION: catalogVersion } = require('./catalog');
const { coverageFor } = require('./evidence-matrix');
const stable = x => {
  if (Array.isArray(x)) return '[' + x.map(stable).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
  return JSON.stringify(x);
};
const hash = x => crypto.createHash('sha256').update(x).digest('hex');
function fileHash(file) { return hash(fs.readFileSync(file)); }
function sourceHash() {
  const dir = __dirname, files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
  return hash(files.map(f => `${f}:${fileHash(path.join(dir, f))}`).join('\n'));
}
function rawBars(root, rel) { const body = JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')); return Array.isArray(body) ? body : body.bars; }
function declaredCoverage(manifestPath) {
  try { const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); return coverageFor(manifest && manifest.datasets); }
  catch (_) { return coverageFor([]); }
}
function chain(rows) { let previous = '0'.repeat(64); return rows.map((x, index) => { const row = { index, previous, ...x }, rowHash = hash(stable(row)); previous = rowHash; return Object.freeze({ ...row, rowHash }); }); }
function breakdown(rows) {
  const out = {};
  for (const row of rows) { const id = row.match && row.match.patternId || 'abstained'; (out[id] ||= []).push(row); }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)).map(([id, xs]) => [id, metrics(xs)]));
}
function run({ root, manifestPath, write = false } = {}) {
  root = path.resolve(root || path.resolve(__dirname, '..'));
  manifestPath = manifestPath || path.join(root, 'data', 'manifest.json');
  const quality = preflight({ root, manifestPath, writeReport: write });
  const coverage = declaredCoverage(manifestPath);
  if (!quality.researchEligible) {
    const summary = { byStress: {}, coverage }, ledgerIntegrity = verifyChain([]), release = readiness({ quality, ledgerIntegrity, summary });
    return Object.freeze({ status: 'BLOCKED', releaseEligible: false, quality, coverage, ledgerIntegrity, readiness: release, message: 'No pattern scan ran because historical data has not passed AMUN-RA provenance and quality controls.' });
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')), rows = [];
  const lineage = Object.freeze({ runId: manifest.runId, catalogueVersion: catalogVersion, codeHash: sourceHash(), dataManifestHash: fileHash(manifestPath) });
  for (const d of manifest.datasets) {
    const data = scan(rawBars(root, d.file));
    for (const event of data.events) {
      for (const raw of event.raw) rows.push({ ...lineage, type: 'RAW_MATCH', datasetId: d.id, instrument: d.instrument, assetClass: d.assetClass, venue: d.venue, broker: d.broker, timeframe: d.timeframe, decisionAt: event.decisionAt, patternId: raw.patternId, selected: event.selected.some(x => x.patternId === raw.patternId), suppressed: event.suppressed.some(x => x.patternId === raw.patternId), context: event.context });
      for (const stress of ['base', 'double', 'triple']) for (const replay of replayEvent({ bars: data.bars, atr: data.atr, event, dataset: d.id, costs: d.costs, stress })) rows.push({ ...lineage, type: 'REPLAY', datasetId: d.id, instrument: d.instrument, assetClass: d.assetClass, venue: d.venue, broker: d.broker, timeframe: d.timeframe, stress, event: { index: event.index, decisionAt: event.decisionAt }, match: replay.match ? { patternId: replay.match.patternId, patternVersion: replay.match.patternVersion, bias: replay.match.bias, geometry: replay.match.geometry, context: replay.match.context } : null, state: replay.state, reason: replay.reason, plan: replay.plan || null, outcome: replay.outcome || null });
    }
  }
  const chained = chain(rows), replays = chained.filter(x => x.type === 'REPLAY');
  const byStress = Object.fromEntries(['base', 'double', 'triple'].map(s => [s, breakdown(replays.filter(x => x.stress === s))]));
  const ledgerIntegrity = verifyChain(chained);
  const summary = Object.freeze({
    rawMatches: chained.filter(x => x.type === 'RAW_MATCH').length,
    replayRows: replays.length,
    coverage,
    byStress,
    breakdownsByStress: Object.fromEntries(['base', 'double', 'triple'].map(s => [s, allBreakdowns(replays.filter(x => x.stress === s))]))
  });
  const release = readiness({ quality, ledgerIntegrity, summary });
  const report = Object.freeze({
    schema: 'AMUN_RA_RESEARCH_REPORT_V1', status: 'RESEARCH_OUTPUT_ONLY', releaseEligible: false,
    reason: 'This output is an occurrence/replay ledger only. Walk-forward, locked untouched OOS, search-wide statistics, independent review, and John approval remain mandatory.',
    ...lineage, generatedAt: new Date().toISOString(),
    quality, coverage, ledgerIntegrity, readiness: release, ledger: chained, summary
  });
  if (write) { const dir = path.join(root, 'results', manifest.runId); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'research-report.json'), JSON.stringify(report, null, 2) + '\n'); }
  return report;
}
module.exports = { run, stable, chain };
