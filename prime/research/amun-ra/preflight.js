'use strict';
/* AMUN-RA offline data-intake gate. It deliberately produces no signals, trades,
   rankings, or performance claims. A research run may begin only after this
   preflight verifies the manifest and each raw OHLC file. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { REQUIRED_ASSET_CLASSES } = require('./src/evidence-matrix');
const FRAME_MS = Object.freeze({ M1: 60000, M5: 300000, M15: 900000, M30: 1800000, H1: 3600000, H4: 14400000, D1: 86400000, W1: 604800000 });
const LANES = Object.freeze(['forex', 'metals', 'energy', 'indices', 'crypto']);
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const finite = x => Number.isFinite(+x);
const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
const iso = x => Number.isFinite(Date.parse(x));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function add(list, kind, id, message) { list.push({ kind, id, message }); }
function safeFile(root, rel) {
  if (typeof rel !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._/-]*\.json$/.test(rel)) return null;
  const out = path.resolve(root, rel), base = path.resolve(root) + path.sep;
  return out.startsWith(base) ? out : null;
}
function parseBars(bytes, id, errors) {
  let json;
  try { json = JSON.parse(bytes); } catch (_) { add(errors, 'data', id, 'raw file is not valid JSON'); return []; }
  const bars = Array.isArray(json) ? json : json && json.bars;
  if (!Array.isArray(bars)) { add(errors, 'data', id, 'raw JSON must be an OHLC array or { bars: [...] }'); return []; }
  return bars;
}
/* Replay costs are price distances charged to every occurrence. A label such as
   "declared" is not enough: the replay must receive the actual adverse spread,
   round-trip commission equivalent, and stress slippage numbers. */
function costsValid(c) {
  return isObject(c) && typeof c.currency === 'string' && c.currency.length >= 3 && c.priceUnit === 'price' && typeof c.modelVersion === 'string' && c.modelVersion.length >= 3 &&
    isObject(c.spreadModel) && finite(c.spreadModel.adversePrice) && +c.spreadModel.adversePrice >= 0 &&
    isObject(c.commissionModel) && finite(c.commissionModel.roundTripPrice) && +c.commissionModel.roundTripPrice >= 0 &&
    isObject(c.slippage) && ['base', 'double', 'triple'].every(k => finite(c.slippage[k]) && +c.slippage[k] >= 0);
}
function licenceValid(x) {
  return isObject(x) && typeof x.name === 'string' && x.name.length >= 2 && x.commercialResearchAllowed === true && iso(x.recordedAt) && typeof x.evidence === 'string' && x.evidence.length >= 8;
}
function allowedGapSet(rows) {
  const out = new Set();
  for (const x of Array.isArray(rows) ? rows : []) if (isObject(x) && finite(x.from) && finite(x.to) && +x.to > +x.from) out.add(`${+x.from}:${+x.to}`);
  return out;
}
function checkDataset(root, d, asOf, errors, warnings) {
  const id = typeof d.id === 'string' ? d.id : '(missing id)';
  const required = ['id', 'file', 'sha256', 'source', 'licence', 'instrument', 'assetClass', 'venue', 'broker', 'timeframe', 'timezone', 'sessionCalendar', 'retrievedAt', 'completedBarsOnly', 'barCount', 'firstBar', 'lastBar', 'costs'];
  for (const k of required) if (!own(d, k)) add(errors, 'manifest', id, `missing ${k}`);
  if (!/^[a-f0-9]{64}$/.test(String(d.sha256 || ''))) add(errors, 'manifest', id, 'sha256 must be lowercase SHA-256');
  if (!LANES.includes(d.assetClass)) add(errors, 'manifest', id, 'assetClass must be one of the required cross-market lanes');
  if (!own(FRAME_MS, d.timeframe)) add(errors, 'manifest', id, 'unsupported timeframe');
  if (d.timezone !== 'UTC') add(errors, 'manifest', id, 'timezone must be UTC');
  if (!licenceValid(d.licence)) add(errors, 'licence', id, 'licence needs a recorded commercial-research permission and evidence reference');
  if (!iso(d.retrievedAt)) add(errors, 'manifest', id, 'retrievedAt must be ISO date-time');
  if (d.completedBarsOnly !== true) add(errors, 'manifest', id, 'completedBarsOnly must be true');
  if (!costsValid(d.costs)) add(errors, 'costs', id, 'costs need a versioned price-unit model with actual adverse spread, commission, and base/double/triple slippage');
  const file = safeFile(root, d.file);
  if (!file) { add(errors, 'manifest', id, 'file path is unsafe or not a JSON dataset'); return { id, usable: false }; }
  let bytes;
  try { bytes = fs.readFileSync(file); } catch (_) { add(errors, 'data', id, 'raw dataset file is missing'); return { id, usable: false }; }
  if (sha256(bytes) !== d.sha256) add(errors, 'provenance', id, 'raw file SHA-256 does not match manifest');
  const bars = parseBars(bytes, id, errors), frame = FRAME_MS[d.timeframe], allowed = allowedGapSet(d.allowedGaps);
  let prev = null, gaps = 0;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (!isObject(b) || !['t', 'o', 'h', 'l', 'c'].every(k => finite(b && b[k]))) { add(errors, 'ohlc', id, `invalid OHLC at index ${i}`); continue; }
    const t = +b.t, o = +b.o, h = +b.h, l = +b.l, c = +b.c;
    if (!Number.isInteger(t) || h < l || h < Math.max(o, c) || l > Math.min(o, c)) add(errors, 'ohlc', id, `impossible OHLC geometry at index ${i}`);
    if (prev != null) {
      const delta = t - prev;
      if (delta <= 0) add(errors, 'chronology', id, `non-increasing timestamp at index ${i}`);
      else if (delta > frame * 1.5) { gaps++; if (!allowed.has(`${prev}:${t}`)) add(errors, 'gap', id, `unexplained gap ${prev} to ${t}`); }
    }
    prev = t;
  }
  if (bars.length !== +d.barCount) add(errors, 'manifest', id, `barCount says ${d.barCount}, raw file has ${bars.length}`);
  if (bars.length && (+d.firstBar !== +bars[0].t || +d.lastBar !== +bars[bars.length - 1].t)) add(errors, 'manifest', id, 'firstBar/lastBar do not match raw data');
  if (bars.length && !(+bars[bars.length - 1].t + frame <= asOf)) add(errors, 'completed-bar', id, 'last bar could have been incomplete at manifest asOf time');
  if (gaps === 0 && Array.isArray(d.allowedGaps) && d.allowedGaps.length) add(warnings, 'gap', id, 'allowedGaps records exist but no matching gap was found');
  return { id, usable: true, bars: bars.length, firstBar: bars[0] && +bars[0].t, lastBar: bars.at(-1) && +bars.at(-1).t, gaps };
}
function preflight({ root, manifestPath, writeReport = true } = {}) {
  root = path.resolve(root || path.dirname(manifestPath || '.'));
  manifestPath = manifestPath || path.join(root, 'data', 'manifest.json');
  const errors = [], warnings = [];
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch (_) { return { status: 'BLOCKED', errors: [{ kind: 'manifest', id: 'manifest', message: 'data/manifest.json is missing or invalid JSON' }], warnings, datasets: [], reason: 'No verified historical corpus is available.' }; }
  if (!isObject(manifest) || manifest.schema !== 'AMUN_RA_DATA_MANIFEST_V1') add(errors, 'manifest', 'manifest', 'unsupported schema');
  if (typeof manifest.runId !== 'string' || manifest.runId.length < 8) add(errors, 'manifest', 'manifest', 'runId must be a stable identifier');
  if (!iso(manifest.asOf)) add(errors, 'manifest', 'manifest', 'asOf must be an ISO date-time');
  const asOf = Date.parse(manifest.asOf || '');
  if (!Array.isArray(manifest.datasets) || !manifest.datasets.length) add(errors, 'manifest', 'manifest', 'datasets must be a non-empty array');
  const ids = new Set(), datasets = [];
  for (const d of Array.isArray(manifest.datasets) ? manifest.datasets : []) {
    if (!isObject(d)) { add(errors, 'manifest', 'manifest', 'dataset record must be an object'); continue; }
    if (ids.has(d.id)) add(errors, 'manifest', d.id || '(missing id)', 'dataset id must be unique'); ids.add(d.id);
    datasets.push(checkDataset(root, d, asOf, errors, warnings));
  }
  const lanes = new Set((manifest.datasets || []).map(d => d && d.assetClass));
  const missingLanes = REQUIRED_ASSET_CLASSES.filter(x => !lanes.has(x));
  if (missingLanes.length) add(warnings, 'coverage', 'manifest', `required AMUN-RA cross-market lanes not yet present: ${missingLanes.join(', ')}`);
  const report = Object.freeze({
    schema: 'AMUN_RA_PREFLIGHT_REPORT_V1', runId: manifest.runId || null, asOf: manifest.asOf || null,
    status: errors.length ? 'BLOCKED' : 'DATA_QUALIFIED_ONLY',
    researchEligible: errors.length === 0,
    signalsProduced: 0, performanceClaimsProduced: 0,
    reason: errors.length ? 'Data quality/provenance gate failed. No research scan may run.' : 'Data intake passed only. Pattern, cost-aware replay, walk-forward, and OOS gates remain required.',
    errors, warnings, datasets
  });
  if (writeReport) fs.writeFileSync(path.join(root, 'PREFLIGHT_REPORT.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}
if (require.main === module) {
  const root = path.resolve(__dirname); const report = preflight({ root, manifestPath: path.join(root, 'data', 'manifest.json') });
  process.stdout.write(JSON.stringify(report, null, 2) + '\n'); process.exitCode = report.status === 'BLOCKED' ? 2 : 0;
}
module.exports = { preflight, FRAME_MS };
