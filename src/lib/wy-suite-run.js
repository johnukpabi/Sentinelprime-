// v1.9.57 🧠 WYCKOFF AGENT SUITE — live runner (inside 🏆 SUPER). Runs the 11 agents on every real market after each new closed 4H candle,
// keeps the owner's PAPER ideas, the journal (every decision, rejects too) and the calibration check. Never places an order. Owner only.
'use strict';
const SU = require('./wy-suite'), WY = require('./wyckoff');
const H4 = 4 * 3600e3, DAY = 864e5;
const TEST = { span: '2024-11-12 → 2026-11-17 · 33 markets · 102,735 4H checks · replay of this exact engine, M15 fills, stop first, costs counted',
  res: '28 conditional setups · 19 filled · 37% win · −2.9R (Year 1 −4.8R · Year 2 +2.0R) · with 📊 VP ≥ 40%: 9 · 56% · +1.6R',
  honest: 'Wyckoff by itself has NO proven edge — too few trades and around break-even. That is why the Suite is a COUNCIL inside Super (its 11-agent read is shown on every Super Signal) plus a paper lane for the owner, never a signal on its own.' };
module.exports = function makeSuite({ load, save, S, markets = () => [], isdOne = () => null, priceOf = () => null, liveOf = () => null, spreadOf = () => null, calendar = () => [], prime = () => [], sendOwner = () => {}, ai = null, log = () => {} }) {
  const F = 'wysuite.json';
  const ST = Object.assign({ ideas: [], view: {}, last: {}, seen: {}, journal: [], wDay: '', wN: 0, drift: 0, runs: 0 }, load(F) || {});
  const keep = () => { if (ST.ideas.length > 200) ST.ideas = ST.ideas.slice(-200); if (ST.journal.length > 300) ST.journal = ST.journal.slice(-300); const s = Object.keys(ST.seen); if (s.length > 600) for (const k of s.slice(0, s.length - 600)) delete ST.seen[k]; save(F, ST); };
  const ccyOf = s => { const m = markets().find(x => x.sym === s); const c = (m && m.ccy) || [s.slice(0, 3), s.slice(3, 6)]; return c.map(x => ['XAU', 'XAG', 'OIL', 'WTI', 'BCO', 'SPX', 'NAS'].includes(x) ? 'USD' : x); };
  const dpOf = s => { const m = markets().find(x => x.sym === s); return m && m.dp != null ? m.dp : 5; };
  const slim = r => ({ decision: r.decision, reason: r.reason, dir: r.dir, kind: r.kind, sup: r.sup, res: r.res, phase: r.phase, plan: r.plan, tests: r.tests, vp: r.vp, at: r.t, agents: r.agents, skeptic: r.skeptic, bull: r.bull, bear: r.bear, volNote: r.volNote, dp: r.dp, src: r.src, dataAt: r.dataAt });
  function evalOne(m, now, force) {
    const st = S[m.sym]; if (!st || !st.h4 || st.h4.length < 120) return null; const h4 = st.h4.filter(c => c.t + H4 <= now); if (!h4.length) return null;
    const lastT = h4[h4.length - 1].t; if (!force && ST.last[m.sym] === lastT) return null; ST.last[m.sym] = lastT;
    let wy = null; try { wy = WY.detect(h4, 'H4', now, H4); } catch (e) { }
    let zones = []; try { const z = isdOne(m.sym, 'H4', now); zones = (z && z.zones) || []; } catch (e) { }
    const lv = liveOf(m.sym), cal = calendar() || [], open = ST.ideas.filter(x => x.st === 'open' || x.st === 'pending'), closed = ST.ideas.filter(x => x.st === 'closed');
    const ctx = { sym: m.sym, dp: dpOf(m.sym), h4, d1: st.d1 || [], now, price: priceOf(m.sym), spread: spreadOf(m.sym) || 0, quoteAt: lv ? (lv.at || lv.t || null) : null, src: m.src === 'oanda' ? 'OANDA' : String(m.src || '').toUpperCase(),
      ccy: ccyOf(m.sym), calendar: cal, calOk: Array.isArray(cal) && cal.length > 0, zones, prime: (() => { try { return prime(m.sym) || []; } catch (e) { return []; } })(), open, closed, wy };
    const r = SU.evaluate(ctx); ST.view[m.sym] = slim(r); ST.journal.push({ t: now, sym: m.sym, dec: r.decision, why: String(r.reason).slice(0, 120) });
    if (r.decision === 'CONDITIONAL SETUP' && !ST.seen['S' + m.sym + r.rk]) { ST.seen['S' + m.sym + r.rk] = now; const x = SU.ideaFrom(r, ctx); x.last = lastT + H4; ST.ideas.push(x);
      log(`[suite] SETUP ${x.d > 0 ? 'BUY' : 'SELL'} ${x.sym} ${r.reason}`); sendOwner('setup', x, r);
      if (ai) Promise.resolve().then(() => ai(r, 'setup')).then(t => { if (t) { x.ai = String(t).slice(0, 500); keep(); } }).catch(() => {}); }
    else if (r.decision === 'WATCH' && !ST.seen['W' + m.sym + r.rk + (r.phase && r.phase.ph)]) { ST.seen['W' + m.sym + r.rk + (r.phase && r.phase.ph)] = now; const day = new Date(now + 3600e3).toISOString().slice(0, 10);
      if (ST.wDay !== day) { ST.wDay = day; ST.wN = 0; } if (ST.wN < 8) { ST.wN++; sendOwner('watch', null, r); } }
    return r;
  }
  function run(now = Date.now(), first = false) { let n = 0; for (const m of markets()) { try { if (evalOne(m, now, first)) n++; } catch (e) { console.error('[suite]', m.sym, e.message); } } ST.runs++; if (n) keep(); return n; }
  function track(now = Date.now()) {
    let ch = false;
    for (const x of ST.ideas) { if (x.st !== 'pending' && x.st !== 'open') continue; const st = S[x.sym] || {}, m5 = st.m5 || [], before = x.st;
      const bars = m5.filter(b => b.t + 5 * 60e3 <= now).map(b => ({ t: b.t, h: b.h, l: b.l, c: b.c })); SU.step(x, bars, 5 * 60e3, now);
      if (x.st === 'pending' && now > x.fillBy) { x.st = 'expired'; x.end = now; }
      if (x.st === 'open' && x.openT && now - x.openT >= SU.P.holdH * 3600e3) { const px = priceOf(x.sym); if (px > 0) { const risk = Math.abs(x.entry - x.sl); x.st = 'closed'; x.exit = px; x.why = 'time'; x.end = now; x.R = +(((px - x.entry) * x.d - (x.cost || 0)) / risk).toFixed(3); } }
      if (x.st !== before) { ch = true; if (x.st === 'open') sendOwner('fill', x); else sendOwner('close', x); } }
    const s = SU.stats(ST.ideas); if (s.n >= 10 && (s.R < 0 || s.win < 25) && now - ST.drift > 7 * DAY) { ST.drift = now; ch = true; sendOwner('drift', null, { s }); }
    if (ch) keep();
  }
  function payload() {
    const V = Object.entries(ST.view).map(([sym, v]) => ({ sym, ...v })), setups = V.filter(v => v.decision === 'CONDITIONAL SETUP'), watch = V.filter(v => v.decision === 'WATCH');
    const why = {}; for (const v of V) if (v.decision === 'NO TRADE') { const k = String(v.reason).split(/ — |:/)[0]; why[k] = (why[k] || 0) + 1; }
    return { v: SU.VERSION, at: Date.now(), counts: { setup: setups.length, watch: watch.length, checked: V.length }, setups, watch: watch.slice(0, 20), noTrade: Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 8),
      ideas: ST.ideas.slice(-30).reverse(), stats: SU.stats(ST.ideas), journal: ST.journal.slice(-40).reverse(), agents: SU.AG, P: SU.P, test: TEST };
  }
  const verdict = sym => { const v = ST.view[sym]; return v ? { decision: v.decision, reason: v.reason, dir: v.dir, kind: v.kind, phase: v.phase, at: v.at, agents: (v.agents || []).map(a => ({ n: a.n, l: a.l, st: a.st, txt: a.txt })) } : null; };
  return { run, track, payload, verdict, openIdeas: () => ST.ideas.filter(x => x.st === 'open' || x.st === 'pending'), TEST, _ST: ST };
};
