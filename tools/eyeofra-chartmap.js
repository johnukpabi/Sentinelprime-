'use strict';
/* SENTINEL PRIME · EYE OF RA — chart-map research PAGE generator (stage 6).
   Regenerates the frozen-test trades of the hunt100 100% USOIL candidates with the
   exact hunt100 pipeline (decide/extractRows + Ledger/Replay/Costs), verifies the
   regenerated counts against the report, and renders one locked-plan SVG chart-map
   per trade using src/public/eyeofra-map.js. Self-contained HTML, research only. */
const fs = require('fs');
const path = require('path');
const Hunt = require('./eyeofra-hunt100');
const Ledger = require('../src/lib/eyeofra/ledger');
const Replay = require('../src/lib/eyeofra/replay');
const Costs = require('../src/lib/eyeofra/execution-cost');
const EyeMap = require('../src/public/eyeofra-map');

const TOOLS = __dirname;
const REPORT = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-hunt100-report.json'), 'utf8'));
const OUT_HTML = path.join(TOOLS, 'eyeofra-chartmap.html');
const OUT_JSON = path.join(TOOLS, 'eyeofra-chartmap-data.json');
const GATE_JSON = path.join(TOOLS, 'eyeofra-gate-report.json');
const REPLAY_CAP = Hunt.REPLAY_CAP || 400;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dstr = (t) => new Date(t).toISOString().slice(0, 10);
const f2 = (x) => (x == null ? '—' : Number(x).toFixed(2));

function regenerateTrades(cand, bars, trainEnd) {
  const { rows, testCk } = Hunt.extractRows(bars, cand.tf, trainEnd, 'test');
  const trades = [];
  let finals = 0, wins = 0, losses = 0, open = 0, skips = 0;
  for (const i of testCk) {
    const row = rows.get(i);
    if (!row) continue;
    const plan = Hunt.decide(row, cand.params);
    if (!plan) continue;
    finals++;
    try {
      const record = Ledger.confirm({
        instrument: cand.symbol, observedAt: row.t, decisionAt: row.t,
        evidence: { ruleId: 'HUNT100_CHARTMAP', candidateId: cand.id },
        plan: { ...plan, timeframe: cand.tf },
      });
      const rep = Replay.replay(record, bars.slice(i + 1), { startIndex: 0, maxBars: REPLAY_CAP });
      let grossR = null;
      if (rep.outcome === 'WIN') { grossR = record.plan.rewardR[record.plan.targets.length - 1]; wins++; }
      else if (rep.outcome === 'LOSS') { grossR = -1; losses++; }
      else if (rep.outcome === 'OPEN') { open++; }
      const net = {};
      if (grossR !== null) for (const c of Costs.stress(record.plan, { atr: row.atr, assumption: Hunt.DEMO_COST })) net[c.condition] = +(grossR - c.costR).toFixed(4);
      trades.push({
        candidateId: cand.id, index: i, t: row.t, date: dstr(row.t), side: plan.side,
        entry: plan.entry, stop: plan.stop, targets: plan.targets,
        outcome: rep.outcome, grossR: grossR == null ? null : +grossR.toFixed(4), netR: net,
        targetHits: rep.targetHits, planSeal: record.planSeal,
        record, // internal only; stripped before JSON write
      });
    } catch (e) { skips++; }
  }
  return { trades, counts: { finals, wins, losses, open, skips, closed: wins + losses } };
}

function main() {
  const onlyId = (process.argv.find((a) => a.startsWith('--id=')) || '').slice(5) || null;
  const targets = REPORT.candidates.filter((c) => c.test && c.symbol === 'USOIL' && c.test.winRate === 1 && (!onlyId || c.id === onlyId));
  if (!targets.length) throw new Error('No USOIL frozen-100% candidates in hunt100 report (try --id=<candidateId>)');

  const dsBySymbol = new Map(REPORT.datasets.map((d) => [d.symbol, d]));
  const gateLine = fs.existsSync(GATE_JSON)
    ? (() => { const g = JSON.parse(fs.readFileSync(GATE_JSON, 'utf8')); const pass = (g.results || []).filter((r) => r.pass).length; return `Strict gate audit: **${pass}/${(g.results || []).length} pass** — see eyeofra-gate.md. Expected: none pass yet (n=13–14 < 40, daily interim data, no walk-forward/statistics yet).`; })()
    : 'Run tools/eyeofra-gate.js for the strict gate audit.';

  const page = [];
  const data = { generatedAt: new Date().toISOString(), tool: 'tools/eyeofra-chartmap.js', liveDeploymentAllowed: false, candidates: [] };

  page.push('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">');
  page.push('<title>Eye of Ra — Chart Map (Research)</title><style>');
  page.push('body{background:#0b0906;color:#e8ddc8;font-family:system-ui,Segoe UI,Arial,sans-serif;margin:0;padding:20px}');
  page.push('h1{color:#f6c453;font-size:22px;margin:0 0 4px}h2{color:#f6c453;font-size:17px;margin:26px 0 6px}');
  page.push('.warn{border:1.5px solid #b45309;background:#1c1206;border-radius:10px;padding:12px 14px;font-size:13px;line-height:1.55}');
  page.push('.card{border:1px solid #4a3a17;background:#14100a;border-radius:12px;padding:12px;margin:12px 0}');
  page.push('.meta{font-size:12.5px;color:#cbbd97;line-height:1.6}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(520px,1fr));gap:14px}');
  page.push('figure{margin:0;border:1px solid #3a2d12;border-radius:10px;padding:8px;background:#0f0c07}figcaption{font-size:12px;color:#e8ddc8;padding:6px 2px 2px}');
  page.push('svg{width:100%;height:auto;display:block}.win{color:#34d399;font-weight:700}.open{color:#f6c453;font-weight:700}code{color:#f6c453}');
  page.push('</style></head><body>');
  page.push('<h1>👁 Eye of Ra — Chart Map <span style="font-size:13px;color:#b8a678">(research page · stage 6)</span></h1>');
  page.push('<div class="meta">Locked-plan TradingView-style risk/reward maps for the hunt100 frozen-100% USOIL candidates, regenerated trade-by-trade with the exact hunt pipeline (decide → Ledger seal → Replay → triple-cost stress). Research only — <b>liveDeploymentAllowed = false</b>.</div>');
  page.push(`<div class="warn">⚠️ <b>Read before trusting any “100%”:</b> data is <b>Yahoo daily interim (CL=F)</b>, not true OANDA 4H. Samples are tiny (<b>n=13–14</b> closed) after searching <b>${REPORT.candidatesTested.toLocaleString()} candidates</b> — multiple-testing inflation is expected. ${esc(gateLine.replace(/\*\*/g, ''))} The gate bar (win ≥98% + triple-cost expectancy &gt; 0 + ≥40 trades + ≥4 years + walk-forward + PBO/SPA) is unchanged.</div>`);

  for (const cand of targets) {
    const ds = dsBySymbol.get(cand.symbol);
    const { symbol, tf, bars } = Hunt.loadDataset(ds.file);
    const trainEnd = Math.floor(bars.length * 0.6);
    const { trades, counts } = regenerateTrades(cand, bars, trainEnd);
    const rt = cand.test;
    const match = counts.finals === rt.finals && counts.wins === rt.wins && counts.losses === rt.losses && counts.open === rt.open;
    console.log(`${cand.id} ${symbol}: regenerated finals=${counts.finals} wins=${counts.wins} losses=${counts.losses} open=${counts.open} | report finals=${rt.finals} wins=${rt.wins} losses=${rt.losses} open=${rt.open} | ${match ? 'MATCH ✓' : 'MISMATCH ✗'}`);
    if (!match) page.push(`<div class="warn">⚠️ Regenerated counts differ from the hunt report for ${esc(cand.id)} — investigate before trusting this page.</div>`);

    const p = cand.params;
    page.push(`<h2>${esc(cand.symbol)} · ${esc(cand.tf)} · <code>${esc(cand.id)}</code></h2>`);
    page.push(`<div class="card meta">Plan <b>${esc(p.plan)}</b> (stop ${p.stopMult}×ATR, target ${p.kind === 'triple' ? 'triple-final' : p.mult + 'R'}) · filters trend=${p.trend} zone≤${p.zoneMax == null ? 'none' : p.zoneMax} momentum=${p.momentum} dispMin=${p.dispMin} accept20=${p.accept20}<br>`);
    page.push(`Train: closed ${cand.train.closed}, win ${(cand.train.winRate * 100).toFixed(1)}%, exp TRIPLE ${f2(cand.train.expectancyNetR.TRIPLE)}R &nbsp;|&nbsp; <b>Frozen test (unseen): closed ${rt.closed}, win ${(rt.winRate * 100).toFixed(1)}%, exp BASE ${f2(rt.expectancyNetR.BASE)} / DOUBLE ${f2(rt.expectancyNetR.DOUBLE)} / TRIPLE ${f2(rt.expectancyNetR.TRIPLE)}R</b> &nbsp;|&nbsp; Regenerated: ${match ? '✓ matches report' : '✗ MISMATCH'}<br>`);
    page.push(`Data: ${esc(ds.file)} · ${esc(ds.source)} · ${bars.length} bars ${dstr(bars[0].t)} → ${dstr(bars[bars.length - 1].t)} · trainEnd=${trainEnd} (+${Hunt.PURGE}-bar purge) · replay cap ${REPLAY_CAP} bars · declared demo costs.</div>`);
    page.push('<div class="grid">');
    for (const tr of trades) {
      const from = Math.max(0, tr.index - 20);
      const to = Math.min(bars.length, tr.index + 41);
      const win = bars.slice(from, to);
      const lastBar = win[win.length - 1];
      const map = Ledger.chartMap(tr.record, { currentPrice: lastBar.c, asOf: lastBar.t });
      const svg = EyeMap.renderSvg(win, map, { width: 1000, height: 420, decimals: 2, title: `${cand.symbol} ${cand.tf} · ${tr.date} · ${tr.side.toUpperCase()}` });
      const oc = tr.outcome === 'WIN' ? '<span class="win">WIN</span>' : tr.outcome === 'OPEN' ? '<span class="open">OPEN (still running at cap/end)</span>' : tr.outcome;
      page.push(`<figure>${svg}<figcaption><b>${esc(tr.date)}</b> · ${esc(tr.side.toUpperCase())} · entry ${f2(tr.entry)} · stop ${f2(tr.stop)} · target(s) ${tr.targets.map(f2).join(' / ')} · ${oc}${tr.grossR != null ? ` · gross ${f2(tr.grossR)}R · net TRIPLE ${f2(tr.netR.TRIPLE)}R` : ''}</figcaption></figure>`);
    }
    page.push('</div>');

    data.candidates.push({
      id: cand.id, symbol: cand.symbol, tf: cand.tf, params: cand.params,
      reportTrain: cand.train, reportTest: cand.test, regenerated: counts, match,
      trades: trades.map(({ record, ...rest }) => rest),
    });
    if (global.gc) global.gc();
  }

  page.push('<div class="meta" style="margin-top:18px">Method: hunt100 decide() at confirmed checkpoints → Ledger.confirm() sealed plan (immutable entry/stop/targets) → Replay conservative stop-first → execution-cost BASE/DOUBLE/TRIPLE stress. Charts: src/public/eyeofra-map.js locked-plan SVG (green reward zones, red risk zone, LIVE price). This page changes no live app code and deploys nothing.</div>');
  page.push('</body></html>');
  fs.writeFileSync(OUT_HTML, page.join('\n'));
  fs.writeFileSync(OUT_JSON, JSON.stringify(data, null, 2));
  console.log(`wrote ${OUT_HTML} (${fs.statSync(OUT_HTML).size} bytes)`);
  console.log(`wrote ${OUT_JSON}`);
}

main();
