'use strict';
/* AMUN-RA cross-market / all-timeframe evidence map.
   It records coverage only. It never scores a pattern, produces a signal,
   selects a trade, or decides a release. */
const REQUIRED_ASSET_CLASSES = Object.freeze(['forex', 'metals', 'indices', 'crypto']);
const SUPPORTED_TIMEFRAMES = Object.freeze(['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1']);
const POLICY_VERSION = 'AMUN_RA_EVIDENCE_MATRIX_V1';

function strings(values) {
  return [...new Set((values || []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim()))].sort();
}

function datasetsForCell(datasets, assetClass, timeframe) {
  return (Array.isArray(datasets) ? datasets : []).filter(d => d && d.assetClass === assetClass && d.timeframe === timeframe);
}

function coverageFor(datasets) {
  const input = Array.isArray(datasets) ? datasets : [];
  const cells = [];
  for (const assetClass of REQUIRED_ASSET_CLASSES) {
    for (const timeframe of SUPPORTED_TIMEFRAMES) {
      const records = datasetsForCell(input, assetClass, timeframe);
      const datasetIds = strings(records.map(d => d.id));
      const instruments = strings(records.map(d => d.instrument));
      cells.push(Object.freeze({
        assetClass,
        timeframe,
        datasets: datasetIds.length,
        instruments,
        status: datasetIds.length ? 'COVERED' : 'WAITING_FOR_QUALIFIED_DATA'
      }));
    }
  }
  const coveredCells = cells.filter(x => x.status === 'COVERED').length;
  const markets = REQUIRED_ASSET_CLASSES.map(assetClass => {
    const lane = cells.filter(x => x.assetClass === assetClass);
    const covered = lane.filter(x => x.status === 'COVERED');
    return Object.freeze({
      assetClass,
      coveredTimeframes: covered.map(x => x.timeframe),
      missingTimeframes: lane.filter(x => x.status !== 'COVERED').map(x => x.timeframe),
      distinctInstruments: strings(covered.flatMap(x => x.instruments)),
      complete: covered.length === SUPPORTED_TIMEFRAMES.length
    });
  });
  const timeframes = SUPPORTED_TIMEFRAMES.map(timeframe => {
    const frame = cells.filter(x => x.timeframe === timeframe);
    const covered = frame.filter(x => x.status === 'COVERED');
    return Object.freeze({
      timeframe,
      coveredMarkets: covered.map(x => x.assetClass),
      missingMarkets: frame.filter(x => x.status !== 'COVERED').map(x => x.assetClass),
      complete: covered.length === REQUIRED_ASSET_CLASSES.length
    });
  });
  return Object.freeze({
    schema: POLICY_VERSION,
    purpose: 'Coverage map for the required multi-market, all-supported-timeframe evidence corpus. Coverage is not a performance result.',
    requiredAssetClasses: REQUIRED_ASSET_CLASSES,
    supportedTimeframes: SUPPORTED_TIMEFRAMES,
    totalCells: cells.length,
    coveredCells,
    missingCells: cells.length - coveredCells,
    complete: coveredCells === cells.length,
    cells: Object.freeze(cells),
    markets: Object.freeze(markets),
    timeframes: Object.freeze(timeframes)
  });
}

module.exports = { POLICY_VERSION, REQUIRED_ASSET_CLASSES, SUPPORTED_TIMEFRAMES, coverageFor };
