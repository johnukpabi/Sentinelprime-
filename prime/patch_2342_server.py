# v2.3.42 — ANUBIS ABSORBS OBSIDIAN 98 (Engine C) + SNIPER X90 (Engine D) · the Council of Four
G = '/home/user/prime/app/src/lib/goat.js'
s = open(G, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, ('MISSING', a[:100], s.count(a))
    s = s.replace(a, b)

rep("pushOwner = () => {}, newsCal = () => [] }) {", "pushOwner = () => {}, newsCal = () => [], councilFor = () => [] }) {")

# engines C + D (tested records of the absorbed engines)
rep("  const SD = d => d > 0 ? 'BUY' : d < 0 ? 'SELL' : 'NEUTRAL';",
"""  const SD = d => d > 0 ? 'BUY' : d < 0 ? 'SELL' : 'NEUTRAL';
  /* v2.3.42 👑 JOHN: "join OBSIDIAN 98 and SNIPER X90 together and let Anubis harness it and absorb it into him".
     Both engines now live INSIDE Anubis, with their own tested records (they keep running on their own pages too):
       C · OBSIDIAN 98 — liquidity sweep, never against the daily trend, 15m off: 4H 195/0 + 1H 91/1 = 286 won · 1 lost (99.7 %)
       D · SNIPER X90 — sweep → displacement → order block ∩ FVG: 147 trades 99.3 % (2016-26, unseen 2023-26 98.4 %) + the X90 lanes that passed (PX2 100 %/86 · GSW 100 %/81)
     On every market under the eye: their trades become Anubis' TRADE NOW, in his voice, and all four engines sit in one council. */
  const ENG = { C: { name: '🖤 Engine C · OBSIDIAN 98', win: 99.7, n: 287 }, D: { name: '🎯 Engine D · SNIPER X90', win: 99.3, n: 147 } };
  const engName = E => ENG[E] ? ENG[E].name : ANB.NAME[E];
  function councilNow(sym) { let L = []; try { L = (councilFor(sym) || []).filter(x => x && x.sym === sym && (x.side === 1 || x.side === -1)); } catch (e) { L = []; } return L; }""")

# scan: council + absorbed trade when his own two engines wait
rep("    const ok = !!trade && !reason, E = W.best;", """    let ok = !!trade && !reason, E = W.best, absorbed = null;
    const cn = councilNow(sym), px0 = +priceOf(sym) || null;
    if (!ok && px0 && Object.keys(cnt).length <= 1) {   /* 👑 his own engines wait — an absorbed engine (C / D) holding a fresh live trade here speaks through him */
      let sup0 = null; try { sup0 = superRow ? superRow(sym) : null; } catch (e) { }
      if (!(sup0 && sup0.news)) for (const x of cn.filter(x => x.st === 'open').sort((a, b) => (a.eng === 'C' ? 0 : 1) - (b.eng === 'C' ? 0 : 1))) {
        const k = (px0 - x.entry) / ((x.p1 - x.entry) || 1e-12), alive = (px0 - x.sl) * x.side > 0;
        if (!alive || k > 0.35 || k < -0.6) continue;
        if (good.some(r => r.sym === sym && r.bias === -x.side)) continue;   /* a picture reads against it → no */
        absorbed = x; break; }
    }
    if (absorbed) { const x = absorbed; ok = true; E = x.eng; reason = null; const R1 = Math.abs(x.p1 - x.entry) || Math.abs(x.entry - x.sl) * 0.2;
      trade = { side: x.side, entry: x.entry, sl: x.sl, p1: x.p1, tp: x.tp != null ? x.tp : x.p1 + x.side * 2 * R1 }; }""")

rep("""    try { out.wid = addWatch(out, shots, W, ok); } catch (e) { }""",
"""    out.council = cn.map(x => ({ eng: x.eng, st: x.st, side: x.side, tf: x.tf || null, grade: x.grade || null, pct: x.pct != null ? x.pct : null }));
    if (absorbed) { const x = absorbed, nm = x.eng === 'C' ? 'Obsidian 98' : 'Sniper X90', agree = cn.filter(y => y.side === x.side).map(y => y.eng);
      Object.assign(out, { verdict: 'GOAT', goat: true, score: ENG[E].win, side: x.side, best: E, engineN: engName(E), reason: null, explain: null,
        strong: `${engName(E)} lives inside Anubis now — tested ${ENG[E].win}% on ${ENG[E].n} trades`,
        why: [`${nm} has a live ${SD(x.side)} on ${sym}${x.tf ? ' (' + x.tf + ')' : ''} and price is still close to its entry.`, x.why ? String(x.why).slice(0, 220) : null].filter(Boolean),
        talk: { strong: `${engName(E)} — absorbed into Anubis — tested ${ENG[E].win}% on ${ENG[E].n} trades`,
          setup: [`${nm} caught this ${SD(x.side)} on ${sym}${x.tf ? ' on the ' + x.tf : ''}: ${x.why ? String(x.why).replace(/\\s+/g, ' ').slice(0, 240) : 'liquidity was swept and the market turned'}.`, 'My own two engines are still waiting for their candle — this engine I absorbed already has the trade on, and price is still near its entry.'],
          checked: [x.eng === 'C' ? 'It is WITH the daily trend — Obsidian 98 never trades against the day' : 'It passed every Sniper X90 rule (sweep, displacement, order block and gap together)', 'No red-folder news close', 'None of your pictures reads against it', agree.length > 1 ? `${agree.length} engines of my council see the same ${SD(x.side)}` : null].filter(Boolean),
          watch: [`A close beyond the stop ${(+x.sl).toFixed(dp)} would mean the market truly turned — I watch every close for it.`],
          levels: [x.eng === 'C' ? 'Entry, stop and targets are Obsidian 98\\'s own tested plan — the far stop is part of why it wins.' : 'Entry, stop and targets are the Sniper X90 plan — half off at TP1, then the stop is locked.'],
          plan: ['I follow it at every candle close and tell you the moment TP1 is banked.'] },
        setup: { side: trade.side, entry: trade.entry, sl: trade.sl, p1: trade.p1, tp: trade.tp, dp } });
      out.engines = Object.assign({}, out.engines, { [E]: { name: engName(E), win: ENG[E].win, n: ENG[E].n, ok: true, fired: true } }); }
    try { out.wid = addWatch(out, shots, W, ok); } catch (e) { }""")

# addWatch alert uses out.engineN already. sweepWatch: own fires keep A/B names. Add absorb() + stats C/D.
rep("  function liveWeigh(w) {", """  /* 👑 ABSORB — an Obsidian 98 / Sniper X90 trade has just opened. On every market under the eye it becomes Anubis' own TRADE NOW */
  function absorb(sig) { try {
    if (!sig || !sig.sym || !(sig.side === 1 || sig.side === -1) || !(+sig.entry > 0) || !(+sig.sl > 0) || !(+sig.p1 > 0)) return 0;
    const E = sig.eng === 'D' ? 'D' : 'C', now = Date.now(), L = rd(WF, []), act = w => w.sym === sig.sym && (w.st === 'watching' || w.st === 'fired');
    const who = [...new Set(L.filter(act).map(w => w.by || ''))]; if (!who.length) return 0;
    let nw = null; try { nw = superRow ? superRow(sig.sym) : null; } catch (e) { }
    const px = +priceOf(sig.sym) || null, cn = councilNow(sig.sym); let n = 0;
    for (const bb of who) {
      const M = L.filter(w => act(w) && (w.by || '') === bb); if (M.some(w => (w.abs || []).includes(sig.id))) continue;
      M.forEach(w => { w.abs = (w.abs || []).concat(sig.id).slice(-30); });
      if (nw && nw.news) continue;   /* red-folder news close → he lets it pass */
      if (M.some(w => w.st === 'fired' && w.trade && w.trade.side === -sig.side)) continue;   /* his own trade is open the other way */
      if (M.some(w => w.hold === -sig.side)) continue;   /* the pictures you gave him read the other way */
      if (px && (px - sig.sl) * sig.side <= 0) continue;
      const tfS = /^(D|1D|W)/i.test(String(sig.tf || '')) ? 'swing' : /15|5m/i.test(String(sig.tf || '')) ? 'scalp' : 'day';
      const w = M.find(x => x.st === 'watching' && x.style === tfS) || M.find(x => x.st === 'watching' && x.style === 'day') || M.find(x => x.st === 'watching'); if (!w) continue;
      const R1 = Math.abs(sig.p1 - sig.entry) || Math.abs(sig.entry - sig.sl) * 0.2, t = { side: sig.side, entry: +sig.entry, sl: +sig.sl, p1: +sig.p1, tp: sig.tp != null && +sig.tp > 0 ? +sig.tp : +sig.p1 + sig.side * 2 * R1, dp: w.dp };
      const agree = [...new Set([E].concat(cn.filter(y => y.side === sig.side).map(y => y.eng)).concat(w.fm && w.fm.side === sig.side && now - w.fm.at < 2 * 3600e3 ? [w.fm.E] : []))];
      const nm = E === 'C' ? 'Obsidian 98' : 'Sniper X90';
      const why = [`${nm} — the engine I absorbed — has opened a ${SD(sig.side)} on ${sig.sym}${sig.tf ? ' (' + sig.tf + ')' : ''}${E === 'C' ? ', with the daily trend' : ''}.`, sig.why ? String(sig.why).replace(/\\s+/g, ' ').slice(0, 200) : null, agree.length > 1 ? `👑 ${agree.length} of my 4 engines see the same ${SD(sig.side)}.` : null].filter(Boolean);
      w.st = 'fired'; w.firedAt = now; w.E = E; w.fires = (w.fires || 0) + 1; w.read = { at: now, v: 'TRADE' }; w.trade = t;
      const a = addAlert({ by: w.by || null, type: 'fire', wid: w.id, sym: w.sym, style: w.style, styleN: w.styleN, side: t.side, E, engineN: engName(E), dp: w.dp, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, why, strong: `${engName(E)} · tested ${ENG[E].win}% on ${ENG[E].n} trades${agree.length > 1 ? ' · council ' + agree.length + '/4' : ''}`, council: agree });
      const T = loadT(); if (!T.find(x => x.sym === w.sym && x.side === t.side && !x.res && (x.by || null) === (w.by || null) && now - x.at < 4 * 3600e3)) { T.unshift({ id: now.toString(36) + n, at: now, sym: w.sym, style: w.style, E, side: t.side, entry: t.entry, sl: t.sl, p1: t.p1, tp: t.tp, dp: w.dp, t1: null, t2: null, res: null, end: null, wid: w.id, by: w.by || null }); saveT(T); }
      pushOwner({ by: w.by || null, anubis: true, id: 'anb-' + a.id, sym: w.sym, p: 5, title: `⚖️ ANUBIS · TRADE NOW · ${t.side > 0 ? '🟢 BUY' : '🔴 SELL'} ${w.sym} · ${engName(E)}`,
        body: `${lagT(now)} Lagos · ${engName(E)} (tested ${ENG[E].win}%)${agree.length > 1 ? ' · 👑 council ' + agree.length + '/4' : ''}\\nEntry ${fx(t.entry, w.dp)} · ⛔ SL ${fx(t.sl, w.dp)} · TP1 ${fx(t.p1, w.dp)} · TP2 ${fx(t.tp, w.dp)}` });
      n++; }
    wr(WF, L); if (n) console.log(`[anubis] 👑 absorbed ${E} ${sig.sym} ${SD(sig.side)} → ${n} eye(s)`); return n;
  } catch (e) { console.error('[anubis absorb]', e.message); return 0; } }
  function liveWeigh(w) {""")

# the absorbed engines keep their own plan: no Anubis "trend turned" exit on them
rep("    if (!x.t1 && !x.res && ANB.EXIT_ON_TURN[x.style]) {", "    if (!x.t1 && !x.res && ANB.EXIT_ON_TURN[x.style] && x.E !== 'C' && x.E !== 'D') {")
rep("return { hist: H, trades: L.slice(0, 25), stats: { all: st(), A: st('A'), B: st('B') } };", "return { hist: H, trades: L.slice(0, 25), stats: { all: st(), A: st('A'), B: st('B'), C: st('C'), D: st('D') } };")
rep("  return { scan, hist, histAll, watchAll, unwatch, shot, STYLES, _w: { addWatch, sweepWatch } };", "  return { scan, hist, histAll, watchAll, unwatch, shot, absorb, council: councilNow, STYLES, ENG, _w: { addWatch, sweepWatch } };")
open(G, 'w', encoding='utf-8').write(s)
print('goat lib ok')

# ───────── server.js: feed the council + absorb on every open ─────────
S = '/home/user/prime/app/src/server.js'
s = open(S, encoding='utf-8').read()
rep("const GOAT = require('./lib/goat').create({ dataDir: DATA,", "const GOAT = require('./lib/goat').create({ councilFor: sym => anbCouncil(sym), dataDir: DATA,")
HOOK = r"""/* v2.3.42 👑 ANUBIS ABSORBS OBSIDIAN 98 + SNIPER X90 — what both engines hold on a market (only what they would SEND: held / benched / paper / 15m never count) */
function anbSide(s) { return s.side != null ? (+s.side > 0 ? 1 : -1) : (+s.d > 0 ? 1 : -1); }
function anbP1(s, side) { const R = Math.abs(+s.entry - +s.sl) || 0; return s.p1 != null && +s.p1 > 0 ? +s.p1 : +s.entry + side * 0.2 * R; }
function anbCouncil(sym) { const out = [];
  try { const add = (eng, dk, st, s) => { if (!s || s.sym !== sym || !(+s.entry > 0) || !(+s.sl > 0)) return; const side = anbSide(s); out.push({ eng, dk, st, id: dk + ':' + s.id, sym, side, entry: +s.entry, sl: +s.sl, p1: anbP1(s, side), tp: s.tp != null && +s.tp > 0 ? +s.tp : null, tf: s.tf || null, grade: s.final || s.grade || null, pct: s.pct != null ? s.pct : null, why: String(s.why || '').slice(0, 300) }); };
    const ok98 = (dk, s) => !HOLD98.has(dk + ':' + s.id) && !/^15m$/i.test(String(s.tf || '')) && T98.ok(s.sym, anbSide(s)) !== false;
    try { for (const s of ((D98 && D98._S && D98._S().open) || [])) if (ok98('D98', s)) add('C', 'D98', 'open', s); } catch (e) { }
    for (const [dk, X] of [['C98', typeof C98 !== 'undefined' ? C98 : null], ['M98', typeof M98 !== 'undefined' ? M98 : null]]) { try { for (const s of ((X && X.state && X.state().open) || [])) if (ok98(dk, s)) add('C', dk, 'open', s); } catch (e) { } }
    try { const F = o98Forming(); for (const r of ((F && F.list) || [])) if (r.sym === sym && r.desk !== 'v98' && !r.gone && (!r.st || r.st === 'live') && r.grade !== 'C' && !/^15m$/i.test(String(r.tf || '')) && T98.ok(r.sym, r.side) !== false && !out.some(o => o.eng === 'C' && o.side === r.side)) out.push({ eng: 'C', dk: 'F98', st: 'forming', id: 'F98:' + r.key, sym, side: r.side > 0 ? 1 : -1, entry: +r.entry || null, sl: +r.sl || null, p1: +r.p1 || null, tp: +r.tp || null, tf: r.tf, grade: r.grade, pct: r.pct, why: '' }); } catch (e) { }
    try { const S2 = SNP && SNP._S ? SNP._S() : null; if (S2) { for (const s of (S2.open || [])) if (!s.paper) add('D', 'SN', 'open', s); for (const s of (S2.pend || [])) if (!s.paper) add('D', 'SN', 'forming', s); } } catch (e) { }
    try { const S3 = X90E && X90E._S ? X90E._S() : null; if (S3) { const bn = S3.bench || {}; for (const s of (S3.open || [])) if (s.lane !== 'PXA' && !bn[s.lane] && !s.paper) add('D', 'X90E', 'open', s); for (const s of (S3.pend || [])) if (s.lane !== 'PXA' && !bn[s.lane] && !s.paper) add('D', 'X90E', 'forming', s); } } catch (e) { }
  } catch (e) { }
  return out; }
function anbHook(eng, dk, k, s) { if (k !== 'open' || !s || !s.sym) return; try { if (eng === 'C' && /^15m$/i.test(String(s.tf || ''))) return; if (dk === 'X90E' && (s.lane === 'PXA' || (X90E && X90E._S && (X90E._S().bench || {})[s.lane]))) return; if (s.paper) return;
  const side = anbSide(s); GOAT.absorb({ eng, dk, id: dk + ':' + s.id, sym: s.sym, side, entry: +s.entry, sl: +s.sl, p1: anbP1(s, side), tp: s.tp != null ? +s.tp : null, tf: s.tf || null, dp: s.dp, why: String(s.why || '').slice(0, 300) }); } catch (e) { console.error('[anubis absorb hook]', e.message); } }
"""
rep("function hold98(dk, k, s) {", HOOK + "function hold98(dk, k, s) {")
rep("function d98Event(k, s, benched) { if (hold98('D98', k, s)) return; try {", "function d98Event(k, s, benched) { if (hold98('D98', k, s)) return; if (!benched) anbHook('C', 'D98', k, s); try {")
rep("function c98Event(k, s, benched) { if (hold98('C98', k, s)) return; try {", "function c98Event(k, s, benched) { if (hold98('C98', k, s)) return; if (!benched) anbHook('C', 'C98', k, s); try {")
rep("function m98Event(k, s, benched) { if (hold98('M98', k, s)) return; try {", "function m98Event(k, s, benched) { if (hold98('M98', k, s)) return; if (!benched) anbHook('C', 'M98', k, s); try {")
rep("    if (s && s.paper) return;   // self-check pause: setups are tracked on paper, no alerts", "    if (s && s.paper) return;   // self-check pause: setups are tracked on paper, no alerts\n    anbHook('D', 'SN', k, s);   /* v2.3.42 👑 Anubis absorbs Sniper X90 */")
rep("function x90Notify(k, s) { try {", "function x90Notify(k, s) { anbHook('D', 'X90E', k, s); try {")
s = s.replace("const PRIME_BUILD = '2.3.41';", "const PRIME_BUILD = '2.3.42';"); assert "PRIME_BUILD = '2.3.42'" in s
open(S, 'w', encoding='utf-8').write(s)
print('server ok')
