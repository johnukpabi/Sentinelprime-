'use strict';
const assert = require('assert');
const { createServer } = require('./server');
function bars() {
  const out = [];
  for (let i = 0; i < 33; i++) { const o = 100 - i * .16, c = o - .04; out.push({ t: Date.UTC(2025, 0, 1) + i * 3600000, o, h: o + .07, l: c - .07, c }); }
  out[30] = { t: out[30].t, o: 95.20, h: 95.26, l: 94.66, c: 94.72 };
  out[31] = { t: out[31].t, o: 94.68, h: 95.52, l: 94.62, c: 95.44 };
  out[32] = { t: out[32].t, o: 95.44, h: 96.40, l: 95.34, c: 96.20 };
  return out;
}
(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const status = await (await fetch(base + '/api/status')).json();
    assert.equal(status.environment, 'SENTINEL_SANDBOX'); assert.equal(status.productionLinked, false); assert.equal(status.alertsEnabled, false); assert.equal(status.autoTradeEnabled, false); assert.equal(status.releaseEligible, false); assert.equal(status.researchStatus, 'BLOCKED'); assert.equal(status.coverage.totalCells, 32); assert.equal(status.coverage.coveredCells, 0);
    const coverage = await (await fetch(base + '/api/coverage')).json(); assert.equal(coverage.totalCells, 32); assert.equal(coverage.complete, false);
    const catalog = await (await fetch(base + '/api/catalog')).json();
    assert(catalog.count >= 15); assert.equal(catalog.mode, 'VERSIONED_DEFINITIONS_ONLY');
    const good = await (await fetch(base + '/api/inspect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bars: bars() }) })).json();
    assert.equal(good.ok, true); assert.equal(good.mode, 'PATTERN_ANATOMY_ONLY'); assert(good.accepted >= 30); assert(/not a trade/i.test(good.note));
    const forming = await (await fetch(base + '/api/forming-inspect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ completedBars: bars().slice(0, -1), formingBar: bars().at(-1) }) })).json();
    assert.equal(forming.ok, true); assert.equal(forming.mode, 'FORMING_CANDLE_WATCH_ONLY'); assert.equal(forming.final, false); assert(forming.provisional); assert(/provisional anatomy only/i.test(forming.note));
    const bad = await (await fetch(base + '/api/inspect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bars: [] }) })).json();
    assert.equal(bad.ok, false);
    const home = await fetch(base + '/'); assert.equal(home.status, 200); assert((await home.text()).includes('AMUN-RA'));
    console.log('AMUN-RA Sentinel sandbox: PASS');
  } finally { await new Promise(resolve => server.close(resolve)); }
})().catch(e => { console.error(e); process.exitCode = 1; });
