'use strict';
/* SENTINEL PRIME · EYE OF RA — backtested performers writer (research only).
 *
 * Reads tools/eyeofra-hunt-report.json (ARSENAL_V1 full hunt) and WRITES the
 * performers as a readable sheet: tools/eyeofra-performers.md
 *   1) Frozen unseen-test performers — the only variants judged on unseen data.
 *   2) Every instrument ranked by its best TRAIN variant (strict TRIPLE-cost expectancy).
 * Train rankings are NOT proof of edge; the frozen test + sample size decide.
 * Gate (research-gate.js, unchanged): winRate >= 0.98, >=4yrs OOS, triple-cost
 * expectancy > 0. liveDeploymentAllowed stays false. Nothing here promotes anything.
 *
 * Usage: node tools/eyeofra-performers.js [--report tools/eyeofra-hunt-report.json]
 *        [--out tools/eyeofra-performers.md]
 */
const fs = require('fs');
const path = require('path');

const arg = (n, d) => { const eq = process.argv.find(a => a.startsWith('--' + n + '=')); if (eq) return eq.slice(n.length + 3); const i = process.argv.indexOf('--' + n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const REPORT = arg('report', path.join(__dirname, 'eyeofra-hunt-report.json'));
const OUT = arg('out', path.join(__dirname, 'eyeofra-performers.md'));

const f4 = v => (v === null || v === undefined || !Number.isFinite(v)) ? '—' : (+v).toFixed(4);
const pct = v => (v === null || v === undefined || !Number.isFinite(v)) ? '—' : (v * 100).toFixed(1) + '%';
const variant = p => !p ? '—' : `trend=${p.trend ? 'ON' : 'off'} zone=${p.zoneMax === null ? 'none' : p.zoneMax} mom=${p.momentum ? 'ON' : 'off'} risk=×${p.riskMult}`;
const sampleFlag = n => n >= 30 ? 'ok' : n >= 8 ? 'small' : '⚠ thin';

function gateVerdict(t) {
  if (!t) return '—';
  const winOk = t.winRate !== null && t.winRate >= 0.98;
  const costOk = t.expectancyNetR && Number.isFinite(t.expectancyNetR.TRIPLE) && t.expectancyNetR.TRIPLE > 0;
  if (winOk && costOk) return 'win+cost bars pass (still needs Sentinel review)';
  return `below gate (win ${pct(t.winRate)} < 98%${costOk ? '' : ', triple-cost ≤ 0'})`;
}

function main() {
  const r = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
  const L = [];
  L.push('# Eye of Ra — Backtested Performers');
  L.push('');
  L.push(`- Source hunt: \`${r.tool || 'tools/eyeofra-hunt.js'}\` · researchId \`${r.researchId}\``);
  L.push(`- Instruments: **${r.instrumentsCovered}** · Candidates tested: **${r.candidatesTested}** (32 variants × instruments)`);
  L.push(`- Ledger manifest hash: \`${r.ledgerManifestHash}\``);
  L.push(`- Scope: ${r.scope || ''}`);
  L.push('- **Research only — liveDeploymentAllowed = false.** Train rankings below are *not* proof; only the frozen unseen test counts, and thin samples prove nothing.');
  L.push('');

  /* ---- 1) Frozen unseen-test performers ---- */
  const tested = (r.candidates || []).filter(c => c.test).sort((a, b) =>
    (b.test.expectancyNetR.TRIPLE ?? -Infinity) - (a.test.expectancyNetR.TRIPLE ?? -Infinity));
  L.push('## 1) Frozen unseen-test performers (judged on never-seen data)');
  L.push('');
  L.push('| # | Instrument | TF | Variant | Test trades | Win% | Exp BASE | Exp DOUBLE | Exp TRIPLE | Gate verdict |');
  L.push('|---|-----------|----|---------|-------------|------|----------|------------|------------|--------------|');
  tested.forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.symbol} | ${c.tf} | ${variant(c.params)} | ${c.test.closed} | ${pct(c.test.winRate)} | ${f4(c.test.expectancyNetR.BASE)} | ${f4(c.test.expectancyNetR.DOUBLE)} | ${f4(c.test.expectancyNetR.TRIPLE)} | ${gateVerdict(c.test)} |`);
  });
  if (!tested.length) L.push('| — | (no frozen candidate reached the unseen test) | | | | | | | | |');
  L.push('');

  /* ---- 2) Every instrument ranked by best train variant ---- */
  const ranked = [...(r.perInstrumentBest || [])].filter(p => p.bestId).sort((a, b) =>
    (b.train.expectancyNetR.TRIPLE ?? -Infinity) - (a.train.expectancyNetR.TRIPLE ?? -Infinity));
  L.push('## 2) All instruments ranked by best TRAIN variant (strict triple-cost expectancy)');
  L.push('');
  L.push('Train = first 60% of each instrument history. Ranking here only orders the hunt — it is **not** out-of-sample proof.');
  L.push('');
  L.push('| Rank | Instrument | TF | Best variant | Train trades | Win% | Exp BASE | Exp DOUBLE | Exp TRIPLE | Sample |');
  L.push('|------|-----------|----|--------------|--------------|------|----------|------------|------------|--------|');
  ranked.forEach((p, i) => {
    L.push(`| ${i + 1} | ${p.symbol} | ${p.tf} | ${variant(p.params)} | ${p.train.closed} | ${pct(p.train.winRate)} | ${f4(p.train.expectancyNetR.BASE)} | ${f4(p.train.expectancyNetR.DOUBLE)} | ${f4(p.train.expectancyNetR.TRIPLE)} | ${sampleFlag(p.train.closed)} |`);
  });
  L.push('');

  /* ---- 3) Honest counts ---- */
  const cands = r.candidates || [];
  const eligible = cands.filter(c => c.train.closed >= 8);
  const posTriple = eligible.filter(c => Number.isFinite(c.train.expectancyNetR.TRIPLE) && c.train.expectancyNetR.TRIPLE > 0);
  const withBest = ranked.filter(p => p.train.closed >= 8);
  const thin = ranked.filter(p => p.train.closed < 8);
  L.push('## 3) Honest counts');
  L.push('');
  L.push(`- Candidates with ≥8 train trades: **${eligible.length}** of ${cands.length}; of those, positive triple-cost train expectancy: **${posTriple.length}**.`);
  L.push(`- Instruments whose best train variant has ≥8 trades: **${withBest.length}** of ${ranked.length} (thin/noisy best on the rest: **${thin.length}**).`);
  L.push(`- Frozen unseen performers: **${tested.length}** — verdicts in section 1 (win% must reach 98% with a real sample to pass the gate; none does).`);
  L.push('');
  L.push('## 4) What this means');
  L.push('');
  L.push('- The 10yr+ × 75-instrument arena now exists and judges every rule the same strict way (frozen selection, unseen test, triple costs).');
  L.push('- **No performer above is proven.** Treating any train ranking as an edge would be exactly the self-deception the gate exists to block.');
  L.push('- Next evidence upgrades: true 4H 2015→now for the 51 app instruments (needs owner OANDA token), more checkpoints/trades per variant, then re-freeze and re-test.');
  L.push('');
  L.push('_Generated by `tools/eyeofra-performers.js` from `tools/eyeofra-hunt-report.json`. Regenerate after every hunt: `node tools/eyeofra-performers.js`._');
  L.push('');

  fs.writeFileSync(OUT, L.join('\n'));
  console.log(`performers written: ${OUT} (${ranked.length} instruments ranked, ${tested.length} frozen-tested)`);
}
main();
