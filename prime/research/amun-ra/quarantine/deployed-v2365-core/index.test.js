'use strict';
const assert = require('assert');
const Atlas = require('./index');

function baseBars(n = 75, start = 100, step = -0.08) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const o = start + i * step, c = o + (i % 2 ? -0.018 : 0.012);
    out.push({ t: (i + 1) * 3600000, o, h: Math.max(o, c) + 0.12, l: Math.min(o, c) - 0.12, c });
  }
  return out;
}

// Normalisation refuses malformed OHLC rather than trying to make a pattern from it.
const cleaned = Atlas.cleanBars([{ t: 1, o: 1, h: 2, l: 0, c: 1.5 }, { t: 2, o: 3, h: 2, l: 1, c: 2 }, { t: 1, o: 1, h: 2, l: 0, c: 1.5 }]);
assert.equal(cleaned.length, 1);

const engulfing = baseBars();
engulfing[73] = { t: 74 * 3600000, o: 94.35, h: 94.42, l: 94.02, c: 94.08 }; // bearish body
engulfing[74] = { t: 75 * 3600000, o: 94.03, h: 94.82, l: 93.98, c: 94.73 }; // bullish engulfing
const scan = Atlas.scanSeries(engulfing, { frame: 'H1', now: 80 * 3600000 });
assert.equal(scan.state, 'ready');
assert(scan.matches.some(x => x.name === 'Bullish engulfing'), 'expected bullish engulfing on the latest fully closed candle');
assert(scan.matches.every(x => x.geometry > 0 && x.geometry < 100));

// A candle that is not complete must not be emitted as a pattern.
const openOnly = Atlas.scanSeries(engulfing, { frame: 'H1', now: 75 * 3600000 + 1 });
assert(openOnly.matches.every(x => x.name !== 'Bullish engulfing'), 'the final, still-forming bar must be excluded');

const gate = Atlas.evidenceGate();
assert.equal(gate.status, 'NOT ELIGIBLE');
assert(gate.rules.some(x => /No automated order placement/.test(x)));

const mk = { sym: 'TEST', name: 'Test instrument', cls: 'forex' };
const app = Atlas.create({ markets: () => [mk], seriesFor: (_m, tf) => tf === 'H1' ? engulfing : [], now: () => 80 * 3600000 });
const view = app.ownerView();
assert.equal(view.ownerOnly, true);
assert.equal(view.mode, 'READ-ONLY RESEARCH');
assert.equal(view.universe.selected, 1);
assert(view.candidates.some(x => x.sym === 'TEST' && x.name === 'Bullish engulfing'));
assert.equal(view.coverage.H1.ready, 1);
console.log('Sentinel Apex Candle Atlas core: PASS');
