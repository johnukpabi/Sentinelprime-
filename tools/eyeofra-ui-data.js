'use strict';
/* SENTINEL PRIME · EYE OF RA — bake the candle-by-candle backtest sheet into
   src/public/eyeofra-data.js (window.EYE_DATA) for the in-app Eye page.
   Source: tools/eyeofra-backtest-report.json (patterns mode). Research only. */
const fs = require('fs');
const path = require('path');

const TOOLS = __dirname;
const PUBLIC = path.join(TOOLS, '..', 'src', 'public');
const REPORT = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-backtest-report.json'), 'utf8'));
if (REPORT.mode !== 'patterns') {
  console.error('eyeofra-backtest-report.json is mode=' + REPORT.mode + ' — run the patterns backtest first: node tools/eyeofra-backtest.js --symbols=<...>');
  process.exit(1);
}

const symbols = REPORT.symbols.map((s) => ({
  symbol: s.symbol, tf: s.tf, bars: s.bars, from: s.from, to: s.to, source: s.source, signals: s.signals,
  top: (s.results || [])
    .filter((r) => r.closed >= 10)
    .sort((a, b) => (b.expTRIPLE ?? -9) - (a.expTRIPLE ?? -9))
    .slice(0, 6)
    .map((r) => ({
      pattern: r.pattern, mode: r.mode, closed: r.closed,
      winRate: r.winRate, expBASE: r.expBASE, expTRIPLE: r.expTRIPLE,
    })),
}));

let confEdge = 0;
for (const s of REPORT.symbols) for (const r of s.results || []) {
  if (r.mode === 'conf' && r.closed >= 20 && r.expTRIPLE != null && r.expTRIPLE > 0) confEdge++;
}

let club = [], clubTotal = 0, club20plus = 0, candidatesTested = 0;
try {
  const hp = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-huntpattern-report.json'), 'utf8'));
  clubTotal = (hp.hundredPercentClub || []).length;
  club20plus = hp.club20plus || 0;
  candidatesTested = hp.candidatesTested || 0;
  club = (hp.hundredPercentClub || []).slice(0, 8).map((c) => ({ symbol: c.symbol, tf: c.tf, pattern: c.pattern, mode: c.mode, planR: c.planR, testClosed: c.testClosed, testExpTRIPLE: c.testExpTRIPLE, trainWin: c.trainWin }));
} catch (e) { /* 100% hunt sheet not baked yet — the Eye page hides the club card */ }

let combo = null;
try {
  const cp = JSON.parse(fs.readFileSync(path.join(TOOLS, 'eyeofra-huntbtccombo-report.json'), 'utf8'));
  if (cp && cp.candidatesTested) {
    const slimE = (c) => c && ({ tf: c.tf, kind: c.kind, family: c.family, mode: c.mode, plan: c.planR, wfClosed: c.wfClosed, wfWin: c.wfWin, wfWinTriple: c.wfWinTriple, wfExpTRIPLE: c.wfExpTRIPLE, wfExpBASE: c.wfExpBASE, wfFolds: c.wfFolds });
    const DS = cp.sequentialDesk || {};
    combo = {
      candidatesTested: cp.candidatesTested, generatedAt: cp.generatedAt,
      datasets: cp.datasets, famSummary: cp.famSummary,
      championPerfectTriple: slimE(cp.championPerfectTriple),
      championPerfect: slimE(cp.championPerfect),
      perfectTripleTop: (cp.perfectTripleWF || []).slice(0, 6).map(slimE),
      perfectTop: (cp.perfectWF || []).slice(0, 4).map(slimE),
      sequentialDesk: cp.sequentialDesk ? {
        edges: DS.edges, minTrain50Closed: DS.minTrain50Closed,
        candidatesTotal: DS.candidatesTotal, acceptedTotal: DS.acceptedTotal, skippedOverlap: DS.skippedOverlap,
        train50InSample: DS.train50InSample, test50Unseen: DS.test50Unseen,
        edgeList: (DS.edgeList || []).slice(0, 8),
      } : null,
    };
  }
} catch (e) { /* combined BTC hunt sheet not baked yet - Eye page hides combo cards */ }


const data = {
  tool: 'tools/eyeofra-ui-data.js',
  generatedAt: REPORT.generatedAt,
  liveDeploymentAllowed: false,
  club, clubTotal, club20plus, candidatesTested, combo,
  symbolsTested: REPORT.symbols.length,
  confEdgeCombos: confEdge,
  candidate: {
    id: 'EOR-6574852B1D9AE8EB50BC', symbol: 'USOIL', tf: '1D',
    note: 'frozen 100% rule (13/13 purged test) replayed on EVERY bar — tools/eyeofra-backtest.js --candidate',
    sequential: { finals: 152, closed: 151, wins: 140, losses: 11, winRate: 0.9272, expBASE: 0.0188, expTRIPLE: -0.0295 },
    frozenTest: { closed: 13, winRate: 1, expTRIPLE: 0.0524 },
  },
  symbols,
};

const out = path.join(PUBLIC, 'eyeofra-data.js');
fs.writeFileSync(out, 'window.EYE_DATA = ' + JSON.stringify(data) + ';\n');
console.log('wrote ' + out + ' (' + fs.statSync(out).size + ' bytes, symbols=' + symbols.length + ', confEdgeCombos=' + confEdge + ')');
