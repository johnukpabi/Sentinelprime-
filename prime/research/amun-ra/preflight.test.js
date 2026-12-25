'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { preflight } = require('./preflight');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'amun-ra-preflight-'));
try {
  fs.mkdirSync(path.join(root, 'datasets'), { recursive: true });
  const start = Date.UTC(2020, 0, 1), bars = Array.from({ length: 61 }, (_, i) => {
    const o = 1 + i * .001, c = o + .0002; return { t: start + i * 3600000, o, h: c + .0001, l: o - .0001, c, v: 1 };
  });
  const raw = Buffer.from(JSON.stringify({ bars }));
  fs.writeFileSync(path.join(root, 'datasets', 'EURUSD-H1.json'), raw);
  const manifest = { schema: 'AMUN_RA_DATA_MANIFEST_V1', runId: 'TEST-RUN-0001', asOf: new Date(bars.at(-1).t + 2 * 3600000).toISOString(), datasets: [{
    id: 'EURUSD-H1', file: 'datasets/EURUSD-H1.json', sha256: crypto.createHash('sha256').update(raw).digest('hex'), source: 'fixture', licence: { name: 'test-only', commercialResearchAllowed: true, recordedAt: new Date().toISOString(), evidence: 'fixture licence record' }, instrument: 'EURUSD', assetClass: 'forex', venue: 'fixture', broker: 'fixture', timeframe: 'H1', timezone: 'UTC', sessionCalendar: 'fixture-24x5', retrievedAt: new Date().toISOString(), completedBarsOnly: true, barCount: bars.length, firstBar: bars[0].t, lastBar: bars.at(-1).t, costs: { currency: 'USD', priceUnit: 'price', modelVersion: 'FIXTURE-COST-V1', spreadModel: { adversePrice: .0001 }, commissionModel: { roundTripPrice: .00001 }, slippage: { base: .00001, double: .00002, triple: .00003 } }
  }] };
  const manifestPath = path.join(root, 'manifest.json'); fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const good = preflight({ root, manifestPath, writeReport: false });
  assert.equal(good.status, 'DATA_QUALIFIED_ONLY'); assert.equal(good.researchEligible, true); assert.equal(good.signalsProduced, 0); assert.equal(good.performanceClaimsProduced, 0);
  manifest.datasets[0].costs.spreadModel = {}; fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const noCost = preflight({ root, manifestPath, writeReport: false });
  assert.equal(noCost.status, 'BLOCKED'); assert(noCost.errors.some(x => x.kind === 'costs'));
  manifest.datasets[0].costs.spreadModel = { adversePrice: .0001 };
  manifest.datasets[0].licence.evidence = ''; fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const noLicenceEvidence = preflight({ root, manifestPath, writeReport: false });
  assert.equal(noLicenceEvidence.status, 'BLOCKED'); assert(noLicenceEvidence.errors.some(x => x.kind === 'licence'));
  manifest.datasets[0].licence.evidence = 'fixture licence record';
  manifest.datasets[0].sha256 = '0'.repeat(64); fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const bad = preflight({ root, manifestPath, writeReport: false });
  assert.equal(bad.status, 'BLOCKED'); assert(bad.errors.some(x => x.kind === 'provenance'));
  console.log('AMUN-RA historical data preflight: PASS');
} finally { fs.rmSync(root, { recursive: true, force: true }); }
