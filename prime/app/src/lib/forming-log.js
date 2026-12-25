// Sentinel FX Prime v1.5.5 · FORMING TRADE LOG (owner Nov 11: "I have been trading on forming still haven't lost any" → "Go on").
// 1) PAPER TRACKER (always on, owner only, never trades): the first time a forming plan reaches Quality >= 70 AND setup progress >= 80%
//    with its safety checks passing (session for trend, spread <= 3% of stop, News Shield), it records a virtual MARKET entry at the
//    live price with the plan's SL / TP1 distances, then follows price until TP1, SL or the time stop (trend 24 h, reversion 5 days).
//    Spread + commission are charged. Rules as tested: 1 per market, max 8 open, a market rests for the day after a loss,
//    one entry per setup (market + side + family) until that setup disappears.
// 2) DEMO AUTO-TRADE (owner switch, OFF by default, DEMO accounts only): each paper entry is also sent to the owner's cTrader DEMO account.
// 3) MY TRADES: the owner types his own forming trades and the $ result to keep a running total.
// The 2-year test (research/forming_bt.js) LOST money: 91% wins but −50R after costs. This log exists to collect real evidence.
'use strict';
const fs = require('fs'), path = require('path'), O98 = require('./o98plan');   /* v2.2.17 */
const LANE_PAUSE = new Set(['WS', 'LIQ']), PRO_K = 0.5, PRO_Q = 85;   /* v2.0.4 */
const QMIN = 70, PMIN = 80, MAX_OPEN = 8, H1 = 3600e3, GUARD_N = 20, GUARD_WIN = 94, PUB_DAY = 5;   /* v1.9.34 forming signals: safety switch + max 5 per market a day */
const watDay = t => new Date(t + H1).toISOString().slice(0, 10);

function create({ dataDir, BY, priceOf, bars, costPx, riskUSD = () => 45, onEntry = () => {}, say = () => {}, onPub = () => {}, onPubClose = () => {}, onGuard = () => {}, onExtPub = () => {}, onExtGuard = () => {}, onRuleDel = () => {} }) {
  const FILE = path.join(dataDir, 'forming-log.json');
  let L = { paper: [], mine: [], armed: {}, rest: {}, since: Date.now(), sig: { paused: false, why: '', at: 0, hold: 0 } };
  try { L = { ...L, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
  /* v2.0.45 owner: "Forming is supposed to be active always" — main Forming signals always go out (phones + Forming tab); the safety switch no longer pauses them.
     cTrader auto-trade of Forming keeps its own owner switch (formOn). */
  L.mainPub = true; if (L.sig && L.sig.paused) L.sig = { paused: false, why: '', at: Date.now(), hold: 0 };
  { const n0 = L.paper.length; L.paper = L.paper.filter(t => !t.end || t.v === 'pro' || /stop loss|^SL$|target|^TP|break.?even/i.test(t.why || '')); if (L.paper.length < n0) { try { fs.writeFileSync(FILE, JSON.stringify(L)); } catch (e) { } console.log('[FORM] 🗑 deleted ' + (n0 - L.paper.length) + ' rule-exit Forming signals from the record'); } }   /* v1.9.99 */
  { const _n0 = L.paper.length; L.paper = L.paper.filter(t => t.end || ((t.k == null || t.k >= 0.5) && t.entry > 0 && t.sl > 0 && 100 * Math.abs(t.sl - t.entry) / t.entry <= O98.capOf(t.sym) + 1e-9)); if (L.paper.length < _n0) { try { fs.writeFileSync(FILE, JSON.stringify(L)); } catch (e) { } console.log('[FORM] 🗑 deleted ' + (_n0 - L.paper.length) + ' absurd open paper trade(s)'); } }   /* v2.2.17 purge */
let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.writeFileSync(FILE, JSON.stringify(L)); } catch (e) { console.error('formlog save', e.message); } }, 800); };
  const open = v => L.paper.filter(t => !t.end && (v == null || (t.v || 'safe') === v));
  let GATE = null;   /* v1.9.52k full check gate (set by the server) */
  const gList = () => L.paper.filter(t => (t.v || 'safe') === 'safe' && !t.ext);   /* v1.9.75: 🏦/💧 lane has its own record + guard */   /* v1.9.52l back to the whole Forming record */

  function safety(f) {   // the plan's own setup checks: session (trend only), spread, news must all pass
    const s = (f.setups && f.setups[0] && f.setups[0].s) || [], get = k => { const v = s.find(x => x[0] === k); return v ? v[1] : null; };
    const fails = [];
    if (get('session') === 0) fails.push('session'); if (get('spread') !== 1) fails.push('spread'); if (get('news') === 0) fails.push('news');
    return fails;
  }

  /* v2.0.15 AUTO-BENCH (owner: "aggressively fix everything losing"): a market whose main Forming record is NET LOSING after 3+ trades gets no new main Forming trades */
  const SAFE_Q = 78;
  function benchList() { const by = {}; for (const t of L.paper) if (t.end && (t.v || 'safe') === 'safe' && !t.ext && t.R != null) { const b = by[t.sym] = by[t.sym] || { n: 0, R: 0 }; b.n++; b.R += t.R; }
    return Object.entries(by).filter(([, b]) => b.n >= 3 && b.R < 0).map(([sym, b]) => ({ sym, n: b.n, R: +b.R.toFixed(2) })); }
  let BL = null, BLat = 0; const benched = sym => { if (!BL || Date.now() - BLat > 60e3) { BL = benchList(); BLat = Date.now(); } return BL.some(x => x.sym === sym); };
  // called every minute with formingPayload().markets
  function scan(rows, now = Date.now()) {
    const seen = new Set();
    for (const v of ['safe', 'raw']) for (const m of rows || []) {
      const f = m.f, pl = f && f.plan; if (!f || !pl || !f.d || !m.live || ['closed', 'off', 'go'].includes(f.stage)) continue;
      const key = `${f.d}|${pl.fam || f.best}`, ak = v + ':' + m.sym; seen.add(ak);
      const arm = L.armed[ak]; if (arm && arm !== key) delete L.armed[ak];
      const q = f.pq && f.pq.q != null ? +f.pq.q : null, pct = +(f.pct || pl.progress || 0);
      if (q == null || q < QMIN || pct < PMIN || L.armed[ak]) continue;
      if (v === 'safe' && (q < SAFE_Q || benched(m.sym))) continue;   /* v2.0.15 losing-fix: every loss came from quality 75–77 · markets that are net losing here are benched */
      if ((v === 'safe' && safety(f).length) || m.open) continue;   // a confirmed Prime signal already open on this market → 1 trade per market
      const px = +m.price, risk = Math.abs(+pl.entry - +pl.sl), tp1 = pl.tps && pl.tps[0] != null ? +pl.tps[0] : null;
      if (!(px > 0) || !(risk > 0) || tp1 == null) continue;
      if (!(Math.abs(tp1 - pl.entry) / risk >= 0.5)) continue;   /* v2.2.17 k>=0.5: T1 must be at least half the stop (the k 0.08 oil rows) */
      if ((px - pl.sl) * f.d <= 0 || (px - tp1) * f.d >= 0) continue;   // price already beyond the plan's SL or past TP1 → stale
      if (L.rest[ak] === watDay(now) || open(v).some(t => t.sym === m.sym) || open(v).length >= MAX_OPEN) continue;
      L.armed[ak] = key;
      const tpd = Math.abs(tp1 - pl.entry), d = f.d;
      const t = { id: (v === 'safe' ? 'F' : 'FR') + m.sym + now.toString(36), v, fails: safety(f), sym: m.sym, d, side: d === 1 ? 'BUY' : 'SELL', fam: pl.fam || f.best, q: Math.round(q), pct: Math.round(pct),
        at: now, entry: px, sl: px - d * risk, tp: px + d * tpd, risk, k: +(tpd / risk).toFixed(3), cost: costPx(m.sym, risk) || 0, dp: m.dp,
        ts: now + ((pl.fam || f.best) === 'REVERSION' ? 120 : 24) * H1, hi: px, lo: px, usd: riskUSD() };
      L.paper.push(t); if (L.paper.length > 400) L.paper = L.paper.slice(-400); save();
      say('FORM', `📒 ${v === 'raw' ? '[score only] ' : ''}${t.sym} ${t.side} forming paper trade @ ${t.entry.toFixed(t.dp)} · Q ${t.q} · ${t.pct}% (SL ${t.sl.toFixed(t.dp)} · TP1 ${t.tp.toFixed(t.dp)})`, t.sym, 'info');
      if (v === 'safe') {   /* v1.9.34 publish as a FORMING SIGNAL (+ owner's auto-trade) unless the safety switch paused them */
        let g = null; try { g = GATE ? GATE(t, f, m) : null; } catch (e) { console.error('formlog gate', e.message); g = { tier: 'watch', chk: [['gate error', false]] }; }
        if (g) { t.tier = g.tier; t.chk = g.chk; save(); }
        try { const ck = n => !!(g && g.chk && (g.chk.find(c => c[0] === n) || [])[1]), rev = t.fam === 'REVERSION';   /* v2.0.4 💰 PROFIT LANE (paper): Q≥85 trend + W/D + SMC 1H + SMC 4H, or reversion · TP 0.5× stop */
          if ((rev || (t.q >= PRO_Q && ck('Weekly + Daily agree') && ck('SMC 1H break') && ck('SMC 4H break'))) && !open('pro').some(z => z.sym === t.sym) && open('pro').length < MAX_OPEN && L.rest['pro:' + t.sym] !== watDay(now)) {
            const p = { ...t, id: 'P' + t.sym + now.toString(36), v: 'pro', tp: px + d * PRO_K * risk, k: PRO_K, pub: undefined, capped: undefined }; L.paper.push(p); save();
            say('FORM', `💰 ${p.sym} ${p.side} profit-lane paper trade @ ${p.entry.toFixed(p.dp)} · SL ${p.sl.toFixed(p.dp)} · TP ${p.tp.toFixed(p.dp)} (0.5× stop)`, p.sym, 'info'); } } catch (e) { console.error('formlog pro', e.message); }
        const today = watDay(now), nDay = L.paper.filter(x => x.pub && !x.stack && x.sym === t.sym && watDay(x.at) === today).length;
        if (L.mainPub && (!L.sig || !L.sig.paused)) {   /* v2.0.4 main Forming = paper only unless the owner turns it on (2y test: no edge after costs) */ /* v1.9.52l: every Forming signal is sent as before; the full check only decides the PRIME X II ⭐ lane */ if (nDay < PUB_DAY) { t.pub = 1; save(); try { onPub(t); } catch (e) { console.error('formlog onPub', e.message); } try { onEntry(t); } catch (e) { console.error('formlog onEntry', e.message); } } else t.capped = 1; }
      }
    }
    for (const s of Object.keys(L.armed)) if (!seen.has(s)) delete L.armed[s];   // keys are 'safe:SYM' / 'raw:SYM'   // setup gone → may fire again next time
    track(now);
  }

  function close(t, exit, why, now) {
    if (t.v !== 'pro' && !/stop loss|^SL$|target|^TP|break.?even/i.test(why || '')) {   /* v1.9.99 owner 25 Nov: dropped by an exit rule → DELETED from the Forming board + record (not counted) */
      const R = (exit - t.entry) * t.d / t.risk - (t.cost || 0) / t.risk; Object.assign(t, { end: now, exit, why, R: +R.toFixed(3), del: true });
      L.paper = L.paper.filter(z => z !== t); save(); say('FORM', `🗑 ${t.sym} ${t.side} Forming signal deleted · dropped by its exit rule (${why})`, t.sym, 'warn');
      if ((t.v || 'safe') === 'safe' && t.pub) try { onRuleDel(t); } catch (e) { console.error('formlog onRuleDel', e.message); } return; }
    const pf = t.part ? t.part.frac : 0, pf2 = t.part2 ? t.part2.frac : 0, R = (pf ? pf * (t.part.px - t.entry) * t.d / t.risk : 0) + (pf2 ? pf2 * (t.part2.px - t.entry) * t.d / t.risk : 0) + (1 - pf - pf2) * (exit - t.entry) * t.d / t.risk - t.cost / t.risk;   /* v2.0.40 T3: a 2nd part closed at T2 */   /* v2.0.3 🎯 Sniper X 90: ½ closed early counts at its own price */
    Object.assign(t, { end: now, exit, why, R: +R.toFixed(3), pnl: +(R * t.usd).toFixed(2) });
    if (R < 0 && !t.ext) L.rest[(t.v || 'safe') + ':' + t.sym] = watDay(now);
    if ((t.v || 'safe') === 'safe') { if (t.pub) try { onPubClose(t); } catch (e) { console.error('formlog onPubClose', e.message); } if (t.ext) { if (!t.ownLane) extGuard(now); } else guard(now, R); }   /* v1.9.34 */
    say('FORM', `📒 ${t.v === 'raw' ? '[score only] ' : ''}${t.sym} ${t.side} forming paper trade closed · ${why} · ${R >= 0 ? '+' : ''}${t.pnl} $ (${R.toFixed(2)}R)`, t.sym, R >= 0 ? 'ok' : 'warn');
    save();
  }
  function track(now = Date.now()) {
    for (const t of open()) { if (t.ext) continue;   /* v1.9.75 🏦/💧 entries are closed by their own engine */
      const px = priceOf(t.sym); if (px > 0) { t.hi = Math.max(t.hi, px); t.lo = Math.min(t.lo, px); }
      for (const b of bars(t.sym) || []) if (b.t >= t.at) { t.hi = Math.max(t.hi, b.h); t.lo = Math.min(t.lo, b.l); }   // 5m bars that began after the entry
      const hitSL = t.d === 1 ? t.lo <= t.sl : t.hi >= t.sl, hitTP = t.d === 1 ? t.hi >= t.tp : t.lo <= t.tp;
      if (hitSL) close(t, t.sl, 'SL', now);   // both inside one bar → counted as a loss (conservative, like the test)
      else if (hitTP) close(t, t.tp, 'TP1', now);
      else if (now >= t.ts && px > 0) close(t, px, 'time stop', now);
    }
  }

  function guard(now = Date.now(), lastR = null) {   /* v1.9.34 safety switch (after an owner resume: only a NEW loss can pause again) */
    if (!L.sig) L.sig = { paused: false, why: '', at: 0, hold: 0 }; if (L.sig.paused || (L.sig.hold && !(lastR < 0))) return;
    const s = summary(gList(), 'R'); if (s.n < GUARD_N || s.n <= (L.sig.hold || 0)) return;
    if ((s.win < GUARD_WIN || s.total < 0) && L.sigWarnDay !== watDay(now)) { L.sigWarnDay = watDay(now); save(); say('FORM', 'ℹ️ Forming record ' + s.wins + '/' + s.n + ' wins (' + s.win + '%) · Forming stays active (owner rule)', null, 'info'); return; }
    if (false) { L.sig = { paused: true, at: now, hold: 0, why: `Record ${s.wins}/${s.n} wins (${s.win}%) · total ${s.total >= 0 ? '+' : ''}${s.total}R — ${s.win < GUARD_WIN ? 'under the ' + GUARD_WIN + '% break-even' : 'below 0'}.` }; save(); say('FORM', '⏸ FORMING SIGNALS PAUSED by the safety switch · ' + L.sig.why, null, 'warn'); try { onGuard(L.sig, s); } catch (e) { } }
  }
  function summary(list, key) {
    const done = list.filter(t => t[key] != null), w = done.filter(t => t[key] > 0);
    const tot = done.reduce((a, t) => a + t[key], 0);
    let peak = 0, run = 0, dd = 0; for (const t of done.slice().sort((a, b) => (a.end || a.at) - (b.end || b.at))) { run += t[key]; peak = Math.max(peak, run); dd = Math.max(dd, peak - run); }
    return { n: done.length, wins: w.length, losses: done.length - w.length, win: done.length ? +(100 * w.length / done.length).toFixed(1) : null, total: +tot.toFixed(2), dd: +dd.toFixed(2), cost: +done.reduce((a, t) => a + (t.cost > 0 && t.risk > 0 ? t.cost / t.risk : 0), 0).toFixed(2) };   /* v1.9.64 costs paid (R) */
  }
  function payload(demo = []) {
    const P = L.paper.slice().sort((a, b) => b.at - a.at), pv = v => {
      const all = L.paper.filter(t => (t.v || 'safe') === v), Q = P.filter(t => (t.v || 'safe') === v);
      return { open: Q.filter(t => !t.end).map(t => ({ ...t, now: priceOf(t.sym) })), done: Q.filter(t => t.end).slice(0, 60), sum: summary(all, 'pnl'), sumR: summary(all, 'R') }; };
    return { qMin: QMIN, safeQ: SAFE_Q, bench: benchList(), pMin: PMIN, since: L.since, usd: riskUSD(), sig: L.sig || { paused: false }, paper: pv('safe'), raw: pv('raw'), pro: pv('pro'), mainPub: !!L.mainPub,
      mine: { list: L.mine.slice().sort((a, b) => b.at - a.at).slice(0, 80), sum: summary(L.mine, 'usd') },
      demo: { list: demo, sum: summary(demo.filter(t => t.pnl != null), 'pnl') },
      won: L.paper.filter(t => (t.v || 'safe') === 'safe' && t.end && t.R != null && t.R > 0 && !t.del).sort((a, b) => b.end - a.end).map(t => ({ id: t.id, sym: t.sym, side: t.side, fam: t.fam, q: t.q, at: t.at, end: t.end, entry: t.entry, sl: t.sl, tp: t.tp, exit: t.exit, dp: t.dp, why: t.why, R: t.R, pub: !!t.pub, ext: t.ext || null })) };   /* v2.0.77 owner: "I need full Forming signals that closed on TPs" — every TP win, not only the last 30 */
  }
  function pubPayload() {   /* v1.9.34 what members see: open + closed FORMING SIGNALS and the rule's full record */
    const all0 = L.paper.filter(t => (t.v || 'safe') === 'safe'), all = all0.filter(t => !t.ext), P = all0.slice().sort((a, b) => b.at - a.at), rec = summary(all, 'R');
    const w = all.filter(t => t.R != null && t.R > 0); rec.avgWin = w.length ? +(w.reduce((a, t) => a + t.R, 0) / w.length).toFixed(4) : null;
    const pick = t => ({ id: t.id, sym: t.sym, side: t.side, d: t.d, fam: t.fam, q: t.q, pct: t.pct, at: t.at, entry: t.entry, sl: t.sl, tp: t.tp, dp: t.dp, end: t.end || null, exit: t.exit, why: t.why, R: t.R, tier: t.tier || null, chk: t.chk || null, ext: t.ext || null, rule: t.rule || null, exitTxt: t.exitTxt || null, why0: t.why0 || null, part: t.part || null, part2: t.part2 || null, plan: t.plan || null });
    const ex = all0.filter(t => t.ext), recExt = { all: summary(ex, 'R'), WS: summary(ex.filter(t => t.ext === 'WS'), 'R'), LIQ: summary(ex.filter(t => t.ext === 'LIQ'), 'R'), OB: summary(ex.filter(t => t.ext === 'OB'), 'R'), SN: summary(ex.filter(t => t.ext === 'SN'), 'R'), AIL: summary(ex.filter(t => t.ext === 'AIL'), 'R'), N90: summary(ex.filter(t => t.ext === 'N90'), 'R'), X90E: summary(ex.filter(t => t.ext === 'X90E'), 'R'), D98: summary(ex.filter(t => t.ext === 'D98'), 'R'), C98: summary(ex.filter(t => t.ext === 'C98'), 'R'), M98: summary(ex.filter(t => t.ext === 'M98'), 'R'), E98: summary(ex.filter(t => t.ext === 'E98'), 'R'), lane: L.ext || { paused: false } };
    const proL = L.paper.filter(t => t.v === 'pro'); return { mainPub: !!L.mainPub, pro: { k: PRO_K, q: PRO_Q, rec: summary(proL, 'R'), open: proL.filter(t => !t.end).length }, since: L.since, qMin: QMIN, pMin: PMIN, guard: { n: GUARD_N, win: GUARD_WIN }, perDay: PUB_DAY, sig: L.sig || { paused: false }, rec, recExt,
      gate: L.gateSince ? { since: L.gateSince, rec: summary(all.filter(t => t.tier === 'strong' && t.pub), 'R'), recFull: summary(all.filter(t => t.tier === 'full'), 'R'), recRest: summary(all.filter(t => t.tier === 'watch'), 'R'), old: summary(all.filter(t => !t.tier), 'R'),
        full: P.filter(t => t.tier === 'full').slice(0, 25).map(t => ({ ...pick(t), now: t.end ? null : priceOf(t.sym) || null })), rest: P.filter(t => t.tier === 'watch').slice(0, 25).map(t => ({ ...pick(t), now: t.end ? null : priceOf(t.sym) || null })) } : null,   /* v1.9.52k */
      open: P.filter(t => !t.end && t.pub).map(t => ({ ...pick(t), now: priceOf(t.sym) || null })), done: P.filter(t => t.end && t.pub).slice(0, 30).map(pick), hist: P.filter(t => t.end).slice(0, 60).map(t => ({ ...pick(t), pub: !!t.pub, capped: !!t.capped })),
      h98: P.filter(t => t.end && (t.ext === 'D98' || t.ext === 'C98' || t.ext === 'M98')).slice(0, 40).map(pick), hSN: P.filter(t => t.end && (t.ext === 'SN' || t.ext === 'X90E' || t.ext === 'N90')).slice(0, 40).map(pick),
      hWon: P.filter(t => t.end && t.R != null && t.R > 0 && (t.pub || t.ext) && !t.del).sort((a, b) => b.end - a.end).slice(0, 30).map(pick) };   /* v2.0.62 owner: "you still have not provided the won tp on formings in 98 and sniper x90" — every 📒 Forming TP win, all lanes */   /* v2.0.61 per-lane history: wins never pushed out by other lanes */   /* v1.9.52h: every trade in the record is visible */
  }
  function ownerOp(body = {}) {
    const op = String(body.op || '');
    if (op === 'sigPause') { say('FORM', '▶ Forming stays active (owner rule: always on)', null, 'ok'); return; }
    if (op === 'mainOn') { L.mainPub = true; save(); say('FORM', '▶ main Forming signals → phones + auto-trade ON (owner)', null, 'ok'); return; }
    if (op === 'mainOff') { say('FORM', '▶ Forming stays active (owner rule: always on)', null, 'ok'); return; }
    if (op === 'extPause') { L.ext = { paused: true, why: 'Paused by the owner.', at: Date.now(), hold: 0 }; save(); return; }
    if (op === 'extResume') { const sm = summary(L.paper.filter(t => t.ext), 'R'); L.ext = { paused: false, why: '', at: Date.now(), hold: sm.n }; save(); return; }
    if (op === 'sigResume') { const sm = summary(gList(), 'R'); L.sig = { paused: false, why: '', at: Date.now(), hold: sm.n }; save(); say('FORM', '▶ forming signals resumed by the owner', null, 'ok'); return; }
    if (op === 'add') {
      const sym = String(body.sym || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10), usd = +body.usd;
      if (!sym) throw new Error('type the market, e.g. EURUSD'); if (!Number.isFinite(usd) || Math.abs(usd) > 1e6) throw new Error('type the result in $ (use − for a loss)');
      L.mine.push({ id: 'M' + Date.now().toString(36), sym, side: body.side === 'SELL' ? 'SELL' : 'BUY', usd: +usd.toFixed(2), q: body.q != null && body.q !== '' ? Math.round(+body.q) : null,
        note: String(body.note || '').slice(0, 80), at: Date.now() });
      if (L.mine.length > 1000) L.mine = L.mine.slice(-1000); save();
    } else if (op === 'del') { L.mine = L.mine.filter(t => t.id !== body.id); save(); }
    else if (op === 'resetPaper') { L.paper = L.paper.filter(t => !t.end); L.since = Date.now(); save(); }
  }
  /* v1.9.75 🏦 WALL STREET + 💧 LIQUIDITY → 📒 FORMING (owner Nov 18 "Yes"): published to every phone + the Forming auto-trade.
     Own record and own safety switch: pauses this lane (only) when its record is below 0 after 20 trades. Forming's own record/guard untouched. */
  function extOpen(x, now = Date.now()) {
    if (!L.ext) L.ext = { paused: false, why: '', at: 0, hold: 0 }; if (L.ext.paused && !x.ownLane && LANE_PAUSE.has(x.src)) return null;   /* v2.0.4 pause = 🏦/💧 only */   /* v2.0.3 🎯 Sniper X 90 has its own lane + its own self-check */
    const risk = Math.abs(+x.entry - +x.sl); if (!(risk > 0) || !BY[x.sym]) return null;
    if (x.stack ? open('safe').some(t => t.sym === x.sym && t.ext === x.src && t.rule === x.rule) : open('safe').some(t => t.sym === x.sym && (t.pub || t.ext) && !t.stack)) return null;   /* v2.0.4 paper-only rows don't block */   /* v2.0.23 🎯 X90 ALL+ (paper, never cTrader) stacks: it is not blocked by another engine's Forming trade on the same market */   // 1 Forming trade per market (own or 🏦/💧)
    const today = watDay(now); if (!x.stack && L.paper.filter(t => t.pub && !t.stack && t.sym === x.sym && watDay(t.at) === today).length >= PUB_DAY) return null;
    const d = x.d, t = { id: 'X' + x.sym + now.toString(36), v: 'safe', ext: x.src, rule: x.rule, src: x.ref, sym: x.sym, d, side: d === 1 ? 'BUY' : 'SELL', fam: x.label, q: null, pct: null, at: now, entry: +x.entry, sl: +x.sl, tp: x.tp != null ? +x.tp : null,
      exitTxt: x.exitTxt || null, why0: x.why || '', risk, cost: costPx(x.sym, risk) || 0, dp: x.dp, ts: x.ts > now ? x.ts : now + 400 * H1, hi: +x.entry, lo: +x.entry, usd: riskUSD(), pub: 1, noCT: x.noCT ? 1 : undefined, ownLane: x.ownLane ? 1 : undefined, stack: x.stack ? 1 : undefined, plan: x.plan || undefined };
    L.paper.push(t); if (L.paper.length > 400) L.paper = L.paper.slice(-400); save();
    say('FSIG', `📒 FORMING ← ${x.label} ${t.side} ${t.sym} @ ${t.entry.toFixed(t.dp)} · SL ${t.sl.toFixed(t.dp)} · ${t.tp != null ? 'TP ' + t.tp.toFixed(t.dp) : 'exit by rule'}`, t.sym, 'ok');
    try { onExtPub(t); } catch (e) { console.error('formlog onExtPub', e.message); } try { onEntry(t); } catch (e) { console.error('formlog onEntry', e.message); }
    return t;
  }
  function extPart(ref, px, frac, newSl, txt, now = Date.now()) { const t = L.paper.find(z => z.ext && z.src === ref && !z.end); if (!t || t.part || !(px > 0)) return null;   /* v2.0.3 ½ closed + stop moved */
    t.part = { px: +px, frac: +frac, at: now, sl: newSl > 0 ? +newSl : t.sl }; if (txt) t.exitTxt = txt; save();   // t.sl stays the ORIGINAL stop (risk, lots, R); the moved stop is t.part.sl
    say('FSIG', `✂️ FORMING ${t.sym} ${t.side} · ${frac < 0.4 ? '¼' : '½'} closed at ${(+px).toFixed(t.dp)} · stop now ${t.part.sl.toFixed(t.dp)}`, t.sym, 'ok'); return t; }
  function extPart2(ref, px, frac, newSl, txt, now = Date.now()) { const t = L.paper.find(z => z.ext && z.src === ref && !z.end); if (!t || !t.part || t.part2 || !(px > 0)) return null;   /* v2.0.40 T3: ¼ more closed at T2 + stop → T2 */
    t.part2 = { px: +px, frac: +frac, at: now, sl: newSl > 0 ? +newSl : t.part.sl }; t.part.sl = t.part2.sl; if (txt) t.exitTxt = txt; save();
    say('FSIG', `✂️ FORMING ${t.sym} ${t.side} · ¼ more closed at T2 ${(+px).toFixed(t.dp)} · stop now ${t.part2.sl.toFixed(t.dp)} · the last ½ runs to T3`, t.sym, 'ok'); return t; }
  function extClose(ref, exit, why, now = Date.now()) { const t = L.paper.find(z => z.ext && z.src === ref && !z.end); if (!t || !(exit > 0)) return null; close(t, +exit, why, now); return t; }
  function extGuard(now = Date.now()) { if (!L.ext) L.ext = { paused: false, why: '', at: 0, hold: 0 }; if (L.ext.paused) return;
    const s = summary(L.paper.filter(t => t.ext && !t.ownLane && LANE_PAUSE.has(t.ext)), 'R'); if (s.n < GUARD_N || s.n <= (L.ext.hold || 0)) return;
    if (s.total < 0) { L.ext = { paused: true, at: now, hold: 0, why: `🏦/💧 lane record ${s.wins}/${s.n} wins · total ${s.total}R (below 0).` }; save(); say('FORM', '⏸ 🏦/💧 → Forming lane PAUSED · ' + L.ext.why, null, 'warn'); try { onExtGuard(L.ext, s); } catch (e) { } } }
  function setGate(fn) { GATE = fn; if (!L.gateSince) { L.gateSince = Date.now(); save(); } }   /* v1.9.52k */
  return { scan, track, payload, pubPayload, ownerOp, guard, setGate, extOpen, extClose, extPart, extPart2, _L: () => L };
}
module.exports = { create, QMIN, PMIN };
