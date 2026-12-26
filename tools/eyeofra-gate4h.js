'use strict';
/* SENTINEL PRIME · EYE OF RA — TRUE 4H GATE TRIAL (research only).
   Takes the 10 frozen hunt100 candidates and replays their EXACT rules, every bar,
   on TRUE OANDA NY-aligned 4H candles (fetched via eyeofra-fetch10.js --oanda,
   practice token, use-and-delete). Selection was made on Yahoo-daily/Binance data,
   so this is out-of-sample ACROSS datasets — but it is NOT a fresh frozen split;
   both the full sequential run and a last-35%-by-time slice are reported.
   Gate criteria (research-gate POLICY): test winRate >= 0.98, >= 40 closed trades,
   >= 4 years span, triple-cost expectancy > 0. Pass => SENTINEL_REVIEW_REQUIRED max.
   liveDeploymentAllowed stays false regardless — human review decides. */
const fs = require('fs');
const path = require('path');
const Hunt = require('./eyeofra-hunt100');
const Features = require('../src/lib/eyeofra/features');
const Structure = require('../src/lib/eyeofra/structure');
const Zones = require('../src/lib/eyeofra/zones');
const Ledger = require('../src/lib/eyeofra/ledger');
const Replay = require('../src/lib/eyeofra/replay');
const Costs = require('../src/lib/eyeofra/execution-cost');

const TOOLS = __dirname;
const DATA = path.join(TOOLS, 'eyeofra-data');
const REPORT = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-hunt100-report.json'), 'utf8'));
const OUT_JSON = path.join(TOOLS, 'eyeofra-gate4h-report.json');
const OUT_MD = path.join(TOOLS, 'eyeofra-gate4h.md');
const DEMO_COST = Hunt.DEMO_COST;
let POLICY = { minTrades: 40, minYears: 4, minOosWinRate: 0.98 };
try { const rg = require('../src/lib/eyeofra/research-gate'); if (rg && rg.POLICY) POLICY = { ...POLICY, ...rg.POLICY }; } catch (e) { /* defaults stand */ }
const fx = (x, d = 4) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(d));

function buildAllRows(bars) {
  const prepared = Features.prepare(bars);
  const structStates = Structure.analyse(bars);
  const cursor = Zones.createCursor(bars, { structureStates: structStates });
  const rows = new Map();
  for (let i = 0; i < bars.length; i++) {
    const snap = cursor.step(i);
    if (i < 300) continue;
    const dna = Features.contextualDNA(bars, i, prepared);
    if (!dna || !Number.isFinite(dna.atr) || !(dna.atr > 0)) continue;
    rows.set(i, {
      t: bars[i].t, close: bars[i].c, atr: dna.atr,
      trend: Math.sign((structStates[i] && structStates[i].trend) || 0),
      dDem: snap.distanceToDemandATR, dSup: snap.distanceToSupplyATR,
      closeRet: dna.numeric.closeReturnATR,
      acceptHi: dna.events && dna.events.acceptHigh_20 ? 1 : 0,
      acceptLo: dna.events && dna.events.acceptLow_20 ? 1 : 0,
    });
  }
  if (global.gc) global.gc();
  return rows;
}

let MANIFEST = {};
try { MANIFEST = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-arsenal-manifest.json'), 'utf8')); } catch (e) { /* manifest optional */ }
function oandaFileFor(symbol) {
  // manifest maps appSym -> exact written file (OANDA ids differ: USOIL=WTICO_USD, GER40=DE30_EUR...)
  for (const e of Object.values(MANIFEST)) {
    if (e && e.appSym === symbol && e.timeframe === '4H' && String(e.source || '').toLowerCase().includes('oanda')) {
      const f = path.join(DATA, e.file);
      if (fs.existsSync(f)) return f;
    }
  }
  const f = path.join(DATA, symbol + '-4H.json');
  if (fs.existsSync(f)) {
    try { const head = JSON.parse(fs.readFileSync(f, 'utf8')); if (String(head.source || '').toLowerCase().includes('oanda')) return f; } catch (e) { /* fall through */ }
  }
  return null;
}

function trialCandidate(cand) {
  const ds = REPORT.datasets.find((d) => d.symbol === cand.symbol);
  const ofile = oandaFileFor(cand.symbol);
  const file = ofile || (ds && ds.file);
  if (!file) return { id: cand.id, symbol: cand.symbol, error: 'no dataset found' };
  const { symbol, tf, bars } = Hunt.loadDataset(path.basename(file)); // loadDataset joins its own data dir
  let source = ds ? ds.source : 'unknown';
  try { const hd = JSON.parse(fs.readFileSync(path.isAbsolute(file) ? file : path.join(TOOLS, file), 'utf8')); if (hd && hd.source) source = hd.source; } catch (e) { /* ds.source stands */ }
  const rows = buildAllRows(bars);
  const idxs = [...rows.keys()].sort((a, b) => a - b);
  const sliceStartT = bars[Math.floor(bars.length * 0.65)].t;
  const mk = () => ({ finals: 0, wins: 0, losses: 0, open: 0, skips: 0, agg: { BASE: { n: 0, sum: 0 }, DOUBLE: { n: 0, sum: 0 }, TRIPLE: { n: 0, sum: 0 } } });
  const full = mk(), slice = mk();
  for (const i of idxs) {
    const row = rows.get(i);
    const plan = Hunt.decide(row, cand.params);
    if (!plan) continue;
    const buckets = [full];
    if (row.t >= sliceStartT) buckets.push(slice);
    for (const b of buckets) b.finals++;
    try {
      const record = Ledger.confirm({
        instrument: symbol, observedAt: row.t, decisionAt: row.t,
        evidence: { ruleId: 'EYE_OF_RA_GATE4H', candidateId: cand.id },
        plan: { ...plan, timeframe: tf },
      });
      const rep = Replay.replay(record, bars.slice(i + 1), { startIndex: 0, maxBars: Hunt.REPLAY_CAP });
      let grossR = null;
      if (rep.outcome === 'WIN') grossR = record.plan.rewardR[record.plan.targets.length - 1];
      else if (rep.outcome === 'LOSS') grossR = -1;
      for (const b of buckets) {
        if (rep.outcome === 'WIN') b.wins++;
        else if (rep.outcome === 'LOSS') b.losses++;
        else if (rep.outcome === 'OPEN') b.open++;
        if (grossR !== null) for (const c of Costs.stress(record.plan, { atr: row.atr, assumption: DEMO_COST })) { b.agg[c.condition].n++; b.agg[c.condition].sum += grossR - c.costR; }
      }
    } catch (e) { for (const b of buckets) b.skips++; }
  }
  const fin = (b) => {
    const closed = b.wins + b.losses;
    const exp = {};
    for (const c of ['BASE', 'DOUBLE', 'TRIPLE']) exp[c] = b.agg[c].n ? +(b.agg[c].sum / b.agg[c].n).toFixed(4) : null;
    return { finals: b.finals, closed, wins: b.wins, losses: b.losses, open: b.open, skips: b.skips, winRate: closed ? +(b.wins / closed).toFixed(4) : null, expectancyNetR: exp };
  };
  const years = bars.length > 1 ? +(((bars[bars.length - 1].t - bars[0].t) / (365.25 * 86400000)).toFixed(2)) : 0;
  const F = fin(full), S = fin(slice);
  const checks = {
    fullWin98: F.winRate != null && F.winRate >= POLICY.minOosWinRate,
    fullTrades40: F.closed >= POLICY.minTrades,
    years4: years >= POLICY.minYears,
    fullTriplePos: F.expectancyNetR.TRIPLE != null && F.expectancyNetR.TRIPLE > 0,
  };
  const pass = checks.fullWin98 && checks.fullTrades40 && checks.years4 && checks.fullTriplePos;
  console.log(`[gate4h] ${cand.id} ${symbol} [${tf}/${source}] full closed=${F.closed} win=${F.winRate == null ? '—' : (F.winRate * 100).toFixed(2) + '%'} expTRIPLE=${fx(F.expectancyNetR.TRIPLE)} sliceClosed=${S.closed} sliceWin=${S.winRate == null ? '—' : (S.winRate * 100).toFixed(2) + '%'} -> ${pass ? 'PASS' : 'FAIL'}`);
  return {
    id: cand.id, symbol, tf, source, file: path.basename(file), bars: bars.length, years,
    from: new Date(bars[0].t).toISOString().slice(0, 10), to: new Date(bars[bars.length - 1].t).toISOString().slice(0, 10),
    params: cand.params, full: F, sliceLast35: S, checks, verdict: pass ? 'SENTINEL_REVIEW_REQUIRED' : 'FAIL',
    hunt100Test: cand.test || null,
  };
}

function main() {
  const ids = REPORT.selectedFrozen && REPORT.selectedFrozen.length
    ? REPORT.selectedFrozen
    : REPORT.candidates.slice(0, 10).map((c) => c.id);
  const cands = ids.map((id) => REPORT.candidates.find((c) => c.id === id)).filter(Boolean);
  console.log(`[gate4h] frozen candidates: ${cands.length}`);
  const results = cands.map(trialCandidate);
  const payload = {
    tool: 'tools/eyeofra-gate4h.js', generatedAt: new Date().toISOString(), liveDeploymentAllowed: false,
    method: 'frozen hunt100 candidate rules replayed every-bar (no checkpoint sampling) on TRUE OANDA NY-aligned 4H (2015->now, practice fetch, token use-and-delete). Selection data was Yahoo-daily/Binance — out-of-sample across datasets, not a fresh frozen split. Full-run + last-35%-by-time slice reported. POLICY: winRate>=' + POLICY.minOosWinRate + ', closed>=' + POLICY.minTrades + ', years>=' + POLICY.minYears + ', expTRIPLE>0.',
    policy: POLICY, results,
    passed: results.filter((r) => r.verdict === 'SENTINEL_REVIEW_REQUIRED').map((r) => r.id),
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2));

  const L = [];
  L.push('# Eye of Ra — TRUE 4H GATE TRIAL (OANDA NY-aligned)');
  L.push('');
  L.push('- **Research only — liveDeploymentAllowed = false.** Even a PASS here means SENTINEL_REVIEW_REQUIRED (human review), never auto-live.');
  L.push('- Method: the 10 frozen hunt100 rules replayed **every bar** on true OANDA 4H candles (2015→now). Selection came from Yahoo-daily/Binance data, so this is out-of-sample *across datasets* — honestly not a fresh frozen split. Both full-history and last-35% slice are shown.');
  L.push(`- Gate: win ≥ ${(POLICY.minOosWinRate * 100).toFixed(0)}% · closed ≥ ${POLICY.minTrades} · years ≥ ${POLICY.minYears} · triple-cost expectancy > 0. **Passed: ${payload.passed.length}/10**`);
  L.push('');
  L.push('| Candidate | Symbol | Data | Bars (years) | Full: closed · win% · exp TRIPLE | Last-35% slice: closed · win% | Verdict |');
  L.push('|-----------|--------|------|--------------|--------------------------------|------------------------------|---------|');
  for (const r of results) {
    if (r.error) { L.push(`| ${r.id} | ${r.symbol} | — | — | ${r.error} | — | FAIL |`); continue; }
    const F = r.full, S = r.sliceLast35;
    L.push(`| ${r.id} | ${r.symbol} ${r.tf} | ${r.source} | ${r.bars} (${r.years}y) | ${F.closed} · ${F.winRate == null ? '—' : (F.winRate * 100).toFixed(2) + '%'} · ${fx(F.expectancyNetR.TRIPLE)}R | ${S.closed} · ${S.winRate == null ? '—' : (S.winRate * 100).toFixed(2) + '%'} | **${r.verdict}** |`);
  }
  L.push('');
  for (const r of results) {
    if (r.error) continue;
    const c = r.checks;
    L.push(`- \`${r.id}\` ${r.symbol}: win98 ${c.fullWin98 ? '✓' : '✗'} · trades40 ${c.fullTrades40 ? '✓' : '✗'} · years4 ${c.years4 ? '✓' : '✗'} · triple>0 ${c.fullTriplePos ? '✓' : '✗'} · frozen-test for reference: ${r.hunt100Test ? `closed ${r.hunt100Test.closed}, win ${(r.hunt100Test.winRate * 100).toFixed(1)}%` : '—'}`);
  }
  L.push('');
  L.push('_Generated by `tools/eyeofra-gate4h.js`. Token used once via environment (practice), never persisted. Research only._');
  fs.writeFileSync(OUT_MD, L.join('\n') + '\n');
  console.log(`\nwrote ${OUT_MD}\nwrote ${OUT_JSON}`);
  console.log(`PASSED: ${payload.passed.length}/10 ${payload.passed.join(', ')}`);
}

main();
