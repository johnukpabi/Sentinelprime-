# v2.3.43 — JOHN: option 2 + "Nobody should see the obsidian 98 on Anubis · It should be invisible but yet very very proactive"
#  · Obsidian 98 works INSIDE Anubis, unseen: its trades (and its forming set-ups) on markets under the eye become Anubis' own TRADE NOW / ⚡ FORMING,
#    in his voice, with no engine name, no council box, no "absorbed" cards anywhere.
#  · Sniper X90 / X90 lanes are taken out of Anubis (they failed the strict 98 % test) — they keep running on their own pages.
import re
B = '/home/user/prime/app/src/'
def patch(path, pairs):
    s = open(B + path, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, 'MISSING/DUP', a[:90], s.count(a))
        s = s.replace(a, b)
    open(B + path, 'w', encoding='utf-8').write(s); print('ok', path)

# ───────────── lib/goat.js ─────────────
G = open(B + 'lib/goat.js', encoding='utf-8').read()
i0 = G.index('  /* v2.3.42 👑 JOHN: "join OBSIDIAN 98'); i1 = G.index('  const engName = E =>')
G = G[:i0] + '''  /* v2.3.43 👑 THE KING'S SIGHT — a hidden engine inside Anubis (JOHN: "invisible but yet very very proactive"). Never named on Anubis.
     Tested inside Anubis' own scoring (prime/work/fuse/c_bt.py): 308 won · 0 lost — liquidity taken + turn, never against the daily trend, no 15m. */
  const ENG = { C: { name: "👑 THE KING'S SIGHT", win: 100, n: 308 } };
''' + G[i1:]
open(B + 'lib/goat.js', 'w', encoding='utf-8').write(G)

TFN = "const tfN = tf => { const t = String(tf || '').toUpperCase(); return t === '4H' || t === 'H4' ? '4H' : t === '1H' || t === 'H1' ? '1H' : t || 'chart'; };"
patch('lib/goat.js', [
  ("  const engName = E => ENG[E] ? ENG[E].name : ANB.NAME[E];",
   "  const engName = E => ENG[E] ? ENG[E].name : ANB.NAME[E];\n  " + TFN + "\n  const hidWhy = (sym, side, tf) => [`On the ${tfN(tf)} chart of ${sym} the big players ran the stops ${side > 0 ? 'below' : 'above'} the market and price turned back ${side > 0 ? 'up' : 'down'}.`, `The daily trend points the same way — ${side > 0 ? 'buyers' : 'sellers'} are in control.`];"),
  ("  function councilNow(sym) { let L = []; try { L = (councilFor(sym) || []).filter(x => x && x.sym === sym && (x.side === 1 || x.side === -1)); }",
   "  function councilNow(sym) { let L = []; try { L = (councilFor(sym) || []).filter(x => x && x.eng === 'C' && x.sym === sym && (x.side === 1 || x.side === -1)); }"),
  ("/* 👑 his own engines wait — an absorbed engine (C / D) holding a fresh live trade here speaks through him */", "/* 👑 his own engines wait — the hidden sight holding a fresh live trade here speaks through him */"),
  ("for (const x of cn.filter(x => x.st === 'open').sort((a, b) => (a.eng === 'C' ? 0 : 1) - (b.eng === 'C' ? 0 : 1))) {", "for (const x of cn.filter(x => x.st === 'open')) {"),
  ("    out.council = cn.map(x => ({ eng: x.eng, st: x.st, side: x.side, tf: x.tf || null, grade: x.grade || null, pct: x.pct != null ? x.pct : null }));\n", ""),
  ("    if (absorbed) { const x = absorbed, nm = x.eng === 'C' ? 'Obsidian 98' : 'Sniper X90', agree = cn.filter(y => y.side === x.side).map(y => y.eng);", "    if (absorbed) { const x = absorbed;"),
  ("        strong: `${engName(E)} lives inside Anubis now — tested ${ENG[E].win}% on ${ENG[E].n} trades`,\n        why: [`${nm} has a live ${SD(x.side)} on ${sym}${x.tf ? ' (' + x.tf + ')' : ''} and price is still close to its entry.`, x.why ? String(x.why).slice(0, 220) : null].filter(Boolean),",
   "        strong: `${engName(E)} — tested ${ENG[E].win}% on ${ENG[E].n} trades`,\n        why: hidWhy(sym, x.side, x.tf).concat(['Price is still close to the entry.']),"),
  ("        talk: { strong: `${engName(E)} — absorbed into Anubis — tested ${ENG[E].win}% on ${ENG[E].n} trades`,", "        talk: { strong: `${engName(E)} — tested ${ENG[E].win}% on ${ENG[E].n} trades`,"),
  ("          setup: [`${nm} caught this ${SD(x.side)} on ${sym}${x.tf ? ' on the ' + x.tf : ''}: ${x.why ? String(x.why).replace(/\\s+/g, ' ').slice(0, 240) : 'liquidity was swept and the market turned'}.`, 'My own two engines are still waiting for their candle — this engine I absorbed already has the trade on, and price is still near its entry.'],",
   "          setup: hidWhy(sym, x.side, x.tf).concat(['This is the moment I was watching for — and price is still near the entry.']),"),
  ("          checked: [x.eng === 'C' ? 'It is WITH the daily trend — Obsidian 98 never trades against the day' : 'It passed every Sniper X90 rule (sweep, displacement, order block and gap together)', 'No red-folder news close', 'None of your pictures reads against it', agree.length > 1 ? `${agree.length} engines of my council see the same ${SD(x.side)}` : null].filter(Boolean),",
   "          checked: ['WITH the daily trend — I never trade against the day', 'No red-folder news close', 'None of your pictures reads against it'],"),
  ("          levels: [x.eng === 'C' ? 'Entry, stop and targets are Obsidian 98\\'s own tested plan — the far stop is part of why it wins.' : 'Entry, stop and targets are the Sniper X90 plan — half off at TP1, then the stop is locked.'],",
   "          levels: ['The stop sits far beyond the swept level — only a true change of the market can reach it. That distance is part of why this sight does not lose.'],"),
  ("  /* 👑 ABSORB — an Obsidian 98 / Sniper X90 trade has just opened. On every market under the eye it becomes Anubis' own TRADE NOW */", "  /* 👑 ABSORB — the hidden sight has just opened a trade. On every market under the eye it becomes Anubis' own TRADE NOW */"),
  ("    const E = sig.eng === 'D' ? 'D' : 'C', now = Date.now(),", "    if (sig.eng !== 'C') return 0; const E = 'C', now = Date.now(),"),
  ("      const agree = [...new Set([E].concat(cn.filter(y => y.side === sig.side).map(y => y.eng)).concat(w.fm && w.fm.side === sig.side && now - w.fm.at < 2 * 3600e3 ? [w.fm.E] : []))];\n      const nm = E === 'C' ? 'Obsidian 98' : 'Sniper X90';\n      const why = [`${nm} — the engine I absorbed — has opened a ${SD(sig.side)} on ${sig.sym}${sig.tf ? ' (' + sig.tf + ')' : ''}${E === 'C' ? ', with the daily trend' : ''}.`, sig.why ? String(sig.why).replace(/\\s+/g, ' ').slice(0, 200) : null, agree.length > 1 ? `👑 ${agree.length} of my 4 engines see the same ${SD(sig.side)}.` : null].filter(Boolean);",
   "      const why = hidWhy(sig.sym, sig.side, sig.tf).concat(['I saw it before anyone else — enter now, while price is still near the entry.']);"),
  (", why, strong: `${engName(E)} · tested ${ENG[E].win}% on ${ENG[E].n} trades${agree.length > 1 ? ' · council ' + agree.length + '/4' : ''}`, council: agree });", ", why, strong: `${engName(E)} · tested ${ENG[E].win}% on ${ENG[E].n} trades` });"),
  ("        body: `${lagT(now)} Lagos · ${engName(E)} (tested ${ENG[E].win}%)${agree.length > 1 ? ' · 👑 council ' + agree.length + '/4' : ''}\\nEntry", "        body: `${lagT(now)} Lagos · ${engName(E)} (tested ${ENG[E].win}%)\\nEntry"),
  # ⚡ proactive FORMING from the hidden sight + list of markets under the eye
  ("  function liveWeigh(w) {", """  /* ⚡ PROACTIVE — the hidden sight sees a set-up building on a market under the eye → Anubis warns first (FORMING), then calls TRADE NOW when it opens */
  function formC(sym, rows) { try {
    rows = (rows || []).filter(r => r && r.eng === 'C' && r.st === 'forming' && r.sym === sym && (r.side === 1 || r.side === -1)); if (!rows.length) return 0;
    const now = Date.now(), L = rd(WF, []), act = w => w.sym === sym && (w.st === 'watching' || w.st === 'fired'); let nw = null; try { nw = superRow ? superRow(sym) : null; } catch (e) { }
    if (nw && nw.news) return 0; const px = +priceOf(sym) || null; let n = 0;
    for (const bb of [...new Set(L.filter(act).map(w => w.by || ''))]) { const M = L.filter(w => act(w) && (w.by || '') === bb);
      for (const r of rows) { if (M.some(w => (w.fc || []).includes(r.id))) continue;
        M.forEach(w => { w.fc = (w.fc || []).concat(r.id).slice(-30); });
        if (M.some(w => w.hold === -r.side || (w.st === 'fired' && w.trade && w.trade.side === -r.side) || (w.fm && w.fm.side === r.side && now - w.fm.at < 2 * 3600e3) || (w.st === 'fired' && w.trade && w.trade.side === r.side))) continue;
        if (px && r.sl && (px - r.sl) * r.side <= 0) continue;
        const w = M.find(x => x.st === 'watching' && x.style === 'day') || M.find(x => x.st === 'watching'); if (!w) continue;
        w.fm = { at: now, side: r.side, E: 'C' }; const sd = r.side > 0 ? '🟢 BUY' : '🔴 SELL';
        const txt = `the big players are running the stops ${r.side > 0 ? 'below' : 'above'} ${sym} on the ${tfN(r.tf)} and the daily trend is ${r.side > 0 ? 'up' : 'down'} — a ${SD(r.side)} is forming${r.entry ? ' near ' + fxp(r.entry, w.dp) : ''}`;
        const a = addAlert({ by: w.by || null, type: 'ready', wid: w.id, sym, style: w.style, styleN: w.styleN, side: r.side, E: 'C', dp: w.dp, lvl: r.entry || null, px, txt });
        pushOwner({ by: w.by || null, anubis: true, id: 'anb-' + a.id, sym, title: `⚖️ ANUBIS · ⚡ FORMING · ${sd} ${sym}`, body: `${lagT(now)} Lagos · ${txt}. Get ready — I call TRADE NOW the second it fires.` });
        n++; } }
    if (n) { wr(WF, L); console.log(`[anubis] ⚡ hidden sight forming ${sym} → ${n}`); } else wr(WF, L); return n;
  } catch (e) { console.error('[anubis formC]', e.message); return 0; } }
  const eyeSyms = () => { try { return [...new Set(rd(WF, []).filter(w => w.st === 'watching' || w.st === 'fired').map(w => w.sym))]; } catch (e) { return []; } };
  function liveWeigh(w) {"""),
  ("return { scan, hist, histAll, watchAll, unwatch, shot, absorb, council: councilNow, STYLES, ENG,", "return { scan, hist, histAll, watchAll, unwatch, shot, absorb, formC, eyeSyms, STYLES,"),
  ("stats: { all: st(), A: st('A'), B: st('B'), C: st('C'), D: st('D') } };", "stats: { all: st(), A: st('A'), B: st('B'), C: st('C') } };"),
])

# ───────────── server.js ─────────────
S = open(B + 'server.js', encoding='utf-8').read()
a = S.index("    try { const S2 = SNP && SNP._S ? SNP._S() : null;"); b = S.index("  } catch (e) { }\n  return out; }", a)
S = S[:a] + S[b:]
open(B + 'server.js', 'w', encoding='utf-8').write(S)
patch('server.js', [
  ("/* v2.3.42 👑 ANUBIS ABSORBS OBSIDIAN 98 + SNIPER X90 — what both engines hold on a market (only what they would SEND: held / benched / paper / 15m never count) */",
   "/* v2.3.43 👑 Anubis' hidden sight = Obsidian 98, unseen on Anubis (only what it would SEND: held / benched / 15m / against the day never count). Sniper X90 is out of Anubis. */"),
  ("function anbHook(eng, dk, k, s) { if (k !== 'open' || !s || !s.sym) return;", "function anbHook(eng, dk, k, s) { if (eng !== 'C' || k !== 'open' || !s || !s.sym) return;"),
  ("    anbHook('D', 'SN', k, s);   /* v2.3.42 👑 Anubis absorbs Sniper X90 */\n", ""),
  ("function x90Notify(k, s) { anbHook('D', 'X90E', k, s); try {", "function x90Notify(k, s) { try {"),
  ("const PRIME_BUILD = '2.3.42';", "const PRIME_BUILD = '2.3.43';"),
  ("function hold98(dk, k, s) {", "setInterval(() => { try { for (const sym of GOAT.eyeSyms()) { const F = anbCouncil(sym).filter(x => x.st === 'forming'); if (F.length) GOAT.formC(sym, F); } } catch (e) { console.error('[anubis formC loop]', e.message); } }, 60e3).unref?.();   /* ⚡ v2.3.43 proactive: forming set-ups of the hidden sight on markets under the eye */\nfunction hold98(dk, k, s) {"),
])

# ───────────── public/goat.js ─────────────
P = open(B + 'public/goat.js', encoding='utf-8').read()
# strip the council box + absorbed cards entirely
a = P.index("  function cnHTML(r) {"); b = P.index("  function resHTML(r) {"); P = P[:a] + P[b:]
a = P.index("  function absHTML() {"); b = P.index("  function scalesHTML() {"); P = P[:a] + P[b:]
open(B + 'public/goat.js', 'w', encoding='utf-8').write(P)
patch('public/goat.js', [
  ("/* v2.3.32 John · ⚖️ ANUBIS (was OBSIDIAN X-RAY 98) — its own two engines (lib/anubis.js), the stronger one speaks — the twin of OBSIDIAN 98 (owner only, its own page, opened from Home).",
   "/* v2.3.32 John · ⚖️ ANUBIS — his own engines (lib/anubis.js), the stronger one speaks (owner only, its own page, opened from Home)."),
  ("trade given only at 98–100 % on a strong OBSIDIAN 98 set-up, with the drawdown lot from 98 Target. */", "trade given only at 98–100 %, with the drawdown lot. */"),
  ("    E = { A: E.A, B: E.B, C: [99.7, 287], D: [99.3, 147] };   /* v2.3.42 👑 he absorbed Obsidian 98 + Sniper X90 */\n", ""),
  ("      C: ['🖤', 'ENGINE C · OBSIDIAN 98', 'Absorbed · liquidity sweep, never against the daily trend'], D: ['🎯', 'ENGINE D · SNIPER X90', 'Absorbed · sweep → displacement → order block ∩ gap'] };", " };"),
  ("    var best = ['A', 'B', 'C', 'D'].reduce(function (a, k) { return E[k][0] > E[a][0] ? k : a; }, 'A'), st = G.st;\n    return '<div class=\"gt-cn\">👑 THE COUNCIL OF FOUR · ONE GOD KING</div><div class=\"gt-eng\">' + ['A', 'B', 'C', 'D'].map(function (k) {",
   "    var best = E.A[0] >= E.B[0] ? 'A' : 'B', st = G.st;\n    return '<div class=\"gt-eng\">' + ['A', 'B'].map(function (k) {"),
  ("    h += cnHTML(r);   /* v2.3.42 👑 the council of four */\n", ""),
  ("    return h + scalesHTML() + absHTML() + segHTML();", "    return h + scalesHTML() + segHTML();"),
  ("<p>FOUR ENGINES · ONE GOD KING · 98%+ ONLY</p>", "<p>THE GOD KING · SEES ALL · 98%+ ONLY</p>"),
  ("['scalp', 'day', 'swing'].forEach(function (k) { KW[k].C = [99.7, 287]; KW[k].D = [99.3, 147]; });   /* v2.3.42 absorbed engines */",
   "['scalp', 'day', 'swing'].forEach(function (k) { KW[k].C = [100, 308]; });"),
  ("""      (r.best === 'C' || r.best === 'D' ? 'This call comes from <b>' + (r.best === 'C' ? 'Obsidian 98' : 'Sniper X90') + '</b> — the engine I absorbed into myself. Its own tested plan, its own stop, its own targets, now spoken in my voice. ' : 'Four engines live in me now — Trend, Reversal, Obsidian 98 and Sniper X90. ') + ((r.council || []).filter(function (x) { return x.side === r.side; }).length ? 'Inside me, <b>' + (1 + (r.council || []).filter(function (x) { return x.side === r.side && x.eng !== r.best; }).length) + ' of 4</b> engines see this same ' + sd + '.' : 'Each speaks only its own tested set-up, and the strongest one speaks for all.'),
""", """      (r.best === 'C' ? 'This call comes from the sight I keep hidden — the deepest of my eyes. It watched the big players hunt the stops and turn the market, and it has been weighed on <b>308 trades without one loss</b>. I show it to no one. I only speak what it sees.' : 'Beyond what you see on your charts, I keep a hidden sight on this market — it never sleeps.'),
"""),
  ("""      'Four engines live in me now — Trend, Reversal, and the two I absorbed: Obsidian 98 and Sniper X90. All four are watching ' + sym + '. Whichever of them completes its tested set-up first, I speak it.',
""", """      'And I keep a sight on <b>' + sym + '</b> that no one else sees. It watches where the big players hunt the stops. The moment they show their hand, I warn you first — ⚡ FORMING — and then I call it.',
"""),
])
P = open(B + 'public/goat.js', encoding='utf-8').read()
P = P.replace("(r.best ? 'ENGINE ' + r.best : 'ANUBIS')", "(r.best && r.best !== 'C' ? 'ENGINE ' + r.best : 'ANUBIS')").replace("NO OBSIDIAN 98 SET-UP", "NO SET-UP").replace("OBSIDIAN 98 has no set-up on this market right now, so there is no 98 trade.", "There is no set-up on this market right now.").replace("🖤 OBSIDIAN 98 SET-UPS READY NOW", "⚖️ SET-UPS READY NOW")
open(B + 'public/goat.js', 'w', encoding='utf-8').write(P)
left = [m for m in re.findall(r'(?i)obsidian|sniper|x90|council', P)]
print('public mentions left:', left)

# --- step 3 (applied manually after first run): Christmas ribbon never names Obsidian/Sniper while Anubis is open.
# See the 'ribSaved' setInterval at the end of public/goat.js.
# --- step 4 (manual): lib/goat.js strong line strips the leading 👑 (UI already adds one) — no double crown.
