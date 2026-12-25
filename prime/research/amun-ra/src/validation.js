'use strict';
/* Chronological study partitioning. A split carries only events whose full
   outcome is contained in its period, so labels cannot leak across boundaries. */
function assertTime(n, label) { if (!Number.isFinite(n)) throw new TypeError(label + ' must be epoch milliseconds'); return n; }
function partitionRows(rows, { trainStart, trainEnd, testStart, testEnd, embargoMs = 0 }) {
  [trainStart, trainEnd, testStart, testEnd, embargoMs].forEach((x, i) => assertTime(x, ['trainStart', 'trainEnd', 'testStart', 'testEnd', 'embargoMs'][i]));
  if (!(trainStart <= trainEnd && trainEnd < testStart && testStart <= testEnd) || embargoMs < 0) throw new RangeError('partition must be chronological');
  const eligible = row => row && row.outcome && Number.isFinite(row.event.decisionAt) && Number.isFinite(row.outcome.exitAt);
  const train = [], test = [], purged = [], unrealised = [];
  for (const row of rows.filter(eligible)) {
    const start = row.event.decisionAt, end = row.outcome.exitAt;
    if (start >= trainStart && start <= trainEnd) { if (end < testStart - embargoMs) train.push(row); else purged.push(row); }
    if (start >= testStart && start <= testEnd) { if (end <= testEnd) test.push(row); else unrealised.push(row); }
  }
  return Object.freeze({ train, test, purged, unrealised, audit: Object.freeze({ train: train.length, test: test.length, purged: purged.length, unrealised: unrealised.length }) });
}
function untouchedOos(rows, { oosStart, oosEnd }) {
  assertTime(oosStart, 'oosStart'); assertTime(oosEnd, 'oosEnd'); if (oosStart >= oosEnd) throw new RangeError('OOS range must be chronological');
  const kept = [], excluded = [];
  for (const row of rows) { if (!row || !row.outcome || !Number.isFinite(row.event.decisionAt) || !Number.isFinite(row.outcome.exitAt)) continue; if (row.event.decisionAt >= oosStart && row.event.decisionAt <= oosEnd && row.outcome.exitAt <= oosEnd) kept.push(row); else if (row.event.decisionAt >= oosStart && row.event.decisionAt <= oosEnd) excluded.push(row); }
  return Object.freeze({ kept, excluded, audit: Object.freeze({ kept: kept.length, excluded: excluded.length }) });
}
module.exports = { partitionRows, untouchedOos };
