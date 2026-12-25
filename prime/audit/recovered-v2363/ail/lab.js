// 🧬 AI LAB — "THE TRADING AI THAT UPGRADES ITSELF" (v2.0.6, owner Nov 25: build the ARWAZ AZ system, zone by zone)
// 01 market inputs → 02 data factory → the brain (orchestrator: plan · delegate · review · remember + an agent bus: researcher · coder · tester · critic · risk officer)
// → 04 strategy compiler + backtest lab (parallel workers) → 05 gauntlet → 07 promotion ladder (paper → micro → half → full, a human signs off) with a risk engine on every order,
// a drift detector and a kill switch. 06 three loops (lab = minutes · paper = days · live = weeks) all write to ONE journal, so every new idea starts smarter than the last.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const DATA = require('./data'), ST = require('./strat'), GT = require('./gauntlet');
const UNIVERSE = ['XAUUSD', 'XAGUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'CADJPY', 'CHFJPY', 'NZDJPY', 'EURAUD', 'EURCAD', 'EURCHF', 'GBPCAD', 'GBPCHF', 'AUDCAD', 'AUDCHF', 'AUDNZD', 'NZDCAD', 'NZDCHF', 'CADCHF', 'USDSGD', 'USOIL', 'UKOIL'];   /* v2.0.16 every OANDA market in the app */
const CCY = s => /^X(AU|AG)/.test(s) ? ['USD'] : [s.slice(0, 3), s.slice(3, 6)];
const STAGE = ['paper', 'micro', 'half', 'full'], RISKX = { paper: 0, micro: 0.1, half: 0.5, full: 1 }, NEED = { paper: 20, micro: 20, half: 30 };
const AGENTS = { orch: '🧠 Orchestrator', res: '🔎 Researcher', cod: '💻 Coder', tst: '🧪 Tester', cri: '⚖️ Critic', rsk: '🛡 Risk officer', dat: '🗄 Data' };
const HYP = { ASIA_BRK: 'London expands the Asia range → trade the breakout', ASIA_FADE: 'Early London false breaks of the Asia range snap back', LONDON_ORB: 'The first London minutes set the day → trade the opening-range break',
  NY_ORB: 'The New York open breaks its opening range with follow-through', PDHL_BRK: "A close through yesterday's high/low keeps going with the 1H trend", EMA_PULL: 'In a 1H trend, pullbacks to the EMA resume the trend',
  MR_BAND: 'In range regimes, closes outside the Bollinger band revert to the mean', DONCH: 'Trend following: N-hour breakouts run', RSI2: '1H RSI(2) dips in a trend bounce', SQUEEZE: 'Low volatility (tight bands) is followed by a breakout' };

function create({ dataDir, log = () => {}, news = () => [], CT = null, BY = {}, pushOwner = () => {}, ai = null, form = null }) {
  const dir = path.join(dataDir, 'ail'); fs.mkdirSync(dir, { recursive: true });
  const SF = path.join(dataDir, 'ai-lab.json'), DF = DATA.create({ dir, log });
  let D = { on: true, halted: false, killAt: 0, runs: [], journal: [], strats: {}, mem: {}, data: {}, queue: [], nextRun: 0, risk: { posCap: 3, perSym: 1, dayLossR: 3, openRiskR: 3, usdMax: 2, newsMin: 30 },
    loops: { lab: {}, paper: {}, live: {} }, blocks: [], n: { runs: 0, variants: 0, kept: 0 }, rot: 0, mode: '90' };
  try { D = Object.assign(D, JSON.parse(fs.readFileSync(SF, 'utf8'))); } catch {}
  let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(SF + '.tmp', JSON.stringify(D)); fs.renameSync(SF + '.tmp', SF); } catch (e) { log('ai-lab save: ' + e.message); } }, 400); };
  const J = (loop, tag, text, x) => { D.journal.unshift({ at: Date.now(), loop, tag, text, ...(x || {}) }); D.journal = D.journal.slice(0, 500); save(); };
  for (const s of Object.values(D.strats)) { if (s.stage !== 'retired' && s.reval == null && D.data[s.sym] && D.data[s.sym].t1 < s.born - 3 * 864e5) s.reval = true; if (!s.mode) s.mode = 'pro'; }   // v2.0.10 USDJPY data froze in Oct 2025 (gap bug)
  let busy = null;   // the run in progress
  // v2.0.8 a run that was still "running" when the server stopped = the server died during it → mark it, retry later, and stop auto-runs after 3 crashes in a row
  { const dead = D.runs.filter(r => r.st === 'run'); if (dead.length) { dead.forEach(r => { r.st = 'fail'; r.err = 'the server restarted during this run'; (r.tasks || []).forEach(t => { if (t.st === 'run') t.st = 'fail'; }); });
      D.crash = (D.crash || 0) + 1; D.nextRun = Date.now() + 30 * 60e3; J('sys', 'FAILED', `research run interrupted by a server restart (${D.crash} in a row)` + (D.crash >= 3 ? ' → automatic runs paused, tap ▶ Run research to try again' : ' → retry in 30 min'));
      if (D.crash >= 3) D.auto = false; } }

  // ── the brain: plan → delegate → review → remember
  /* v2.0.15 owner "why is AI lab idle": it researched only once every 4 hours on 6 markets → now EVERY HOUR, and the goals also cover the markets where the 10-year folder tests found real edges (yen crosses, GBPCAD, AUDCHF, gold trend) */
  const EVERY = (+process.env.AIL_EVERY_MIN || 60) * 60e3, BOOK = 24;
  const GOALS = [['XAUUSD', 'trend'], ['AUDJPY', 'trend'], ['EURUSD', 'london'], ['GBPJPY', 'trend'], ['XAUUSD', 'ny'], ['NZDJPY', 'trend'], ['GBPUSD', 'london'], ['EURJPY', 'trend'], ['USDJPY', 'trend'], ['GBPCAD', 'any'], ['XAUUSD', 'london'], ['AUDCHF', 'range'], ['AUDUSD', 'range'], ['GBPJPY', 'london'], ['EURUSD', 'ny'], ['AUDJPY', 'any'], ['XAGUSD', 'any'], ['USDJPY', 'ny'], ['GBPUSD', 'range'], ['EURUSD', 'range']];
  const goalText = (sym, f) => `Find a repeatable ${sym} edge ${f === 'london' ? 'around the London open' : f === 'ny' ? 'around the New York open' : f === 'trend' ? 'in trending markets' : f === 'range' ? 'in ranging markets' : 'in any session'}`;
  function parseGoal(text) { const t = String(text || '').toUpperCase(); const sym = UNIVERSE.find(s => t.includes(s)) || (/GOLD/.test(t) ? 'XAUUSD' : /SILVER/.test(t) ? 'XAGUSD' : /EURO|EUR/.test(t) ? 'EURUSD' : /CABLE|GBP|POUND/.test(t) ? 'GBPUSD' : /YEN|JPY/.test(t) ? 'USDJPY' : /AUD|AUSSIE/.test(t) ? 'AUDUSD' : 'XAUUSD');
    const f = /LONDON/.test(t) ? 'london' : /NEW YORK|\bNY\b/.test(t) ? 'ny' : /TREND/.test(t) ? 'trend' : /RANG|MEAN|REVER/.test(t) ? 'range' : 'any'; return { sym, focus: f }; }
  const FOCUS = { london: ['ASIA_BRK', 'ASIA_FADE', 'LONDON_ORB'], ny: ['NY_ORB', 'PDHL_BRK', 'EMA_PULL'], trend: ['EMA_PULL', 'DONCH', 'RSI2'], range: ['MR_BAND', 'ASIA_FADE', 'RSI2'], any: ['SQUEEZE', 'PDHL_BRK', 'MR_BAND'] };
  const ALT = ['ASIA_BRK', 'LONDON_ORB', 'NY_ORB', 'PDHL_BRK', 'EMA_PULL', 'MR_BAND', 'DONCH', 'RSI2', 'SQUEEZE', 'ASIA_FADE'];
  // remember: families that already died on this market rank lower, families that produced keepers rank higher → every new idea starts smarter
  const memKey = (sym, fam) => sym + '|' + fam + (D.mode !== 'pro' ? '|90' : ''); const memScore = (sym, fam) => { const m = D.mem[memKey(sym, fam)]; if (!m) return 0.5; return (m.kept + 0.5) / (m.runs + 1) + (m.best > 0 ? 0.2 : 0) - (m.runs >= 2 && !m.kept ? 0.3 : 0); };
  function pickHyp(sym, focus, prof, exclude) {
    let c = FOCUS[focus].slice(); if (exclude && exclude.length) c = ALT.filter(f => !exclude.includes(f)).sort((a, b) => memScore(sym, b) - memScore(sym, a)).slice(0, 3);
    else { const extra = ALT.filter(f => !c.includes(f)).sort((a, b) => memScore(sym, b) - memScore(sym, a))[0]; c.sort((a, b) => memScore(sym, b) - memScore(sym, a)); if (memScore(sym, c[2]) < 0.25 && memScore(sym, extra) > memScore(sym, c[2])) c[2] = extra; }
    return c.map(f => ({ fam: f, text: HYP[f], why: whyOf(f, prof) }));
  }
  function whyOf(f, P) { if (!P) return ''; const s = P.sessions, r = P.regimes; return /ASIA|LONDON/.test(f) ? `London bars move ${s.london}× Asia bars` : /NY|PDHL/.test(f) ? `New York bars move ${s.ny}× Asia bars` : /MR|FADE/.test(f) ? `range regime ${r.range}% of the time` : /DONCH|EMA|RSI/.test(f) ? `trend regime ${r.trend}% of the time` : `high-vol regime ${r.highVol}% of the time`; }
  const grade90 = r => r.dies >= 6 && (r.IS.win || 0) >= GT.G90.IS.win && (r.OOS.win || 0) >= GT.G90.OOS.win;   // 🎯 90 grade: proven profitable AND ≥ 88% winners on unseen data (≥ 85% in-sample)
  function variantsOf(hyps, mode, cap = 1000) {   // 🎯 90 mode: every variant uses a high-win exit (½ banked at 0.2 / 0.3 / 0.5 × risk, stop to break-even+)
    const EX = mode === '90' ? ['hw10', 'hw15', 'hw20', 'hw30', 'std'] : ['std'];   /* v2.0.16 + very-high-win exits (½ banked at 0.1 / 0.15 × risk) so 🎯90-grade strategies can actually exist */
    let V = []; for (const h of hyps) for (const p of ST.grid(ST.FAM[h.fam].grid)) for (const side of ['both', 'long', 'short']) for (const ex of EX) V.push({ fam: h.fam, p, side, ex, mode });
    if (V.length > cap) { let s = 12345; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = V.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [V[i], V[j]] = [V[j], V[i]]; } V = V.slice(0, cap); }
    return V.map((v, i) => ({ ...v, id: i }));
  }
  // TESTS the coder's compiled strategies must pass before the grid runs
  function unitTests(F, hyps) {
    const T = []; const cut = Math.floor(F.n * 0.7), Fc = sliceF(F, cut);
    let la = true, ses = true, stops = true, cost = true, fut = true;
    for (const h of hyps) { const p = ST.grid(ST.FAM[h.fam].grid)[0], A = [], B = []; ST.FAM[h.fam].gen(F, p, A); ST.FAM[h.fam].gen(Fc, p, B);
      const a = A.filter(s => s.i < cut - 1).map(s => s.i + ':' + s.d).join(), b = B.filter(s => s.i < cut - 1).map(s => s.i + ':' + s.d).join(); if (a !== b) la = false;   // NO LOOK-AHEAD: cutting the future must not change past signals
      if (A.some(s => F.hIdx[s.i] >= 0 && F.H.k[F.hIdx[s.i]] >= Math.floor(F.t[s.i] / 36e5))) fut = false;   // NO FUTURE BARS: 1H context only from completed hours
      if (/ASIA|LONDON/.test(h.fam) && A.some(s => F.hr[s.i] < F.lo[s.i] - 0.01 || F.hr[s.i] > F.lo[s.i] + 5.01)) ses = false; if (/NY_ORB/.test(h.fam) && A.some(s => F.hr[s.i] < F.ny[s.i] - 0.01 || F.hr[s.i] > F.ny[s.i] + 4.01)) ses = false;
      const t1 = ST.simulate(F, A, 1), t0 = ST.simulate(F, A, 0); if (t1.length && !(ST.stats(t1).R < ST.stats(t0).R)) cost = false;
      if (t1.some(x => x.R < -1 - x.cR - 0.6)) stops = false; }
    T.push(['No look-ahead', la], ['Costs included', cost], ['Session times', ses], ['No future bars', fut], ['Stops honoured', stops]); return T;
  }
  function sliceF(F, n) { const o = {}; for (const [k, v] of Object.entries(F)) o[k] = v && v.subarray ? v.subarray(0, n) : v; o.n = n; const hn = F.hIdx[n - 1] + 1; o.H = {}; for (const [k, v] of Object.entries(F.H)) o.H[k] = Array.isArray(v) || (v && v.subarray) ? v.slice(0, hn) : v; o.H.n = hn; return o; }

  function grid(sym, V, cut) {
    // v2.0.8: alwaysdata killed the server when 8 worker threads each loaded 2 years of data (out of memory) → default = run inside the server in small slices
    // (yields to the event loop every few variants, ~20 MB), parallel workers only when AIL_WORKERS is set
    const W = Math.max(1, Math.min(8, +process.env.AIL_WORKERS || 0)), per = Math.ceil(V.length / W), seed = Date.now() % 1e6;
    if (!(+process.env.AIL_WORKERS > 0)) return (async () => { const F = DF.features(sym), out = []; for (let k = 0; k < V.length; k++) { try { out.push(GT.run(F, V[k], cut, seed + V[k].id)); } catch (e) { out.push({ id: V[k].id, fam: V[k].fam, p: V[k].p, side: V[k].side, dies: 0 }); } if (k % 8 === 7) await new Promise(r => setImmediate(r)); } return { res: out, workers: 1 }; })();
    let Worker = null; try { ({ Worker } = require('worker_threads')); } catch {}
    const chunks = []; for (let k = 0; k < W; k++) { const c = V.slice(k * per, (k + 1) * per); if (c.length) chunks.push(c); }
    if (!Worker) return Promise.resolve({ res: require('./worker').work({ dir, sym, variants: V, cut, seed }), workers: 1 });
    return Promise.all(chunks.map(c => new Promise((res, rej) => { const w = new Worker(path.join(__dirname, 'worker.js'), { workerData: { dir, sym, variants: c, cut, seed } }); const to = setTimeout(() => { w.terminate(); rej(new Error('worker timeout')); }, 600e3); w.once('message', m => { clearTimeout(to); res(m); w.terminate(); }); w.once('error', e => { clearTimeout(to); rej(e); }); })))
      .then(r => ({ res: r.flat(), workers: chunks.length }));
  }

  async function research(goal, who = 'auto') {
    if (busy) throw new Error('A research run is already going: ' + busy.goal); if (D.halted) throw new Error('Kill switch is ON — reset it first');
    const { sym, focus } = parseGoal(goal); const mode = D.mode === 'pro' ? 'pro' : '90'; const run = { id: 'R' + Date.now().toString(36), goal: String(goal).slice(0, 140), sym, focus, mode, at: Date.now(), who, st: 'run', bus: [], tasks: [], hyps: [], tests: [], funnel: null, board: [], kept: [], round: 1 };
    busy = run; D.nextRun = Math.max(D.nextRun || 0, Date.now() + EVERY); D.runs.unshift(run); D.runs = D.runs.slice(0, 12); D.loops.lab.lastAt = Date.now(); save();
    const task = (k, name, agent) => { const t = { k, name, agent, st: 'run', at: Date.now() }; run.tasks.push(t); save(); return t; }, done = (t, out, st = 'done') => { t.st = st; t.out = out; t.ms = Date.now() - t.at; save(); };
    const bus = (from, to, msg) => { run.bus.push({ at: Date.now(), from, to, msg: String(msg).slice(0, 220) }); if (run.bus.length > 60) run.bus.shift(); };
    try {
      bus('orch', 'all', `PLAN: "${run.goal}" → load data · session stats · vol regimes · spread profile · 3 hypotheses · code variants · backtest grid · critic review · report`);
      let t = task('load', 'Load data', 'dat'); bus('orch', 'dat', `load ${sym} M15 bid/ask, 2 years, run the quality gates`);
      const ing = await DF.ingest(sym, 2); D.data[sym] = { n: ing.n, Q: { gaps: ing.Q.gaps, missing: ing.Q.missing, spikes: ing.Q.spikes, spread: ing.Q.spread, q: ing.Q.quarantine.length }, t0: ing.t0, t1: ing.t1, at: Date.now() };
      const F = DF.features(sym), snap = DF.snapshot(sym); D.data[sym].snap = snap.id; D.data[sym].rg = F.rg[F.n - 1]; run.snap = snap; done(t, `${ing.n.toLocaleString()} bars · ${D.data[sym].Q.q} quarantined · snapshot ${snap.id}`);
      bus('dat', 'orch', `${ing.n} clean M15 bars, ${ing.Q.gaps} gaps, ${D.data[sym].Q.q} rows quarantined, frozen as snapshot ${snap.id}`);
      t = task('prof', 'Session stats · Vol regimes · Spread profile', 'res'); const P = DF.profile(sym); run.profile = P;
      done(t, `15m bars move London ${P.sessions.london}× / New York ${P.sessions.ny}× as much as Asia · trend ${P.regimes.trend}% · range ${P.regimes.range}% · high vol ${P.regimes.highVol}% · spread ${(P.avgSpreadATR * 100).toFixed(1)}% of ATR`);
      bus('res', 'orch', run.tasks[1].out);
      const cut = F.t[Math.floor(F.n * 0.65)]; run.cut = cut; let exclude = null, R = null, V = null;
      for (let round = 1; round <= 2; round++) {
        run.round = round; t = task('hyp' + round, round === 1 ? '3 hypotheses' : '3 new hypotheses (sent back by the critic)', 'res');
        const H = pickHyp(sym, focus, P, exclude); run.hyps = H; done(t, H.map((h, i) => `H${i + 1} ${h.text}`).join(' · ')); H.forEach(h => J('lab', 'TESTING', `${sym} · ${h.text}`, { run: run.id, fam: h.fam })); bus('res', 'cod', 'hypotheses: ' + H.map(h => h.fam).join(', '));
        t = task('code' + round, 'Code variants + tests', 'cod'); V = variantsOf(H, mode); run.tests = unitTests(F, H); const ok = run.tests.every(x => x[1]);
        run.spec = ST.spec(H[0].fam, ST.grid(ST.FAM[H[0].fam].grid)[0], sym); done(t, `${V.length} variants compiled · tests ${run.tests.filter(x => x[1]).length}/${run.tests.length} pass`, ok ? 'done' : 'fail');
        bus('cod', 'tst', `${V.length} variants`); bus('tst', 'orch', run.tests.map(x => (x[1] ? '✓ ' : '✗ ') + x[0]).join(' · ')); if (!ok) throw new Error('unit tests failed: ' + run.tests.filter(x => !x[1]).map(x => x[0]).join(', '));
        t = task('grid' + round, 'Backtest grid', 'orch'); const g0 = Date.now(); const G = await grid(sym, V, cut); R = G.res; run.grid = { n: V.length, workers: G.workers, ms: Date.now() - g0 }; D.n.variants += V.length;
        const fun = [V.length]; for (let k = 1; k <= 6; k++) fun.push(R.filter(r => r.dies >= k).length); run.funnel = fun; done(t, `${V.length} variants on ${G.workers} workers in ${(run.grid.ms / 1000).toFixed(1)} s`);
        bus('orch', 'cri', `funnel ${fun.join(' → ')}`);
        for (const h of H) { const k = memKey(sym, h.fam), m = D.mem[k] || (D.mem[k] = { runs: 0, kept: 0, best: -9 }); m.runs++; const rs = R.filter(r => r.fam === h.fam); m.kept += rs.filter(r => r.dies >= 6).length ? 1 : 0; m.best = Math.max(m.best, ...rs.map(r => (r.OOS && r.OOS.exp) || -9)); m.at = Date.now(); }
        t = task('crit' + round, 'Critic review', 'cri'); const surv = R.filter(r => r.dies >= 6);
        if (surv.length || round === 2) { done(t, surv.length ? `${surv.length} survived every gate → keep the best ${Math.min(3, surv.length)}` : 'nothing survived twice → drop the goal for now, remember why'); break; }
        done(t, 'needs work ↺ nothing survived → back to research with new hypotheses'); bus('cri', 'res', 'needs work: 0 survivors, the best died at "' + GT.STAGES[Math.max(...R.map(r => r.dies))] + '"'); H.forEach(h => J('lab', 'FAILED', `${sym} · ${h.text} — died in the gauntlet`, { run: run.id, fam: h.fam })); exclude = H.map(h => h.fam);
      }
      R.forEach(r => (r.score = GT.score(r)));
      run.board = R.slice().sort((a, b) => b.dies - a.dies || b.score - a.score).slice(0, 10).map(r => ({ id: r.id, fam: r.fam, p: r.p, side: r.side, ex: r.ex, score: r.score, dies: r.dies, oos: r.OOS, full: r.full, mc: r.mc, wf: r.wf, c2: r.c2 && r.c2.exp, rg: r.rg, next: r.dies >= 6 ? 'PAPER' : r.dies >= 2 ? 'GAUNTLET ✗ ' + GT.STAGES[r.dies] : 'DROPPED' }));
      // risk officer: keep at most 3, no near-duplicates (same family + side), cap the paper book
      t = task('risk', 'Risk officer check', 'rsk'); const surv = R.filter(r => r.dies >= 6).sort((a, b) => b.score - a.score), pick = [];
      for (const r of surv) { if (pick.length >= 3) break; if (pick.some(x => x.fam === r.fam && x.side === r.side)) continue; if (Object.values(D.strats).some(s => s.sym === sym && s.fam === r.fam && s.side === r.side && s.stage !== 'retired')) continue; pick.push(r); }   /* v2.0.16 bug: the mode check let the same strategy in again and again (4 copies of one AUDJPY breakout filled the book) */
      const act = Object.values(D.strats).filter(s => s.stage !== 'retired').length, room = Math.max(0, Math.min(BOOK - act, 3 - Object.values(D.strats).filter(s => s.sym === sym && s.stage !== 'retired').length));   /* v2.0.16 book 24 · max 3 per market */
      const keep = pick.slice(0, room); done(t, keep.length ? `${keep.length} approved for PAPER (risk 0 — no money)` : surv.length ? 'duplicates of strategies already running / book full' : 'nothing to approve');
      for (const r of keep) { const id = 'S' + Date.now().toString(36) + r.id; const X = ST.EXITS[r.ex], g9 = grade90(r); D.strats[id] = { id, sym, fam: r.fam, p: r.p, side: r.side, ex: r.ex, mode: g9 ? '90' : 'pro', name: (g9 ? '🎯90 ' : '') + ST.FAM[r.fam].name + (r.side !== 'both' ? ' · ' + r.side + ' only' : ''), spec: ST.spec(r.fam, r.p, sym) + `\nside: ${r.side}` + (X ? `\nexit: close HALF at ${X.pt}× risk, stop → entry + ${X.lk}× risk, rest to target` : ''),
          stage: 'paper', born: Date.now(), cursor: F.t[F.n - 1], snap: snap.id, run: run.id, bt: { IS: r.IS, OOS: r.OOS, full: r.full, mc: r.mc, wf: r.wf, c2: r.c2, rg: r.rg, score: r.score, cR: null }, fw: [], open: null, ask: null, hist: [{ at: Date.now(), to: 'paper', why: 'passed the gauntlet' }] };
        D.n.kept++; J('lab', 'KEPT', `${sym} · ${D.strats[id].name} → PAPER${D.strats[id].mode === '90' ? ' + 📒 Forming (90 grade)' : ''} · OOS ${r.OOS.n} trades, ${r.OOS.win}% won, ${r.OOS.exp >= 0 ? '+' : ''}${r.OOS.exp}R each · cost stress still ${r.c2.exp >= 0 ? '+' : ''}${r.c2.exp}R`, { run: run.id, sid: id }); }
      run.kept = keep.map(r => r.id);
      if (!surv.length) J('lab', 'FAILED', `${sym} · ${run.hyps.map(h => h.fam).join(', ')} — nothing survived (best died at "${GT.STAGES[Math.max(...R.map(r => r.dies))]}")`, { run: run.id });
      t = task('rep', 'Report', 'orch'); run.report = report(run); if (ai) { try { const a = await Promise.race([ai('You are the orchestrator of a quant research lab. Write a 3-sentence plain-English report for the trader who owns it. No hype. Use ONLY the numbers given — never invent or convert any number. "R" = units of the risk taken per trade (1R = the stop distance). Say what happens next.', factSheet(run, keep)), new Promise((_, r) => setTimeout(() => r(new Error('ai timeout')), 25e3))]); const tx = a && a.answer && a.answer.text; if (tx) { run.aiReport = String(tx).slice(0, 900); run.aiBy = a.answer.name; } } catch (e) { run.aiErr = String(e.message).slice(0, 80); } }
      done(t, 'filed to the journal'); D.crash = 0; D.auto = true; run.st = 'done'; run.ms = Date.now() - run.at; D.n.runs++; bus('orch', 'all', 'REPORT filed · ' + run.report.split('\n')[0]);
      if (keep.length) pushOwner({ title: '🧬 AI LAB · ' + keep.length + ' new strateg' + (keep.length > 1 ? 'ies' : 'y') + ' → paper', body: `${sym}: ${run.funnel.join(' → ')} · paper trading starts (no money).` });
    } catch (e) { run.st = 'fail'; run.err = String(e.message || e).slice(0, 200); bus('orch', 'all', 'run stopped: ' + run.err); J('lab', 'FAILED', `run "${run.goal}" stopped: ${run.err}`, { run: run.id }); log('🧬 ai-lab: ' + run.err); }
    finally { busy = null; save(); }
    return run;
  }
  function factSheet(r, keep) { const f = r.funnel, b = r.board[0]; return [`Goal: ${r.goal}`, `Strategy variants tested: ${f[0]}. Still alive after each gate: in-sample ${f[1]}, out-of-sample ${f[2]}, walk-forward ${f[3]}, Monte Carlo ${f[4]}, costs doubled ${f[5]}, regime split ${f[6]}.`,
    b ? `Best variant: ${ST.FAM[b.fam].name}${b.side !== 'both' ? ' (' + b.side + ' only)' : ''}. On data it never saw: ${b.oos.n} trades, ${b.oos.win}% winners, average ${b.oos.exp}R per trade, profit factor ${b.oos.pf}. Worst drawdown over 2 years: ${b.full.dd}R.` : 'No variant survived.',
    `Kept for paper trading (no money): ${keep.length}. Ladder after paper: micro (0.1x size), half, full — each step needs the owner's sign-off.`, `Market profile: trend ${r.profile.regimes.trend}% / range ${r.profile.regimes.range}% / high volatility ${r.profile.regimes.highVol}% of days.`].join('\n'); }
  function report(r) { const f = r.funnel || []; const b = r.board[0];
    return [`${r.goal}: ${f[0]} variants → ${f[1]} in-sample → ${f[2]} out-of-sample → ${f[3]} walk-forward → ${f[4]} Monte Carlo → ${f[5]} costs×2 → ${f[6]} regime split.`,
      b ? `Best: ${ST.FAM[b.fam].name}${b.side !== 'both' ? ' (' + b.side + ')' : ''} — out-of-sample ${b.oos.n} trades, ${b.oos.win}% won, ${b.oos.exp >= 0 ? '+' : ''}${b.oos.exp}R per trade, max drawdown ${b.full.dd}R.` : '',
      (r.kept || []).length ? `${r.kept.length} go to PAPER trading (no money). They must earn every step: paper → micro → half → full, and you sign off each one.` : 'Nothing goes forward. The journal remembers what died so the next run tries something else.'].filter(Boolean).join('\n'); }

  // ── RISK ENGINE: runs on every order (paper and live)
  function riskCheck(s, d, now) {
    const R = D.risk, act = Object.values(D.strats).filter(x => x.open), why = [];
    if (D.halted) why.push('kill switch ON');
    if (act.length >= R.posCap) why.push(`position cap ${R.posCap}`);
    if (act.filter(x => x.sym === s.sym).length >= R.perSym) why.push(`already ${R.perSym} open on ${s.sym}`);
    const dk = Math.floor(now / 864e5), dayR = Object.values(D.strats).reduce((a, x) => a + x.fw.filter(t => Math.floor(t.t1 / 864e5) === dk).reduce((b, t) => b + t.R, 0), 0);
    if (dayR <= -R.dayLossR) why.push(`daily loss stop (${dayR.toFixed(1)}R today)`);
    if (act.length >= R.openRiskR) why.push(`open risk ${act.length}R`);
    const usd = act.reduce((a, x) => a + (CCY(x.sym).includes('USD') ? (x.sym.startsWith('USD') ? -1 : 1) * x.open.d * -1 : 0), 0), mine = CCY(s.sym).includes('USD') ? (s.sym.startsWith('USD') ? -1 : 1) * d * -1 : 0;
    if (mine && Math.abs(usd + mine) > R.usdMax) why.push(`USD exposure ${Math.abs(usd + mine)} > ${R.usdMax}`);
    const nx = (news() || []).find(e => String(e.impact || '').toLowerCase() === 'high' && CCY(s.sym).includes(String(e.country || '').toUpperCase()) && Math.abs(+e.t - now) <= R.newsMin * 60e3);
    if (nx) why.push(`news blackout: ${nx.country} ${String(nx.title || '').slice(0, 40)}`);
    return why;
  }

  // ── PAPER LOOP (and live orders for strategies that earned micro/half/full): walk the new bars, one trade at a time, exactly like the backtest
  function stepStrat(s, F, now) {
    const sigs = new Map(); for (const g of GT.sigsOf(F, s)) sigs.set(g.i, g);
    s.cursor = Math.max(s.cursor || 0, (s.born || 0) - 20 * 60e3);   // v2.0.10 never replay bars from before the strategy was born (data gaps / late data)
    let start = 0; { let lo = 0, hi = F.n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (F.t[m] <= s.cursor) lo = m + 1; else hi = m; } start = F.t[lo] > s.cursor ? lo : F.n; }
    for (let j = start; j < F.n; j++) {
      if (!s.open) { const g = sigs.get(j - 1); if (g && g.sd > 0 && s.stage !== 'paused' && s.stage !== 'retired') { const e = F.o[j], risk = g.sd, tp = g.tpPx != null ? g.tpPx : g.tpR != null ? e + g.d * g.tpR * risk : null;
          if (!(tp != null && (tp - e) * g.d < 0.2 * risk)) openPaper(s, g, F.t[j], e, F.sp[j], F.rg[j], false); } }
      const o = s.open; if (!o || F.t[j] < o.t) continue; const wasPart = !!o.part, ex = ST.step(F, j, o);
      if (o.part && !wasPart) partEvent(s, o);
      if (!ex) continue; const x = ex.x, why = ex.why;
      const tr = { t: o.t, t1: F.t[j], d: o.d, e: o.e, x, risk: o.risk, R: +ST.rOf(o, x, o.cost).toFixed(3), cR: +(o.cost / o.risk).toFixed(3), why, stage: s.stage, live: !!o.live, rg: o.rg, part: !!o.part };
      s.fw.push(tr); if (s.fw.length > 400) s.fw.shift(); s.open = null;
      if (o.live && why === 'time stop' && CT) { try { CT.extClose(o.live, 'AI lab time stop').catch(() => {}); } catch {} }
      if (o.form && form) { try { form.close('AIL:' + o.form, x, why, s.sym); } catch (e) { log('🧬 form close ' + e.message); } }
      J(s.stage === 'paper' ? 'paper' : 'live', tr.R > 0 ? 'WIN' : 'LOSS', `${s.sym} ${o.d > 0 ? 'BUY' : 'SELL'} · ${s.name} · ${why} ${tr.R >= 0 ? '+' : ''}${tr.R}R (${s.stage})`, { sid: s.id });
    }
    // the newest closed bar carries a signal → enter NOW (the next bar's open ≈ this close), the same moment the backtest would; micro/half/full also go to cTrader
    const L = F.n - 1, g = sigs.get(L); if (!s.open && g && g.sd > 0 && F.t[L] > s.cursor && s.stage !== 'paused' && s.stage !== 'retired') { const e = F.c[L], tp = g.tpPx != null ? g.tpPx : g.tpR != null ? e + g.d * g.tpR * g.sd : null;
      if (!(tp != null && (tp - e) * g.d < 0.2 * g.sd)) openPaper(s, g, F.t[L] + DATA.M15, e, F.sp[L], F.rg[L], now - F.t[L] < 40 * 60e3); }
    s.cursor = F.t[F.n - 1];
  }
  function openPaper(s, g, t, e, sp, rg, live) {
    const why = riskCheck(s, g.d, t); if (why.length) { D.blocks.unshift({ at: t, sid: s.id, sym: s.sym, why: why.join(' · ') }); D.blocks = D.blocks.slice(0, 40); return; }
    const risk = g.sd, tp = g.tpPx != null ? g.tpPx : g.tpR != null ? e + g.d * g.tpR * risk : null;
    s.open = { t, d: g.d, e, sl: e - g.d * risk, tp, risk, ts: t + g.ts * 36e5, cost: sp * 1.2, rg, live: false, pt: g.pt || 0, lk: g.lk || 0 };
    if (live && s.mode === '90' && form && s.stage !== 'paused' && s.stage !== 'retired') formOpen(s, g);
    if (live) J(s.stage === 'paper' ? 'paper' : 'live', 'ORDER', `${s.sym} ${g.d > 0 ? 'BUY' : 'SELL'} @ ${+e.toFixed(5)} · ${s.name} · SL ${+s.open.sl.toFixed(5)}${tp != null ? ' · TP ' + (+tp.toFixed(5)) : ''} (${s.stage})`, { sid: s.id });
    if (live && RISKX[s.stage] > 0) sendLive(s);
    if (live && !s.open.form) pushOwner({ title: `🧬 AI LAB SIGNAL · ${g.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${s.sym} (${s.stage === 'paper' ? 'paper — not proven live yet' : s.stage})`, body: `${s.name}\nEntry ${fx(s.sym, e)} · ⛔ SL ${fx(s.sym, s.open.sl)}${tp != null ? ' · 🎯 TP ' + fx(s.sym, tp) : ''}${s.open.pt ? `\n✂️ close HALF at ${fx(s.sym, e + g.d * s.open.pt * risk)}, then stop → ${fx(s.sym, e + g.d * s.open.lk * risk)}` : ''}` });
  }
  // 🎯90 strategies → 📒 FORMING for every phone (own lane, push alert, ½-close + stop move shown, NOT auto-traded from Forming — the lab's own ladder does cTrader)
  const fx = (sym, v) => { const a = BY[sym]; return (+v).toFixed(a ? a.dp : 5); };
  function formOpen(s, g) { const o = s.open, ref = s.id + '-' + o.t.toString(36); try {
      const p1 = o.pt ? o.e + o.d * o.pt * o.risk : null, lk = o.pt ? o.e + o.d * o.lk * o.risk : null, bt = s.bt && s.bt.OOS || {};
      const t = form.open({ src: 'AIL', ref: 'AIL:' + ref, rule: 'AI90', label: '🧬 AI Lab 90 · ' + ST.FAM[s.fam].name, sym: s.sym, d: o.d, entry: o.e, sl: o.sl, tp: o.tp, dp: BY[s.sym] ? BY[s.sym].dp : 5,
        why: `🧬 AI Lab strategy that passed the 6-gate gauntlet · unseen-data test ${bt.n || 0} trades, ${bt.win || 0}% won`, noCT: true, ownLane: true, plan: p1 != null ? { p1, lock: lk, frac: 0.5 } : undefined,
        exitTxt: p1 != null ? `✂️ close HALF at ${fx(s.sym, p1)}, then move the stop to ${fx(s.sym, lk)} (the trade can no longer lose) · the other half runs to ${o.tp != null ? '🎯 ' + fx(s.sym, o.tp) : 'the time stop'}` : null });
      if (t) { o.form = ref; J(s.stage === 'paper' ? 'paper' : 'live', 'ORDER', `📒 sent to Forming (every phone): ${s.sym} ${o.d > 0 ? 'BUY' : 'SELL'} · ${s.name}`, { sid: s.id }); }
      else J('paper', 'BLOCKED', `${s.sym} · Forming did not take it (a Forming trade is already open on ${s.sym} or the daily cap is reached) — still tracked on paper`, { sid: s.id });
    } catch (e) { log('🧬 form open ' + e.message); } }
  function formEnd(s, why) { const o = s.open; if (o && o.form && form) { try { form.close('AIL:' + o.form, null, why, s.sym); } catch (e) { } } }
  function partEvent(s, o) { J(s.stage === 'paper' ? 'paper' : 'live', 'WIN', `${s.sym} ✂️ ½ banked at ${fx(s.sym, o.p1)} · stop → ${fx(s.sym, o.sl)} · ${s.name}`, { sid: s.id });
    if (o.form && form) { try { form.part('AIL:' + o.form, o.p1, 0.5, o.sl, `✂️ ½ closed at ${fx(s.sym, o.p1)} · 🔒 stop now ${fx(s.sym, o.sl)} · the other half runs to ${o.tp != null ? '🎯 ' + fx(s.sym, o.tp) : 'the time stop'}`, s.sym); } catch (e) { log('🧬 form part ' + e.message); } } }
  function sendLive(s) { const o = s.open; if (!CT || !BY[s.sym]) return; const id = 'AIL-' + s.id + '-' + o.t.toString(36); o.live = id;
    CT.onSignal({ forming: true, ext: 'AIL', id, sym: s.sym, side: o.d > 0 ? 'BUY' : 'SELL', d: o.d, grade: 'FORM', t: Date.now(), entry: o.e, sl: o.sl, tps: o.tp != null ? [o.tp] : [], riskX: RISKX[s.stage], prime: null }, BY[s.sym])
      .then(r => { const st = r && r.status, w = r && r.why; J('live', st === 'skipped' ? 'BLOCKED' : 'ORDER', `${s.sym} ${o.d > 0 ? 'BUY' : 'SELL'} · ${s.name} · ${s.stage} size ×${RISKX[s.stage]} → cTrader ${st || '—'}${w ? ': ' + w : ''}`, { sid: s.id }); }).catch(e => J('live', 'BLOCKED', `${s.sym} cTrader error: ${e.message}`, { sid: s.id })); }

  async function paperLoop() {
    if (D.halted) return; const act = Object.values(D.strats).filter(s => s.stage !== 'retired'); const syms = [...new Set(act.map(s => s.sym))]; const now = Date.now();
    for (const sym of syms) { try { const ing = await DF.ingest(sym, 2); D.data[sym] = Object.assign(D.data[sym] || {}, { n: ing.n, t1: ing.t1, at: now, Q: { gaps: ing.Q.gaps, missing: ing.Q.missing, spikes: ing.Q.spikes, spread: ing.Q.spread, q: ing.Q.quarantine.length } });
        const F = DF.features(sym); D.data[sym].rg = F.rg[F.n - 1];
        for (const s of act.filter(x => x.sym === sym && x.reval)) { if (F.t[F.n - 1] < now - 4 * 864e5) continue; const r = GT.run(F, { ...s, id: 0 }, F.t[Math.floor(F.n * 0.65)], 13); s.reval = false;   // v2.0.10 built on frozen data → re-test on the full 2 years
          if (r.dies >= 6) { s.bt = { ...s.bt, IS: r.IS, OOS: r.OOS, full: r.full, mc: r.mc, wf: r.wf, c2: r.c2, rg: r.rg }; s.hist.push({ at: now, to: s.stage, why: 're-tested on the full 2 years after the data fix: passed' }); J('lab', 'KEPT', `${s.sym} · ${s.name} re-tested on full data: passed every gate`, { sid: s.id }); }
          else { s.stage = 'retired'; formEnd(s, 'strategy retired'); s.open = null; s.hist.push({ at: now, to: 'retired', why: `re-tested on the full 2 years after the data fix: died at "${GT.STAGES[r.dies]}"` }); J('lab', 'FAILED', `${s.sym} · ${s.name} retired — re-tested on full data, died at "${GT.STAGES[r.dies]}"`, { sid: s.id }); } }
        for (const s of act.filter(x => x.sym === sym && x.stage !== 'retired')) stepStrat(s, F, now); } catch (e) { log('🧬 paper loop ' + sym + ': ' + e.message); D.loops.paper.err = e.message; } }
    // do real fills match? compare live cTrader fills with the paper price
    if (CT) { try { const T = CT._st().trades || {}; for (const s of act) for (const tr of s.fw.filter(x => x.live && x.fill == null).slice(-5)) { const c = Object.values(T).find(z => z.id && String(z.id).startsWith('AIL-' + s.id + '-' + tr.t.toString(36))); if (c && +c.fill > 0) { tr.fill = +c.fill; tr.slipR = tr.risk ? +(((tr.e - c.fill) * tr.d) / tr.risk).toFixed(3) : null; } } } catch {} }
    // promotion ladder: earned, not given — when a stage has enough good trades, ask the human to sign off
    for (const s of act) { const k = STAGE.indexOf(s.stage); if (k < 0 || k >= 3 || s.ask) continue; const T = s.fw.filter(x => x.stage === s.stage), need = NEED[s.stage];
      if (T.length >= need) { const st = ST.stats(T); if (st.exp > 0 && !s.drift) { s.ask = { to: STAGE[k + 1], at: now, why: `${T.length} ${s.stage} trades, ${st.win}% won, ${st.exp >= 0 ? '+' : ''}${st.exp}R each` }; J(s.stage === 'paper' ? 'paper' : 'live', 'QUEUED', `${s.sym} · ${s.name} earned ${s.stage} → ${STAGE[k + 1]} · waiting for your sign-off (${s.ask.why})`, { sid: s.id }); pushOwner({ title: '🧬 AI LAB · sign-off needed', body: `${s.sym} ${s.name}: ${s.ask.why}. Promote to ${STAGE[k + 1].toUpperCase()}?` }); } } }
    D.loops.paper.lastAt = now; D.loops.paper.err = null; save();
  }
  // ── LIVE LOOP (weeks): is the edge fading? drift → pause → diagnose → retrain / re-test costs / retire → back through the gauntlet
  function boot(R, n, it = 1000) { const out = []; let s = 99; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let b = 0; b < it; b++) { let m = 0; for (let k = 0; k < n; k++) m += R[(r() * R.length) | 0]; out.push(m / n); } return out.sort((a, b) => a - b); }
  async function liveLoop() {
    const now = Date.now();
    for (const s of Object.values(D.strats).filter(x => x.stage !== 'retired' && x.stage !== 'paused')) {
      const T = s.fw.slice(-30); if (T.length < 15) continue; let F; try { F = DF.features(s.sym); } catch { continue; }
      const bt = ST.simulate(F, GT.sigsOf(F, s), 1).filter(x => x.t < s.born); if (bt.length < 30) continue; const dist = boot(bt.map(x => x.R), T.length), p5 = dist[Math.floor(0.05 * dist.length)], m = T.reduce((a, x) => a + x.R, 0) / T.length;
      const cum = s.fw.reduce((a, x) => a + x.R, 0);
      if (m < p5 || cum <= -8) { s.drift = { at: now, m: +m.toFixed(3), p5: +p5.toFixed(3) }; const from = s.stage; s.stage = 'paused'; s.ask = null; s.hist.push({ at: now, to: 'paused', why: `drift: last ${T.length} trades ${m.toFixed(2)}R each < backtest 5th pct ${p5.toFixed(2)}R` });
        if (s.open && s.open.live && CT) { try { CT.extClose(s.open.live, 'AI lab drift pause').catch(() => {}); } catch {} } formEnd(s, 'paused: edge fading (drift)'); s.open = null;
        J('live', 'DRIFT', `${s.sym} · ${s.name} (${from}) paused — last ${T.length} trades ${m.toFixed(2)}R each vs backtest 5th percentile ${p5.toFixed(2)}R`, { sid: s.id });
        pushOwner({ title: '🧬 AI LAB · drift → paused', body: `${s.sym} ${s.name}: edge is fading. Diagnosing…` });
        diagnose(s, F, T, bt);
      } }
    D.loops.live.lastAt = now; save();
  }
  function diagnose(s, F, T, bt) {
    const cNow = T.reduce((a, x) => a + x.cR, 0) / T.length, cBt = bt.reduce((a, x) => a + x.cR, 0) / bt.length, rgNow = F.rg[F.n - 1], btRg = ST.stats(bt.filter(x => x.rg === rgNow));
    let act, why;
    if (cNow > 1.5 * cBt) { const k = cNow / (cBt || 1e-9), st = ST.stats(ST.simulate(F, GT.sigsOf(F, s), Math.min(4, k))); act = st.exp > 0 ? 'resume' : 'retire'; why = `costs are ${k.toFixed(1)}× the backtest → re-tested at that cost: ${st.exp >= 0 ? '+' : ''}${st.exp}R each`; }
    else if (btRg.n >= 10 && btRg.exp <= 0) { act = 'retrain'; why = `regime changed to ${['', 'trend', 'range', 'high vol'][rgNow]} where this strategy never worked → retrain the family on fresh data`; }
    else { const r = GT.run(F, { ...s, id: 0 }, F.t[Math.floor(F.n * 0.65)], 11); act = r.dies >= 6 ? 'resume' : 'retire'; why = r.dies >= 6 ? 'back through the gauntlet on fresh data: passed again' : `back through the gauntlet on fresh data: died at "${GT.STAGES[r.dies]}"`; }
    s.diag = { at: Date.now(), act, why };
    if (act === 'resume') { s.stage = 'paper'; s.drift = null; s.hist.push({ at: Date.now(), to: 'paper', why: 'diagnosed: ' + why + ' → restart at PAPER (earn it again)' }); J('live', 'KEPT', `${s.sym} · ${s.name} diagnosed: ${why} → back to PAPER`, { sid: s.id }); }
    else if (act === 'retire') { s.stage = 'retired'; s.hist.push({ at: Date.now(), to: 'retired', why }); J('live', 'FAILED', `${s.sym} · ${s.name} retired: ${why}`, { sid: s.id }); }
    else { s.stage = 'retired'; s.hist.push({ at: Date.now(), to: 'retired', why }); D.queue.push({ goal: goalText(s.sym, /ASIA|LONDON/.test(s.fam) ? 'london' : /NY|PDHL/.test(s.fam) ? 'ny' : /MR|FADE/.test(s.fam) ? 'range' : 'trend'), why: 'retrain ' + s.name }); J('live', 'QUEUED', `${s.sym} · ${s.name}: ${why} → new research run queued`, { sid: s.id }); }
  }

  // ── KILL SWITCH: cancel everything, go flat (AI lab positions on cTrader) and stop all three loops until the owner resets it
  function kill(on) {
    if (on) { D.halted = true; D.killAt = Date.now(); let n = 0; for (const s of Object.values(D.strats)) { if (s.open && s.open.live && CT) { try { CT.extClose(s.open.live, 'AI lab KILL SWITCH').catch(() => {}); n++; } catch {} } formEnd(s, 'AI lab kill switch'); s.open = null; }
      J('sys', 'KILL', `KILL SWITCH — every AI lab position closed (${n} on cTrader), all loops stopped`); pushOwner({ title: '🛑 AI LAB KILL SWITCH', body: 'All AI positions flattened, loops stopped.' }); }
    else { D.halted = false; for (const s of Object.values(D.strats)) s.cursor = Date.now(); J('sys', 'RESET', 'Kill switch reset — loops running again (no catch-up trades)'); }
    save();
  }
  function health() { const now = Date.now(), wk = new Date().getUTCDay(), weekend = wk === 6 || (wk === 0 && new Date().getUTCHours() < 22) || (wk === 5 && new Date().getUTCHours() >= 22);
    const ct = CT ? (() => { try { return CT._r().authed; } catch { return false; } })() : false; const actS = [...new Set(Object.values(D.strats).filter(s => s.stage !== 'retired').map(s => s.sym))], src = actS.length ? actS.map(k => D.data[k]).filter(Boolean) : Object.values(D.data), ages = src.map(d => now - (d.t1 || 0)), age = ages.length ? Math.max(...ages) : Infinity;   // v2.0.10 the markets being traded must ALL be fresh
    return { heartbeat: { ok: !D.halted && now - (D.loops.paper.lastAt || D.loops.lab.lastAt || 0) < 40 * 60e3, at: D.loops.paper.lastAt || D.loops.lab.lastAt || 0 }, broker: { ok: ct }, data: { ok: weekend || age < 75 * 60e3, age: Number.isFinite(age) ? age : null }, risk: { ok: !D.halted && !!D.risk } }; }

  // ── the three loops
  let tk = null;
  function tick() {
    const now = Date.now(); if (!D.on || D.halted) return;
    if (!busy && D.auto !== false && now >= (D.nextRun || 0)) { const q = D.queue.shift(); const g = q ? q.goal : goalText(...GOALS[(D.rot++) % GOALS.length]); D.nextRun = now + EVERY; save(); research(g, q ? 'queue' : 'auto').catch(() => {}); return; }
    if (!busy && now - (D.loops.paper.lastAt || 0) > 5 * 60e3) paperLoop().catch(e => log('🧬 paper: ' + e.message));
    if (!busy && now - (D.loops.live.lastAt || 0) > 12 * 36e5) liveLoop().catch(e => log('🧬 live: ' + e.message));
  }
  function start(delay = 90e3) { if (tk) return; if ((D.nextRun || 0) > Date.now() + EVERY) D.nextRun = Date.now() + Math.min(EVERY, 10 * 60e3);   /* v2.0.15 old 4-hour wait → next run within 10 min */ setTimeout(() => { tick(); tk = setInterval(tick, 60e3); }, delay); }

  function view() {
    const S = Object.values(D.strats).sort((a, b) => STAGE.indexOf(b.stage) - STAGE.indexOf(a.stage) || b.born - a.born);
    return { st: status(), mode: D.mode === 'pro' ? 'pro' : '90', gates90: GT.G90, on: D.on, halted: D.halted, killAt: D.killAt, busy: busy ? { goal: busy.goal, at: busy.at, tasks: busy.tasks.length } : null, nextRun: D.nextRun, health: health(), loops: D.loops, n: D.n, risk: D.risk, universe: UNIVERSE, queue: D.queue.slice(0, 5),
      data: D.data, runs: D.runs.slice(0, 6), journal: D.journal.slice(0, 80), blocks: D.blocks.slice(0, 12), agents: AGENTS, stages: GT.STAGES, gates: GT.G, workers: Math.max(1, Math.min(8, +process.env.AIL_WORKERS || 1)),
      mem: Object.entries(D.mem).map(([k, m]) => ({ k, ...m })).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 20),
      strats: S.map(s => ({ id: s.id, sym: s.sym, name: s.name, fam: s.fam, side: s.side, ex: s.ex || 'std', mode: s.mode || 'pro', reval: !!s.reval, stage: s.stage, born: s.born, snap: s.snap, spec: s.spec, bt: s.bt, ask: s.ask, drift: s.drift, diag: s.diag, open: s.open, hist: s.hist.slice(-6), riskX: RISKX[s.stage] || 0,
        fw: s.fw.slice(-60), fwStats: ST.stats(s.fw), stageStats: ST.stats(s.fw.filter(x => x.stage === s.stage)), need: NEED[s.stage] || null })) };
  }
  async function op(b) {
    const o = String(b.op || '');
    if (o === 'run') { const g = String(b.goal || '').trim() || goalText(...GOALS[(D.rot++) % GOALS.length]); if (busy) throw new Error('A run is already going'); research(g, 'owner').catch(() => {}); await new Promise(r => setTimeout(r, 300)); return { started: g }; }
    if (o === 'queue') { const g = String(b.goal || '').trim(); if (g) { D.queue.push({ goal: g.slice(0, 140), why: 'owner' }); J('lab', 'QUEUED', g.slice(0, 140)); } save(); return {}; }
    if (o === 'signoff' || o === 'decline' || o === 'demote' || o === 'retire' || o === 'resume') { const s = D.strats[b.id]; if (!s) throw new Error('unknown strategy');
      if (o === 'signoff') { if (!s.ask) throw new Error('nothing to sign off'); const to = s.ask.to; s.hist.push({ at: Date.now(), to, why: 'owner signed off: ' + s.ask.why }); J('live', 'KEPT', `✍️ you signed off ${s.sym} · ${s.name}: ${s.stage} → ${to} (size ×${RISKX[to]} of your cTrader risk)`, { sid: s.id }); s.stage = to; s.ask = null; }
      if (o === 'decline') { s.ask = null; s.hist.push({ at: Date.now(), to: s.stage, why: 'owner declined the promotion' }); }
      if (o === 'demote') { const k = STAGE.indexOf(s.stage); const to = k > 0 ? STAGE[k - 1] : 'paper'; s.hist.push({ at: Date.now(), to, why: 'owner demoted' }); s.stage = to; s.ask = null; }
      if (o === 'retire') { if (s.open && s.open.live && CT) { try { CT.extClose(s.open.live, 'AI lab retired').catch(() => {}); } catch {} } formEnd(s, 'strategy retired'); s.open = null; s.stage = 'retired'; s.ask = null; s.hist.push({ at: Date.now(), to: 'retired', why: 'owner retired it' }); J('sys', 'FAILED', `${s.sym} · ${s.name} retired by you`, { sid: s.id }); }
      if (o === 'resume') { s.stage = 'paper'; s.drift = null; s.cursor = Date.now(); s.hist.push({ at: Date.now(), to: 'paper', why: 'owner resumed at paper' }); }
      save(); return {}; }
    if (o === 'mode') { D.mode = b.mode === 'pro' ? 'pro' : '90'; J('sys', 'RESET', D.mode === '90' ? '🎯 goal set to 90% WIN RATE (high-win exits, ≥88% winners on unseen data, still profitable)' : '💰 goal set to BEST PROFIT (normal exits)'); save(); return {}; }
    if (o === 'kill') { kill(true); return {}; } if (o === 'reset') { kill(false); return {}; }
    if (o === 'onoff') { D.on = !!b.on; if (D.on) { D.auto = true; D.crash = 0; } J('sys', D.on ? 'RESET' : 'KILL', D.on ? 'AI lab switched ON' : 'AI lab switched OFF (loops paused)'); save(); return {}; }
    if (o === 'risk') { const r = b.risk || {}; for (const k of Object.keys(D.risk)) if (r[k] != null && Number.isFinite(+r[k]) && +r[k] >= 0) D.risk[k] = +r[k]; J('sys', 'RESET', 'risk engine limits changed: ' + JSON.stringify(D.risk)); save(); return {}; }
    if (o === 'paper') { await paperLoop(); return {}; } if (o === 'drift') { await liveLoop(); return {}; }
    if (o === 'view' || o === 'status' || !o) return {};
    throw new Error('unknown op');
  }
  function status() { const S = Object.values(D.strats), act = S.filter(x => x.stage !== 'retired');
    return { on: D.on && !D.halted, halted: D.halted, auto: D.auto !== false, busy: busy ? { goal: busy.goal, at: busy.at, step: (busy.tasks[busy.tasks.length - 1] || {}).name } : null, nextRun: D.nextRun, lastRun: D.runs[0] ? { st: D.runs[0].st, at: D.runs[0].at, sym: D.runs[0].sym, funnel: D.runs[0].funnel } : null,
      strats: act.length, live: act.filter(x => /micro|half|full/.test(x.stage)).length, asks: act.filter(x => x.ask).length, open: act.filter(x => x.open).length, inForm: act.filter(x => x.open && x.open.form).length, g90: act.filter(x => x.mode === '90').length, runs: D.n.runs, variants: D.n.variants, paperAt: D.loops.paper.lastAt || 0 }; }
  return { start, view, op, status, research, paperLoop, liveLoop, kill, riskCheck, _D: () => D, _DF: DF, _busy: () => busy, _step: (s, F, now) => stepStrat(s, F, now) };
}
module.exports = { create, UNIVERSE };
