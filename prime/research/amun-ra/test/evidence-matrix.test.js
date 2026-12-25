'use strict';
const assert = require('assert');
const { REQUIRED_ASSET_CLASSES, SUPPORTED_TIMEFRAMES, coverageFor } = require('../src/evidence-matrix');

const partial = coverageFor([{ id: 'EURUSD-H1', instrument: 'EURUSD', assetClass: 'forex', timeframe: 'H1' }]);
assert.equal(partial.totalCells, 32, 'the matrix must cover four markets across eight supported timeframes');
assert.equal(partial.coveredCells, 1);
assert.equal(partial.complete, false);
assert.equal(partial.cells.find(x => x.assetClass === 'forex' && x.timeframe === 'H1').status, 'COVERED');
assert.equal(partial.cells.find(x => x.assetClass === 'crypto' && x.timeframe === 'D1').status, 'WAITING_FOR_QUALIFIED_DATA');

const fullInput = [];
for (const assetClass of REQUIRED_ASSET_CLASSES) for (const timeframe of SUPPORTED_TIMEFRAMES) {
  fullInput.push({ id: `${assetClass}-${timeframe}`, instrument: `${assetClass.toUpperCase()}-BENCH`, assetClass, timeframe });
}
const full = coverageFor(fullInput);
assert.equal(full.coveredCells, 32);
assert.equal(full.missingCells, 0);
assert.equal(full.complete, true);
assert(full.markets.every(x => x.complete), 'every market lane must cover every supported timeframe');
assert(full.timeframes.every(x => x.complete), 'every supported timeframe must cover every required market');
console.log('AMUN-RA multi-market timeframe matrix: PASS');
