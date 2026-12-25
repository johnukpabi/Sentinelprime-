'use strict';
/* AMUN-RA research-ledger integrity checks. This module cannot approve a
   strategy or release. It only proves whether a produced ledger still matches
   its own recorded hash chain. */
const crypto = require('crypto');

const stable = x => {
  if (Array.isArray(x)) return '[' + x.map(stable).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
  return JSON.stringify(x);
};
const hash = x => crypto.createHash('sha256').update(x).digest('hex');
const ZERO = '0'.repeat(64);

function verifyChain(rows) {
  const errors = [];
  let previous = ZERO;
  for (let i = 0; i < (rows || []).length; i++) {
    const row = rows[i] || {};
    if (row.index !== i) errors.push({ index: i, issue: 'index', expected: i, actual: row.index });
    if (row.previous !== previous) errors.push({ index: i, issue: 'previous', expected: previous, actual: row.previous });
    const copy = { ...row }; delete copy.rowHash;
    const expected = hash(stable(copy));
    if (row.rowHash !== expected) errors.push({ index: i, issue: 'rowHash', expected, actual: row.rowHash || null });
    previous = row.rowHash || previous;
  }
  return Object.freeze({ schema: 'AMUN_RA_LEDGER_INTEGRITY_V1', valid: errors.length === 0, rows: (rows || []).length, rootHash: (rows || []).length ? previous : ZERO, errors: Object.freeze(errors) });
}

/* This deliberately never returns releaseEligible:true. Market validation,
   independent review, authenticated owner review, and John approval cannot be
   inferred by software from an OHLC backtest. */
function readiness({ quality, ledgerIntegrity, summary } = {}) {
  const stress = summary && summary.byStress || {};
  const replayCount = Object.values(stress).reduce((n, group) => n + Object.values(group || {}).reduce((m, x) => m + (+x.closed || 0), 0), 0);
  const hasStress = name => Object.values(stress[name] || {}).some(x => (+x.observations || 0) > 0);
  const checks = Object.freeze([
    { id: 'licensed-data', ok: !!(quality && quality.researchEligible), detail: 'Every dataset must pass the licence, hash, completed-bar, cost, and quality gate.' },
    { id: 'immutable-ledger', ok: !!(ledgerIntegrity && ledgerIntegrity.valid), detail: 'Every occurrence and replay row must match the recorded hash chain.' },
    { id: 'cost-stress', ok: hasStress('base') && hasStress('double') && hasStress('triple'), detail: 'Base, double, and triple adverse-cost results must all contain recorded observations.' },
    { id: 'replay-observations', ok: replayCount > 0, detail: 'A qualified corpus must produce recorded replay observations; zero is not evidence of an edge.' },
    { id: 'walk-forward', ok: false, detail: 'Chronological walk-forward selection and testing have not yet been recorded.' },
    { id: 'locked-oos', ok: false, detail: 'An untouched locked out-of-sample result has not yet been recorded.' },
    { id: 'owner-review', ok: false, detail: 'John has not reviewed validated results on an authenticated owner device.' },
    { id: 'explicit-approval', ok: false, detail: 'No explicit approval exists for alerts, integration, or release.' }
  ]);
  return Object.freeze({
    schema: 'AMUN_RA_READINESS_V1',
    status: 'NOT_RELEASE_READY',
    releaseEligible: false,
    readyChecks: checks.filter(x => x.ok).map(x => x.id),
    missingChecks: checks.filter(x => !x.ok).map(x => x.id),
    checks,
    reason: 'AMUN-RA remains offline research. A software report cannot approve its own market release.'
  });
}

module.exports = { stable, verifyChain, readiness, ZERO };
