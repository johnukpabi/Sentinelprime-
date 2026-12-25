'use strict';
/* Honest AMUN-RA research summaries. Every figure carries its denominator.
   These functions never choose a winner and never return a release decision. */
const finite = x => Number.isFinite(x);
const round = (x, n = 8) => Number.isFinite(x) ? +x.toFixed(n) : null;
const median = xs => { const a = xs.filter(finite).slice().sort((x, y) => x - y); if (!a.length) return null; const m = Math.floor(a.length / 2); return round(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2); };
const average = xs => { const a = xs.filter(finite); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN; };

/* Wilson is more honest than a raw win percentage for small samples. */
function wilson95(successes, trials) {
  if (!(Number.isInteger(successes) && Number.isInteger(trials) && trials > 0 && successes >= 0 && successes <= trials)) return null;
  const z = 1.959963984540054, p = successes / trials, d = 1 + z * z / trials;
  const centre = (p + z * z / (2 * trials)) / d;
  const spread = z * Math.sqrt((p * (1 - p) + z * z / (4 * trials)) / trials) / d;
  return Object.freeze({ method: 'wilson-95', low: round(Math.max(0, centre - spread)), high: round(Math.min(1, centre + spread)), trials });
}
function meanR95(xs) {
  const a = xs.filter(finite), n = a.length; if (!n) return null;
  const mean = average(a); if (n === 1) return Object.freeze({ method: 'normal-approx-95', low: null, high: null, observations: 1, note: 'One observation cannot describe uncertainty.' });
  const variance = a.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1), se = Math.sqrt(variance / n), margin = 1.959963984540054 * se;
  return Object.freeze({ method: 'normal-approx-95', low: round(mean - margin), high: round(mean + margin), observations: n, note: 'Approximation only; uncertainty is not evidence of an edge.' });
}
function outcomeRows(rows) { return (rows || []).filter(x => x && x.type === 'REPLAY' && x.state === 'REPLAYED' && x.outcome && finite(x.outcome.netR)); }
function measures(rows) {
  const all = rows || [], closed = outcomeRows(all), rs = closed.map(x => x.outcome.netR), wins = closed.filter(x => x.outcome.netR > 0), losses = closed.filter(x => x.outcome.netR < 0), flat = closed.filter(x => x.outcome.netR === 0), timeouts = closed.filter(x => x.outcome.status === 'TIME'), ambiguous = closed.filter(x => x.outcome.conservative), holds = closed.map(x => x.outcome.barsHeld);
  let equity = 0, peak = 0, dd = 0; for (const r of rs) { equity += r; peak = Math.max(peak, equity); dd = Math.min(dd, equity - peak); }
  const grossWin = wins.reduce((s, x) => s + x.outcome.netR, 0), grossLoss = Math.abs(losses.reduce((s, x) => s + x.outcome.netR, 0));
  return Object.freeze({
    observations: all.length, closed: closed.length, abstained: all.filter(x => x && x.state === 'ABSTAIN').length, unavailable: all.filter(x => x && x.state === 'UNREALISED').length,
    wins: wins.length, losses: losses.length, flat: flat.length, timeouts: timeouts.length,
    falsePositives: losses.length, falsePositiveRule: 'A directionally replayed occurrence with net outcome below zero R.',
    netR: round(equity), expectancyR: closed.length ? round(equity / closed.length) : null,
    medianR: median(rs), winRate: closed.length ? round(wins.length / closed.length) : null, winRateUncertainty: wilson95(wins.length, closed.length), expectancyUncertainty: meanR95(rs),
    profitFactor: grossLoss > 0 ? round(grossWin / grossLoss) : grossWin > 0 ? null : 0,
    maxDrawdownR: round(dd), averageBarsHeld: round(average(holds)), conservativeSameBarStopFirst: ambiguous.length
  });
}
function valueFor(row, key) {
  if (key === 'year') return row.event && finite(row.event.decisionAt) ? String(new Date(row.event.decisionAt).getUTCFullYear()) : 'unknown';
  if (key === 'session') return row.session || 'unknown';
  if (key === 'regime') return row.match && row.match.context || 'unknown';
  if (key === 'pattern') return row.match && row.match.patternId || 'abstained';
  return row[key] == null ? 'unknown' : String(row[key]);
}
function breakdown(rows, key) {
  const buckets = new Map(); for (const row of rows || []) { const name = valueFor(row, key); const list = buckets.get(name) || []; list.push(row); buckets.set(name, list); }
  return Object.freeze([...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, list]) => Object.freeze({ [key]: name, ...measures(list) })));
}
function allBreakdowns(rows) { return Object.freeze(Object.fromEntries(['pattern', 'year', 'assetClass', 'instrument', 'timeframe', 'venue', 'broker', 'session', 'regime'].map(key => [key, breakdown(rows, key)]))); }
/* Manual-review annotations document detector misses without quietly changing
   the mechanical occurrence ledger. */
function misses(rawLedger, annotations) {
  const raw = new Set((rawLedger || []).filter(x => x.type === 'RAW_MATCH').map(x => `${x.datasetId}|${x.decisionAt}|${x.patternId}`));
  const expected = Array.isArray(annotations) ? annotations : [];
  const records = expected.map((x, i) => { const valid = x && typeof x.datasetId === 'string' && finite(x.decisionAt) && typeof x.patternId === 'string'; const key = valid ? `${x.datasetId}|${x.decisionAt}|${x.patternId}` : null; return Object.freeze({ id: x && x.id || `manual-${i + 1}`, valid, datasetId: x && x.datasetId || null, decisionAt: x && x.decisionAt || null, patternId: x && x.patternId || null, detected: !!(key && raw.has(key)) }); });
  return Object.freeze({ definition: 'A manually reviewed, versioned expected occurrence that has no raw detector match at the same dataset, completed decision timestamp, and pattern identifier.', reviewed: records.length, missed: records.filter(x => x.valid && !x.detected).length, invalidAnnotations: records.filter(x => !x.valid).length, records });
}
module.exports = { measures, breakdown, allBreakdowns, misses, wilson95, meanR95 };
