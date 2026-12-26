'use strict';
/* Unit tests for advanced2.js (VWAP reversion, Donchian breakout, flat-clean). */
const assert = require('assert');
const A2 = require('./advanced2');

function bar(i, o, h, l, c, v = 100, tb = 50) {
  return { t: i * 3600000, o, h, l, c, v, tb, complete: true };
}
function upBar(i, o, c) {
  return bar(i, o, Math.max(o, c) + 0.08, Math.min(o, c) - 0.02, c);
}

// 1) flat market with volume: nothing fires
{
  const bars = [];
  for (let i = 0; i < 160; i++) bars.push(bar(i, 100, 100.05, 99.95, 100));
  assert.strictEqual(A2.detectAll(bars).length, 0, 'flat bars must produce no advanced2 events');
  console.log('flat clean OK');
}

// 2) Donchian breakout: flat base, then strong up-bars close beyond prior-20 high
{
  const bars = [];
  for (let i = 0; i < 30; i++) bars.push(bar(i, 100, 100.08, 99.98, 100));
  let prev = 100;
  for (let k = 1; k <= 6; k++) { const c = 100 + k * 2; bars.push(upBar(29 + k, prev, c)); prev = c; }
  const ev = A2.detectAll(bars);
  const hit = ev.find((e) => e.pattern === 'donchianBreakBullish');
  assert(hit, 'expected donchianBreakBullish, got: ' + ev.map((e) => e.pattern).join(','));
  console.log('donchian break OK @' + hit.index);
}

// 3) VWAP-reversion long: long flat base, capitulation drop, reversal close > prior high at dev<=-2ATR
{
  const bars = [];
  for (let i = 0; i < 60; i++) bars.push(bar(i, 100, 100.1, 99.9, 100, 100, 50));
  let prev = 100;
  for (let k = 1; k <= 5; k++) {
    const c = 100 - k * 2;
    bars.push(bar(59 + k, prev, Math.max(prev, c) + 0.02, Math.min(prev, c) - 0.08, c, 200, 40));
    prev = c;
  }
  // reversal bar: opens at last low area, closes above prior bar high
  bars.push(bar(65, 90.2, 93.0, 90.0, 92.8, 300, 220));
  const ev = A2.detectAll(bars);
  const hit = ev.find((e) => e.pattern === 'vwapRevBullish');
  assert(hit, 'expected vwapRevBullish, got: ' + ev.map((e) => e.pattern).join(','));
  console.log('vwap reversion OK @' + hit.index);
}

console.log('advanced2.test PASS');
