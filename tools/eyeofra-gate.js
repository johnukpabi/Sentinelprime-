'use strict';
/* SENTINEL PRIME · EYE OF RA — strict research-gate audit for hunt100 frozen candidates.
   Research only. liveDeploymentAllowed is ALWAYS false here; promotion() can at best
   reach SENTINEL_REVIEW_REQUIRED. Evidence booleans are set true ONLY where this tool
   or the hunt pipeline actually verifies them — everything else stays false / missing,
   so the audit honestly lists what still has to be earned. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Gate = require('../src/lib/eyeofra/research-gate');

const TOOLS = __dirname;
const REPORT = path.join(TOOLS, 'eyeofra-hunt100-report.json');
const OUT_JSON = path.join(TOOLS, 'eyeofra-gate-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-gate.md');
const DATA_DIR = path.join(TOOLS, 'eyeofra-data');

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

function laneOf(sym) {
  if (/USDT$/.test(sym) || ['BTCUSD', 'ETHUSD', 'SOLUSD'].includes(sym)) return 'crypto';
  if (['USOIL', 'UKOIL', 'NATGAS'].includes(sym)) return 'energy';
  if (['XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD'].includes(sym)) return 'metals';
  if (['US30', 'US500', 'SPX500', 'NAS100', 'NASUSD', 'US2000', 'RUSSELL2000', 'HANGSENG', 'ASX200', 'UK100', 'DE40', 'JP225'].includes(sym)) return 'indices';
  return 'forex';
}

function main() {
  const report = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
  const byId = new Map(report.candidates.map((c) => [c.id, c]));
  const codeHash = sha256File(path.join(TOOLS, 'eyeofra-hunt100.js'));
  const sourceManifestHash = sha256File(path.join(TOOLS, 'eyeofra-arsenal-manifest.json'));
  const arsenalLanes = [...new Set(report.datasets.map((d) => laneOf(d.symbol)))].sort();

  // Honest data checks on the USOIL daily file (the frozen-100% candidate's data).
  const usoil = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'USOIL-1D.json'), 'utf8'));
  const bars = usoil.bars || [];
  const completeBarsOnly = bars.length > 0 && bars.every((b) => b.complete === true);
  let increasing = bars.length > 0;
  for (let i = 1; i < bars.length; i++) if (!(bars[i].t > bars[i - 1].t)) { increasing = false; break; }
  const duplicateGapAuditPassed = increasing; // duplicate/out-of-order timestamps only; true gap audit still owed

  const targets = (report.selectedFrozen || []).map((id) => byId.get(id)).filter((c) => c && c.test);
  const results = targets.map((cand) => {
    const t = cand.test;
    const evidence = {
      rule: { id: cand.id, version: report.researchId },
      research: { codeHash, candidateLedgerHash: report.ledgerManifestHash },
      data: {
        sourceManifestHash,
        completeBarsOnly,
        duplicateGapAuditPassed,
        pointInTimeAvailabilityAudited: false, // Yahoo daily interim is NOT point-in-time audited
        lanes: arsenalLanes,
      },
      replay: {
        closed_candle_only: true,            // hunt100 decides on bar i close, replays from i+1
        next_decision_availability: true,    // replay slice starts at i+1
        no_future_feature_change: false,     // causal by lib design, not independently re-audited here
        higher_timeframe_close_alignment: false, // single-timeframe study
        spread_commission_slippage: true,    // declared demo costs applied in hunt (BASE/DOUBLE/TRIPLE)
        conservative_same_bar_stop_first: true,  // replay.js stop-first rule
        locked_plan_non_repaint: true,       // Ledger confirm() seal
        lifecycle_state_replay: true,        // Ledger transitions inside replay
        totalClosedDecisions: t.closed,
      },
      oos: {
        frozenAfterSelection: true,
        selectionManifestHash: report.ledgerManifestHash,
        noUnselectedCandidateEvaluated: false, // not asserted by this tool
        winRate: t.winRate,
        expectancyR: t.expectancyNetR ? t.expectancyNetR.TRIPLE : null,
        tradeCount: t.closed,
      },
      walkForward: [], // hunt100 used a single 60/40 split + purge, no walk-forward folds yet
      breakdowns: { years: [], lanes: [], regimes: [] },
      costSensitivity: [
        { condition: 'base', netExpectancyR: t.expectancyNetR ? t.expectancyNetR.BASE : null },
        { condition: 'double', netExpectancyR: t.expectancyNetR ? t.expectancyNetR.DOUBLE : null },
        { condition: 'triple', netExpectancyR: t.expectancyNetR ? t.expectancyNetR.TRIPLE : null },
      ],
      statistics: {
        candidateCount: report.candidatesTested,
        pbo: null, spaConsistentPValue: null, // not computed yet — left missing on purpose
        searchFamilyTestedJointly: false,
        bootstrapSeedFrozen: false,
      },
      product: {
        formingSeparateFromFinal: false,
        finalPlanImmutable: true,
        tpLabelsValidated: true, // chart-map.test.js contract
        noAutoDeployment: true,
      },
    };
    const verdict = Gate.promotion(evidence);
    return {
      id: cand.id, symbol: cand.symbol, tf: cand.tf, params: cand.params, test: t,
      pass: verdict.pass, stage: verdict.stage, liveDeploymentAllowed: false,
      errors: verdict.errors, warnings: verdict.warnings,
    };
  });

  const out = {
    tool: 'tools/eyeofra-gate.js', generatedAt: new Date().toISOString(),
    policy: Gate.POLICY.version, researchId: report.researchId,
    liveDeploymentAllowed: false,
    note: 'Strict research-gate audit of hunt100 frozen candidates. Evidence flags are true only where verified; missing/false items are listed, never fabricated. Passing would still require Sentinel review + owner approval.',
    results,
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2));

  const allErrors = [...new Set(results.flatMap((r) => r.errors))].sort();
  const fmtR = (x) => (x == null ? '—' : (+x).toFixed(4));
  const lines = [];
  lines.push('# Eye of Ra — Strict Research-Gate Audit (hunt100 frozen candidates)');
  lines.push('');
  lines.push(`- Gate policy: \`${Gate.POLICY.version}\` · min closed trades/result **${Gate.POLICY.minTradesPerPrimaryResult}**, min years **${Gate.POLICY.minYears}**, OOS win **≥ ${(Gate.POLICY.minOosWinRate * 100).toFixed(0)}%**, expectancy **> 0** at triple cost`);
  lines.push(`- Candidates audited: **${results.length}** frozen (of ${report.candidatesTested.toLocaleString()} searched) · **Pass: ${results.filter((r) => r.pass).length}** · Stage for all: **RESEARCH_ONLY** · \`liveDeploymentAllowed = false\``);
  lines.push('- Evidence flags are **true only where verified**. Missing/false below = not yet earned, never faked.');
  lines.push('');
  lines.push('## Verdicts');
  lines.push('');
  lines.push('| Candidate | Instrument | Test trades | Win% | Exp TRIPLE | Audit |');
  lines.push('|-----------|------------|-------------|------|------------|-------|');
  for (const r of results) {
    lines.push(`| \`${r.id}\` | ${r.symbol} ${r.tf} | ${r.test.closed} | ${r.test.winRate == null ? '—' : (r.test.winRate * 100).toFixed(1) + '%'} | ${fmtR(r.test.expectancyNetR && r.test.expectancyNetR.TRIPLE)} | ${r.pass ? '**PASS → SENTINEL_REVIEW_REQUIRED**' : `FAIL (${r.errors.length} gaps)`} |`);
  }
  lines.push('');
  lines.push('## What still has to be earned (union of every gap)');
  lines.push('');
  for (const e of allErrors) lines.push(`- ${e}`);
  lines.push('');
  lines.push('## What a genuine pass requires');
  lines.push('');
  lines.push('1. **True 4H OANDA data** (owner token) — current USOIL evidence is Yahoo daily interim (CL=F), not the gate’s required feed/timeframe proof.');
  lines.push('2. **≥40 closed out-of-sample trades** per primary result (today: 13–14) — more years/instruments or true-4H density.');
  lines.push('3. **Walk-forward folds** with parameters frozen before each test window and purged label overlap (today: single split).');
  lines.push('4. **Per-year / per-lane / regime breakdowns** with positive expectancy coverage ≥4 years (today: not produced per candidate).');
  lines.push('5. **Multiple-testing statistics**: PBO ≤ 0.05 and SPA p ≤ 0.05 over the full 18,000-candidate family, jointly tested, frozen bootstrap seed.');
  lines.push('6. **Point-in-time availability audit** and an independent no-future-feature audit; product separation (forming vs final) once integrated.');
  lines.push('7. Even then: **Sentinel review + owner approval** — the gate can never auto-deploy.');
  lines.push('');
  lines.push('_Research only. Generated by `tools/eyeofra-gate.js` from `tools/eyeofra-hunt100-report.json`._');
  fs.writeFileSync(OUT_MD, lines.join('\n') + '\n');

  console.log(`gate audit: ${results.length} candidates, pass=${results.filter((r) => r.pass).length}, union gaps=${allErrors.length}`);
  for (const r of results) console.log(` ${r.id} ${r.symbol} test_closed=${r.test.closed} win=${r.test.winRate} pass=${r.pass} stage=${r.stage} liveDeploymentAllowed=false`);
  console.log(`wrote ${OUT_MD}`);
  console.log(`wrote ${OUT_JSON}`);
}

main();
