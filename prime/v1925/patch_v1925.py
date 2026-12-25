#!/usr/bin/env python3
# Prime v1.9.25 — run AFTER: unpack v1923 + v1924/patch_v1924.py
#  (a) synth: Deriv synthetics ON for watch + charts in Prime (signals stay OFF — hard guard on every signal route)
#              + 18 synthetics in Gap Sniper (Deriv candles, watch-only, no FX-measured %, no alerts/tests)
#  (b) board: the single best PRIME X signal per trading day on the owner's Signal board (owner only)
#  (c) desk:  Gap Sniper desk restyle (tidy cards, chart first, news folded)
import os, shutil, sys
R = '/home/user/prime/app/src/'
HERE = os.path.dirname(os.path.abspath(__file__))
def rd(p): return open(R + p, encoding='utf-8').read()
def wr(p, s): open(R + p, 'w', encoding='utf-8').write(s)
def rep(p, old, new, n=1):
    s = rd(p); c = s.count(old)
    if c != n: sys.exit(f'!! {p}: expected {n} got {c} for: {old[:90]!r}')
    wr(p, s.replace(old, new))
step = sys.argv[1:] or ['synth', 'board', 'desk', 'mem']

# ───────────────────────── (a) synthetics
if 'synth' in step:
    # Prime market list: keep the 18 Deriv synthetics (they were removed at start-up)
    rep('lib/markets.js', "const ONLY = new Set([...FX, 'XAUUSD', 'XAGUSD', 'BTCUSD', 'ETHUSD', 'USOIL', 'UKOIL']);",
        "const ONLY = new Set([...FX, 'XAUUSD', 'XAGUSD', 'BTCUSD', 'ETHUSD', 'USOIL', 'UKOIL', ...M.filter(a => a.cls === 'synthetic').map(a => a.sym)]);   // v1.9.25: + 18 Deriv synthetics (watch + charts; signals OFF)")
    # settings v18: synthetics class ON, their signals OFF
    rep('server.js', "F.off.clear(); for (const c of settings.classesOff) F.off.add(c);",
        "if ((settings.v || 1) < 18) {   // v18 (v1.9.25): owner \"I need synthetics added also\" — Deriv synthetics back for watch + charts; signals stay OFF (no tested edge)\n"
        "  settings.classesOff = settings.classesOff.filter(c => c !== 'synthetic'); settings.synthSignals = false; settings.v = 18;\n}\n"
        "F.off.clear(); for (const c of settings.classesOff) F.off.add(c);")
    rep('server.js', "const sigOn = s => !F.off.has(s.cls);",
        "const sigOn = s => !F.off.has(s.cls);\nconst RNG = a => a.cls === 'synthetic' && settings.synthSignals !== true;   // v1.9.25 synthetics: watch + charts only — no signal, plan, Plus or history test")
    rep('server.js', "  if (!st.btDone && (syn || !isCross", "  if (!RNG(a) && !st.btDone && (syn || !isCross")
    rep('server.js', "  if (closedScan && barT > st.lastEval && F.isLive(a)", "  if (!RNG(a) && closedScan && barT > st.lastEval && F.isLive(a)")
    rep('server.js', "const nextForm = FR.fvgForming(P, alcHist(st), { news })", "const nextForm = RNG(a) ? null : FR.fvgForming(P, alcHist(st), { news })")
    rep('server.js', "  if (settings.revOn !== false && closedScan && barT > (st.revEval || 0)", "  if (!RNG(a) && settings.revOn !== false && closedScan && barT > (st.revEval || 0)")
    rep('public/app.js', "Deriv synthetics are off for now — flip the switch to bring them back.",
        "🎲 Deriv synthetics are ON for watching and charts. Their signals stay OFF: the tests found no edge on them.")

    # Gap Sniper: Deriv source
    shutil.copy(os.path.join(HERE, 'synth.js'), R + 'lib/gapsniper/synth.js')
    G = 'lib/gapsniper/'
    rep(G + 'live.js', "const https = require('https');", "const https = require('https');\nconst SY = require('./synth');   // v1.9.25 🎲 18 Deriv synthetics (watch-only)")
    rep(G + 'live.js', "'NZDCHF','CADCHF','XAUUSD','XAGUSD'];", "'NZDCHF','CADCHF','XAUUSD','XAGUSD', ...Object.keys(SY.SYN)];")
    rep(G + 'live.js', "const NAME = { XAUUSD: 'Gold', XAGUSD: 'Silver' };", "const NAME = { XAUUSD: 'Gold', XAGUSD: 'Silver', ...SY.NAME };")
    rep(G + 'live.js', "const dpOf = s => /XAU/", "const dpOf = s => SY.SYN[s] ? SY.DP[s] : /XAU/")
    rep(G + 'live.js', "const COUNT = { M15: 1000, H1: 700, H4: 600, D: 450 };", "const COUNT = { M15: 1000, H1: 700, H4: 600, D: 450 }, cnt = (s, g) => SY.SYN[s] ? SY.COUNT[g] : COUNT[g];")
    rep(G + 'live.js', "async function candles(s, g, count) {\n", "async function candles(s, g, count) {\n  if (SY.SYN[s]) return SY.candles(s, g, count);   /* v1.9.25 Deriv */\n")
    rep(G + 'live.js', "merge(M[s][g], r.done, COUNT[g]);", "merge(M[s][g], r.done, cnt(s, g));")
    rep(G + 'live.js', "await refresh(s, g, COUNT[g]);", "await refresh(s, g, cnt(s, g));")
    rep(G + 'live.js', "    const p = await get(`/v3/accounts/${account}/pricing?instruments=${SYMS.map(inst).join('%2C')}`);",
        "    for (const s of SYMS) if (SY.SYN[s]) { const f = M[s].form.M15; if (f) { M[s].spread = f.c * SY.SPREAD; M[s].bid = f.c - M[s].spread / 2; M[s].ask = f.c + M[s].spread / 2; M[s].ptime = f.t; } }   /* v1.9.25 synthetics: fixed cost */\n"
        "    const p = await get(`/v3/accounts/${account}/pricing?instruments=${SYMS.filter(s => !SY.SYN[s]).map(inst).join('%2C')}`);")
    rep(G + 'live.js', "function stop() { run++; ready = false;", "function stop() { run++; ready = false; SY.close();")
    rep(G + 'live.js', "module.exports = { SYMS, NAME, dpOf, M,", "module.exports = { SYMS, NAME, dpOf, M, SYN: SY.SYN,")
    # analyse: no fake-candle filter / FX-measured % on synthetics
    rep(G + 'analyse.js', "const FK = require('./fake');", "const FK = require('./fake'), SY = require('./synth');")
    rep(G + 'analyse.js', "const FKM = FK.scan(G.b, G.atr, L.G, cal, G.dur);", "const FKM = SY.SYN[sym] ? new Map() : FK.scan(G.b, G.atr, L.G, cal, G.dur);")
    rep(G + 'analyse.js', "  return { lane: L.key, tf: G.tf, btf: P.B.tf, etf: E.tf, gaps, setups, forming, proj, fakeC, cpats, cpLast, cpForm, cstats: CS ? CS.tf[L.G] : null, cbase: CS ? CS.base[L.G] : null, future, bars, trendB: GE.trendAt(P.B, nowT), trendG: GE.trendAt(G, nowT), cost: cp, nowT };",
        "  const out = { lane: L.key, tf: G.tf, btf: P.B.tf, etf: E.tf, gaps, setups, forming, proj, fakeC, cpats, cpLast, cpForm, cstats: CS ? CS.tf[L.G] : null, cbase: CS ? CS.base[L.G] : null, future, bars, trendB: GE.trendAt(P.B, nowT), trendG: GE.trendAt(G, nowT), cost: cp, nowT };\n"
        "  if (SY.SYN[sym]) { out.syn = true; out.proj = null; out.cstats = null; out.cbase = null; if (out.forming) out.forming = { ...out.forming, survive: null }; out.future = { ...out.future, levels: [], band: null }; }   // v1.9.25 the % tables were measured on FX / metals, not synthetics\n"
        "  return out;")
    # core: synthetics never alert, never count in results / tests, no FX news
    rep(G + 'core.js', "  function soonOf(s) { try {", "  function soonOf(s) { if (LIVE.SYN[s]) return null; try {")
    rep(G + 'core.js', "  function newsOf(s) { try {", "  function newsOf(s) { if (LIVE.SYN[s]) return null; try {")
    rep(G + 'core.js', "      const lname = AN.LANES[ln].name;\n      for (const z of v.gaps) {\n        const prev = seen[z.id]; if (prev === z.st) continue; seen[z.id] = z.st; if (first) continue;",
        "      const lname = AN.LANES[ln].name, syn = !!LIVE.SYN[s];   /* v1.9.25 synthetics: feed only (no alerts, no results) */\n      for (const z of v.gaps) {\n        const prev = seen[z.id]; if (prev === z.st) continue; seen[z.id] = z.st; if (first) continue;\n        if (syn && !(z.st === 'fresh' || z.st === 'touched' || z.st === 'invalid')) continue;")
    rep(G + 'core.js', "      if (v.forming) {\n        const f = v.forming,", "      if (v.forming && !syn) {\n        const f = v.forming,")
    rep(G + 'core.js', "TEST.scan(LIVE.M, LIVE.SYMS, LIVE.dpOf)", "TEST.scan(LIVE.M, LIVE.SYMS.filter(s => !LIVE.SYN[s]), LIVE.dpOf)")
    rep(G + 'core.js', "out.push({ s, name: LIVE.NAME[s] || s.slice(0, 3) + '/' + s.slice(3), dp: LIVE.dpOf(s),", "out.push({ s, syn: !!LIVE.SYN[s], name: LIVE.NAME[s] || s.slice(0, 3) + '/' + s.slice(3), dp: LIVE.dpOf(s),")
    print('ok synth')

# ───────────────────────── (b) PRIME X → main Signal board (1 per trading day, owner only)
if 'board' in step:
    rep('server.js', "riskUSD: Math.round(riskUSD * 100) / 100 }; } }); EDGE.start();",
        "riskUSD: Math.round(riskUSD * 100) / 100 }; } }); EDGE.start();\n"
        "// v1.9.25 💠 → Signal board (owner: \"send one signal per day from my edge to signal board on prime · mine\"): the single best PRIME X signal per\n"
        "// trading day (NY 17:00 → 17:00, the Daily candle). Order: 🧲 Lone Gap ⭐ STRONG → Lone Gap → the best 💎 Plus (highest quality). Daily Fade is never\n"
        "// picked (≈0R in the test). Picked 40 min into the day (after the Daily scan) or later when the first one opens; once picked it is never swapped. OWNER ONLY.\n"
        "const EB = load('edge-board.json', { picks: [] }); if (!Array.isArray(EB.picks)) EB.picks = [];\n"
        "const ebFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }), tday = t => ebFmt.format(new Date(t + 7 * 3600e3));\n"
        "function edgeBoard() { try {\n"
        "  const now = Date.now(), day = tday(now); if (EB.picks.some(p => p.day === day) || tday(now - 40 * 60e3) !== day) return;\n"
        "  const C = [];\n"
        "  for (const t of EDGE._st.trades) if (t.type === 'LONE' && t.st === 'open' && tday(t.fillT || t.t) === day) C.push({ src: 'LONE', id: t.id, sym: t.sym, d: t.d, t: t.fillT || t.t, entry: t.entry, sl: t.sl, tp: t.t1 || null, edge: t.edge || null, strong: !!t.strong, lots: t.lots, rank: t.strong ? 3 : 2, q: null });\n"
        "  for (const x of PLUS._st.list || []) if (x.status === 'OPEN' && tday(x.t) === day && now - x.t < 3 * 3600e3) C.push({ src: 'PLUS', id: x.id, sym: x.sym, d: x.d, t: x.t, entry: x.entry, sl: x.sl, tp: x.tp, lots: x.lots, rank: 1, q: x.pq != null ? x.pq : x.q != null ? x.q : null, fam: x.fam || null });\n"
        "  C.sort((a, b) => (b.rank - a.rank) || ((b.q || 0) - (a.q || 0)) || (a.t - b.t)); const p = C[0]; if (!p) return;\n"
        "  const pick = { day, at: now, dp: (BY[p.sym] || {}).dp || 5, ...p }; delete pick.rank; EB.picks.push(pick); if (EB.picks.length > 60) EB.picks.splice(0, EB.picks.length - 60); save('edge-board.json', EB);\n"
        "  say('SYS', `💠 PRIME X best of the day → Signal board (owner): ${p.sym} ${p.d > 0 ? 'BUY' : 'SELL'} · ${p.src === 'LONE' ? 'Lone Gap' + (p.strong ? ' ⭐' : '') : 'Plus'}`, p.sym, 'ok');\n"
        "  Push.sendOwner({ id: 'eb-' + day, title: `💠 TODAY'S BEST · ${p.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${p.sym} · ${p.src === 'LONE' ? '🧲 Lone Gap' + (p.strong ? ' ⭐' : '') : '💎 Plus'}`, body: `Entry ${p.entry} · ⛔ SL ${p.sl}${p.tp ? ' · 🎯 ' + (p.src === 'LONE' ? 'T1 ' : 'TP ') + p.tp : ''}${p.lots ? ' · ' + p.lots + ' lots' : ''}. On your Signal board (only you see it). Watch-only · no auto-trade.`, tag: 'diamond_shape_with_a_dot_inside', p: 4 }, owner.endpoints || [], owner.topic).catch(() => {});\n"
        "} catch (e) { console.error('edge board', e.message); } }\n"
        "function ebPayload() { const day = tday(Date.now()); return { day, picks: EB.picks.slice(-15).reverse().map(p => { let st = 'open', r = null;\n"
        "  if (p.src === 'LONE') { const t = EDGE._st.trades.find(x => x.id === p.id); if (t) { st = t.st; r = t.r != null ? t.r : null; } }\n"
        "  else { const x = (PLUS._st.list || []).find(y => y.id === p.id); if (x) { st = x.status === 'OPEN' ? 'open' : x.status === 'TP' ? 'win' : x.status === 'SL' ? 'loss' : 'time'; r = x.r != null ? x.r : null; } }\n"
        "  return { ...p, st, r, now: priceOf(p.sym) }; }) }; }\n"
        "setTimeout(edgeBoard, 100e3).unref?.(); setInterval(edgeBoard, 5 * 60e3).unref?.();")
    rep('server.js', "    if (url.pathname === '/api/edge') return",
        "    if (url.pathname === '/api/edge-board') return req.who === 'owner' ? send(res, 200, ebPayload()) : send(res, 403, { error: 'Owner only' });   // v1.9.25\n    if (url.pathname === '/api/edge') return")
    # Home (Signal board): owner-only box above "All signals"
    rep('public/app.js', "    if (!force && sig === hmSig && el.firstChild) return; hmSig = sig;\n    const run = all.filter(isOpen).length,",
        "    const ebH = ebHtml(), sig2 = sig + '|' + ebH.length + (EBD ? EBD.picks.map(p => p.id + p.st + p.r).join() : '');\n"
        "    if (!force && sig2 === hmSig && el.firstChild) return; hmSig = sig2;\n    const run = all.filter(isOpen).length,")
    rep('public/app.js', "      <div class=\"tx-box\" style=\"padding:0;margin-top:12px\">\n        <div class=\"tx-list-h\"><div class=\"tx-ic\"><i></i></div><div style=\"flex:1;min-width:0\"><div style=\"display:flex;align-items:center;gap:8px\"><span class=\"tx-h2\">All signals</span>",
        "      ${ebH}<div class=\"tx-box\" style=\"padding:0;margin-top:12px\">\n        <div class=\"tx-list-h\"><div class=\"tx-ic\"><i></i></div><div style=\"flex:1;min-width:0\"><div style=\"display:flex;align-items:center;gap:8px\"><span class=\"tx-h2\">All signals</span>")
    rep('public/app.js', "    el.querySelectorAll('.tx-sc').forEach(c => (c.onclick = () => openSig(c.dataset.id)));\n    const mb = el.querySelector('#txHmMore');",
        "    el.querySelectorAll('.tx-sc:not(.eb)').forEach(c => (c.onclick = () => openSig(c.dataset.id)));\n    el.querySelectorAll('.tx-sc.eb').forEach(c => (c.onclick = () => setTab('edge')));\n    const mb = el.querySelector('#txHmMore');")
    rep('public/app.js', "  function renderHome(force) {\n",
        "  /* v1.9.25 💠 PRIME X → Signal board: the best PRIME X signal of each trading day — OWNER ONLY (server refuses everyone else) */\n"
        "  let EBD = null, ebAt = 0;\n"
        "  function ebLoad() { if (!(ME && ME.owner) || Date.now() - ebAt < 60e3) return; ebAt = Date.now();\n"
        "    fetch('/api/edge-board', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (!j) return; const ch = JSON.stringify(j) !== JSON.stringify(EBD); EBD = j; if (ch && tab === 'home') renderHome(true); }).catch(() => {}); }\n"
        "  function ebCard(p, today) { const buy = p.d > 0, k = p.st === 'open' ? ' live' : p.st === 'loss' ? ' stopped' : ' done', R = p.r != null ? (p.r > 0 ? '+' : '') + p.r + 'R' : '';\n"
        "    const st = p.st === 'open' ? { i: '🟢', t: 'Running', c: 'c' } : p.st === 'win' ? { i: '✅', t: 'TP hit · ' + R, c: 'g' } : p.st === 'loss' ? { i: '❌', t: 'Stop loss · ' + R, c: 'r' } : { i: '⏱', t: 'Closed · ' + (R || '0R'), c: p.r > 0 ? 'g' : p.r < 0 ? 'r' : 'a' };\n"
        "    return `<div class=\"tx-sc eb ${buy ? 'buy' : 'sell'}${k}\" role=\"button\" style=\"${today ? 'box-shadow:inset 3px 0 0 #d4af37' : ''}\"><div class=\"tf\"><b>${p.src === 'LONE' ? 'D1' : 'H1'}</b><span class=\"tx-pill ${buy ? 'buy' : ''}\">${buy ? 'BUY' : 'SELL'}</span></div>\n"
        "      <div class=\"mid\"><div class=\"sym\" style=\"white-space:normal\">${esc(p.sym)} · ${p.src === 'LONE' ? 'Lone' + (p.strong ? ' ⭐' : '') : 'Plus'}</div><div class=\"zn\"><small>ENTRY</small>${num(p.entry, p.dp)}</div><div style=\"font-size:11px;color:#a9a9b3;margin-top:2px;line-height:1.35\">⛔ ${num(p.sl, p.dp)}${p.tp ? ` · 🎯 ${p.src === 'LONE' ? 'T1 ' : ''}${num(p.tp, p.dp)}` : ''}${p.lots ? ' · ' + p.lots + ' lots' : ''}</div><div class=\"st ${st.c}\">${st.i} ${esc(st.t)}</div></div>\n"
        "      <div class=\"rt\">${today ? 'today' : esc(p.day.slice(5).replace('-', '/'))}<b>${hmW(p.t)} · ${dmW(p.t)}</b></div></div>`; }\n"
        "  function ebHtml() { ebLoad(); if (!(ME && ME.owner) || !EBD) return ''; const P = EBD.picks || [], td = P.find(p => p.day === EBD.day), old = P.filter(p => p !== td).slice(0, 4);\n"
        "    const done = P.filter(p => p.st !== 'open' && p.r != null), tot = done.reduce((s, p) => s + p.r, 0);\n"
        "    return `<div class=\"tx-box\" style=\"padding:0;margin-top:12px;border-color:#5a4a17\"><div class=\"tx-list-h\"><div style=\"font-size:20px;line-height:1\">💠</div><div style=\"flex:1;min-width:0\"><div style=\"display:flex;align-items:center;gap:8px\"><span class=\"tx-h2\">PRIME X · today's best</span><span class=\"tx-cnt\" style=\"background:#2a2410;color:#f3d77a\">👑 only you</span></div>\n"
        "      <div class=\"tx-sub\" style=\"margin-top:4px\">1 signal per trading day from your edge: 🧲 Lone Gap ⭐ first, then Lone Gap, then the best 💎 Plus. Daily Fade is never picked.${done.length ? ` · last ${done.length}: <b style=\"color:${tot >= 0 ? '#30d158' : '#ff6b6d'}\">${tot >= 0 ? '+' : ''}${tot.toFixed(1)}R</b>` : ''}</div></div></div>\n"
        "      ${td ? ebCard(td, true) : `<div class=\"tx-empty\" style=\"padding:14px\">⏳ No PRIME X pick yet today.<small>It appears here when the first qualifying signal opens (checked from about 40 min after the New York close: ~23:40 WAT in winter, ~22:40 WAT in summer). Some days have none — never forced.</small></div>`}\n"
        "      ${old.length ? `<div class=\"tx-full-h\" style=\"margin:10px 14px 2px\">EARLIER PICKS</div>${old.map(p => ebCard(p, false)).join('')}` : ''}</div>`; }\n"
        "  function renderHome(force) {\n")
    print('ok board')

# ───────────────────────── (c) Gap Sniper desk restyle (owner: "make sniper desk look stylish, it is so unorganized and rough")
if 'desk' in step:
    import re
    D = 'public/gs/'
    CSS = """
/* v1.9.25 desk restyle · Traxa gold */
.top{padding:8px 12px}.logo{width:30px;height:30px}.brand b{font-size:14px;letter-spacing:2.5px}
.card{background:linear-gradient(180deg,#0f0f12,#0a0a0c);border-color:#1f1f25;border-radius:16px}
.card h3{display:flex;align-items:center;gap:8px;font-size:12px;letter-spacing:1.4px;padding-bottom:8px;margin:0 0 10px;border-bottom:1px solid #1d1d22}
.card h3::before{content:"";width:3px;height:14px;border-radius:2px;background:linear-gradient(180deg,var(--gold2),var(--gold));flex:none}
.kbar{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.kb{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 2px;text-align:center}.kb b{display:block;font-size:18px;color:var(--gold2);font-variant-numeric:tabular-nums;line-height:1.2}.kb span{font-size:10px;color:var(--mut);white-space:nowrap}.kb.on{border-color:var(--gold);background:#17140a}
.nwbar{background:var(--card);border:1px solid #2e2608;border-radius:12px;padding:0 10px;margin-bottom:10px}.nwbar summary{display:flex;gap:8px;align-items:center;padding:9px 0;cursor:pointer;list-style:none;font-size:12.5px}.nwbar summary::-webkit-details-marker{display:none}.nwh{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nwa{color:var(--mut);font-size:11px;flex:none}.nwbar[open] summary{border-bottom:1px solid var(--line)}
.leg{margin:0 2px 10px;font-size:12px;color:var(--mut)}.leg summary{cursor:pointer;color:var(--gold2);list-style:none}.leg summary::-webkit-details-marker{display:none}.leg>div{margin-top:6px;line-height:1.45;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 10px}
.lh{display:flex;justify-content:space-between;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--gold);margin:4px 2px 8px}.lh .mut{text-transform:none;letter-spacing:0}
.grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.mk{padding:10px 10px 9px;border-radius:14px;background:linear-gradient(180deg,#111114,#0a0a0c);display:flex;flex-direction:column;min-height:112px}
.mk.hot{border-color:#5a4a17}.mk.set{box-shadow:inset 0 2px 0 var(--gold)}
.mk .mh{display:flex;justify-content:space-between;align-items:center;gap:6px}.mk .s{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mk .tr{font-size:11px;flex:none}
.mk .n{margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mk .px{font-size:16px;margin-top:5px}.mk .chg{font-size:11px;margin-left:2px}
.mk .bds{margin-top:auto;padding-top:6px;display:flex;flex-wrap:wrap;gap:4px}.mk .bd{margin:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;padding:2px 6px}
.mk .cnw{font-size:10px;color:#facc15;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mk .reach{font-size:10px;margin-top:6px;display:flex;justify-content:space-between;gap:4px;border-top:1px solid #1a1a1f;padding-top:5px}
.chartc{padding:10px}.chartc canvas{border-radius:10px}.ckey{margin-top:6px}.ckey summary{font-size:12px;color:var(--gold2);cursor:pointer}
details.fold>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:var(--gold);font-weight:700}details.fold>summary::-webkit-details-marker{display:none}details.fold>summary::after{content:"▸";margin-left:auto;color:var(--mut)}details.fold[open]>summary::after{content:"▾"}details.fold>summary .mut{text-transform:none;letter-spacing:0;font-weight:400}
details.fold[open]>summary{margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #1d1d22}
.synn{border-color:#3b2a66!important;background:#0c0916!important}
.tpill{display:inline-block;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:7px;background:var(--card2);margin-top:2px}
"""
    rep(D + 'index.html', "</style></head>", CSS + "</style></head>")
    rep(D + 'index.html', 'src="app.js?v=1915"', 'src="app.js?v=1925"')
    rep(D + 'index.html', "Sentinel FX Prime · advanced · HTF FVG + iFVG", "Sentinel FX Prime · FX · metals · synthetics")
    s = rd(D + 'app.js')
    a, b = s.index('function markets() {'), s.index('function future() {')
    NEW = r'''function markets() {
  const L = OV.list.map(x => ({ ...x, v: x.lanes[lane] })).filter(x => x.v);   /* v1.9.25 tidy desk: counters, groups, compact 2-column cards */
  const isT = x => !!(OV.tests && OV.tests.some(t => t.sym === x.s && t.st === 'open'));
  const F = { all: () => true, setup: x => !!x.v.setup, form: x => !!x.v.forming, touch: x => !!x.v.touched, proj: x => !!x.v.proj, test: isT };
  const G = { all: () => true, fx: x => !x.syn && !/XA/.test(x.s), metal: x => /XA/.test(x.s), syn: x => !!x.syn };
  if (!F[filt]) filt = 'all'; if (!G[grp]) grp = 'all';
  const inG = L.filter(G[grp]), list = inG.filter(F[filt]), cnt = k => inG.filter(F[k]).length, nSyn = L.filter(x => x.syn).length;
  list.sort((a, b) => (!!b.v.setup - !!a.v.setup) || (!!b.v.forming - !!a.v.forming) || (!!b.v.proj - !!a.v.proj) || (b.v.touched - a.v.touched) || a.s.localeCompare(b.s));
  const hz = HZ[lane][1], KP = [['setup', '🎯', 'Setups'], ['form', '⚡', 'Forming'], ['touch', '◎', 'At a gap'], ['proj', '🔭', 'Gap coming']];
  const GN = { all: 'All markets', fx: 'Forex', metal: 'Gold & Silver', syn: 'Synthetics' }, FN = { all: '', setup: ' · setups', form: ' · forming', touch: ' · at a gap', proj: ' · gap coming', test: ' · owner TEST' };
  return laneSeg() + `<div class="kbar">${KP.map(([k, i, n]) => `<button class="kb ${filt === k ? 'on' : ''}" data-f="${filt === k ? 'all' : k}"><b>${cnt(k)}</b><span>${i} ${n}</span></button>`).join('')}</div>
   <div class="chips">${[['all', 'All ' + L.length], ['fx', '💱 Forex'], ['metal', '🥇 Gold & Silver'], ...(nSyn ? [['syn', '🎲 Synthetics ' + nSyn]] : [])].map(([k, n]) => `<button class="chip ${grp === k ? 'on' : ''}" data-g="${k}">${n}</button>`).join('')}${OV.owner ? `<button class="chip ${filt === 'test' ? 'on' : ''}" data-f="${filt === 'test' ? 'all' : 'test'}">🧪 TEST ${cnt('test')}</button>` : ''}</div>
   ${newsStrip()}
   <details class="leg"><summary>ⓘ How to read the cards</summary><div>Only <b>🎯 SELL</b> / <b>🎯 BUY</b> is a setup (entry, SL, TP — watch-only). <b class="dn">SELL zone ▼</b> / <b class="up">BUY zone ▲</b> = not yet: wait for price to come back and confirm. ▲ / ▼ at the bottom = nearest level and the chance price touches it in ${hz} (from FX & metals data; not shown on 🎲 synthetics). Tap a card for the full plan and chart.</div></details>
   ${grp === 'syn' ? '<div class="card synn sm">🎲 <b>Deriv synthetics · watch-only.</b> Gaps, chart, agents and ghost candles work the same. The % numbers were measured on FX & metals, so they are hidden here, and synthetics never send alerts. Tested on Deriv history: the PRIME X rules lose on synthetics.</div>' : ''}
   <div class="lh"><span>${GN[grp]}${FN[filt]} · ${list.length}</span><span class="mut">setups first</span></div>` +
    (list.length ? `<div class="grid">${list.map(x => card(x, hz)).join('')}</div>` : `<div class="empty">Nothing here right now.</div>`);
}
function card(x, hz) {
  const v = x.v, b = [];
  if (v.setup) b.push(`<span class="bd ${v.setup.d > 0 ? 'buy' : 'sell'}">🎯 ${v.setup.d > 0 ? 'BUY' : 'SELL'} · ${v.setup.grade}</span>`);
  if (v.forming) b.push(`<span class="bd form">⚡ ${v.forming.d > 0 ? '<b class="up">BUY</b> zone ▲' : '<b class="dn">SELL</b> zone ▼'}${v.forming.survive != null ? ' · ' + v.forming.survive + '%' : ''}</span>`);
  const tst = OV && OV.tests ? OV.tests.filter(t => t.sym === x.s && t.st === 'open') : []; if (tst.length) b.push(`<span class="bd tst">🧪 ${tst.map(t => (t.d > 0 ? 'LONG' : 'SHORT')).join(' · ')}</span>`);
  if (v.proj) b.push(`<span class="bd pj">🔭 ${v.proj.d > 0 ? '▲' : '▼'} gap · ${v.proj.p}%</span>`);
  if (v.gaps) b.push(`<span class="bd g">${[v.bull ? v.bull + ' buy' : '', v.bear ? v.bear + ' sell' : ''].filter(Boolean).join(' · ')} zone${v.gaps > 1 ? 's' : ''}${v.best ? ' · ' + v.best : ''}</span>`);
  if (v.cp && v.cp.length) b.push(`<span class="bd cp">🕯 ${esc(v.cp[0][0])} ${v.cp[0][1] > 0 ? '▲' : '▼'}</span>`);
  let nw = ''; if (x.nw) { const mn = Math.round((x.nw.t - Date.now()) / 60e3); nw = `<div class="cnw">${mn > 0 ? `📰 ${esc(x.nw.c)} ${esc(x.nw.title)} in ${mn >= 60 ? Math.floor(mn / 60) + 'h ' + (mn % 60) + 'm' : mn + 'm'}` : `🔴 ${esc(x.nw.c)} ${esc(x.nw.title)} LIVE`}</div>`; }
  const r = x.syn ? '' : [v.up ? `<span class="up">▲ ${fx(v.up.p, x.dp)} <b>${v.up.p2}%</b></span>` : '', v.dn ? `<span class="dn">▼ ${fx(v.dn.p, x.dp)} <b>${v.dn.p2}%</b></span>` : ''].filter(Boolean).join('');
  const more = b.length - 3;
  return `<button class="mk ${v.setup ? 'hot set' : v.forming ? 'hot' : ''}${x.syn ? ' syn' : ''}" data-s="${esc(x.s)}"><div class="mh"><span class="s">${esc(x.s)}</span><span class="tr ${v.trend > 0 ? 'up' : v.trend < 0 ? 'dn' : 'mut'}">${v.trend > 0 ? '▲ up' : v.trend < 0 ? '▼ down' : '• flat'}</span></div>
   <div class="n">${x.syn ? '🎲 ' : ''}${esc(x.name)}</div><div class="px tab">${fx(x.px, x.dp)}<span class="chg ${x.chg >= 0 ? 'up' : 'dn'}">${x.chg >= 0 ? '+' : ''}${x.chg}%</span></div>${nw}
   <div class="bds">${b.slice(0, 3).join('')}${more > 0 ? `<span class="bd g">+${more}</span>` : ''}</div>${r ? `<div class="reach">${r}</div>` : ''}</button>`;
}
'''
    s = s[:a] + NEW + s[b:]
    wr(D + 'app.js', s)
    rep(D + 'app.js', "let tab = 'markets', lane = LS('lane') || 'INTRADAY', filt = 'all',", "let grp = LS('grp') || 'all', OPEN = {}; let tab = 'markets', lane = LS('lane') || 'INTRADAY', filt = 'all',")
    rep(D + 'app.js', "  m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filt = b.dataset.f; render(); });",
        "  m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filt = b.dataset.f; render(); });\n  m.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { grp = b.dataset.g; LS('grp', grp); render(); });")
    rep(D + 'app.js', "Loading ${T} markets × 4 timeframes from OANDA", "Loading ${T} markets × 4 timeframes from OANDA + Deriv")
    rep(D + 'app.js', "Gap Sniper loads 30 markets on 4 timeframes.", "Gap Sniper loads ${OV.list.length} markets on 4 timeframes.")
    # news strip → one tidy line (tap for more)
    a = s = None
    s = rd(D + 'app.js'); a = s.index('function newsStrip() {'); b = s.index('function newsHtml(d) {')
    s = s[:a] + r'''function newsStrip() { const L = (OV && OV.news) || []; if (!L.length) return '';   /* v1.9.25 one line, tap for more */
  const row = it => `<div class="nwr">${nLink(it)}<div class="mut sm">${esc(it.src)} · ${agoS(it.t)} ago</div></div>`;
  return `<details class="nwbar"><summary><span>📰</span><span class="nwh">${esc(L[0].title)}</span><span class="nwa">${agoS(L[0].t)} · ${L.length} ▸</span></summary>${L.slice(0, 10).map(row).join('')}</details>`; }
''' + s[b:]
    wr(D + 'app.js', s)
    rep(D + 'app.js', "${x.brk ? '<b class=\"dn\">🔴 BREAKING</b> ' : ''}", "${x.brk && Date.now() - x.t < 20 * 60e3 ? '<b class=\"dn\">🔴 NEW</b> ' : ''}")
    # sheet: Future Map hidden on synthetics (its % are from FX / metals)
    # v1.9.25: on synthetics hide the FX/metal test numbers (ghost-candle test, fake-candle research) — Deriv has no volume/spread
    rep(D + 'app.js', '<div class="note">Tested honestly on ${N.test.n} (H1, H4, Daily)', '${d.syn ? `<div class="note">Ghost candles were tested on forex and metals, not on synthetics: treat them as a rough size guide only. <b>They show SIZE, not direction.</b></div>` : `<div class="note">Tested honestly on ${N.test.n} (H1, H4, Daily)')
    rep(D + 'app.js', 'Use this to plan stops and targets, not as a buy/sell signal.</div></div>`; }', 'Use this to plan stops and targets, not as a buy/sell signal.</div>`}</div>`; }')
    rep(D + 'app.js', 'function fakeHtml(d) { const L', "function fakeHtml(d) { if (d.syn) return '';   /* v1.9.25 synthetics: no volume/spread data, so no fake-candle filter */ const L")
    rep(D + 'app.js', "   <div class=\"card\"><h3>🔮 Future Map</h3>\n    <div class=\"kpis\">", "   ${d.syn ? '' : `<div class=\"card\"><h3>🔮 Future Map</h3>\n    <div class=\"kpis\">")
    rep(D + 'app.js', "This is distance, not direction.</div></div>\n   <div class=\"card\"><h3>Gaps", "This is distance, not direction.</div></div>`}\n   <div class=\"card\"><h3>Gaps")
    rep(D + 'app.js', "  <div style=\"padding:12px;max-width:900px;margin:0 auto\">${laneSeg()}", "  <div class=\"shb\" style=\"padding:12px;max-width:900px;margin:0 auto\">${laneSeg()}")
    rep(D + 'app.js', "sh.querySelector('.back').onclick = () => history.back(); bindLane(sh); sh.scrollTop = y; chart(d); chartBind();",
        "sh.querySelector('.back').onclick = () => history.back(); bindLane(sh); try { tidySheet(sh, d); } catch (e) { console.warn('tidy', e); } sh.scrollTop = y; chart(d); chartBind();")
    rep(D + 'app.js', "// v1.9.19 📍 where is price right now vs every live gap", r'''// v1.9.25 tidy sheet: where price is → chart → forming → gaps → next candle → Future Map → extras → news + events folded
function tidySheet(sh, d) {
  const B = sh.querySelector('.shb'); if (!B) return; const K = [...B.children], seg = K[0];
  const h3 = el => ((el.querySelector && el.querySelector('h3')) || {}).textContent || '';
  const has = (el, c) => el.classList && el.classList.contains(c);
  const zb = B.querySelector('.zbar'), cv = B.querySelector('#cv'), i = K.indexOf(zb), hint = K[i + 2], key = K[i + 3];
  const ch = document.createElement('div'); ch.className = 'card chartc'; ch.innerHTML = `<h3>📈 ${esc(d.tf)} chart · ${esc(d.s)}</h3>`;
  ch.append(zb, cv); if (hint) ch.append(hint);
  if (key) { const k = document.createElement('details'); k.className = 'ckey'; k.innerHTML = '<summary>Chart key</summary>'; key.style.margin = '6px 0 0'; k.append(key); ch.append(k); }
  const rest = K.filter(el => el !== seg && el !== zb && el !== cv && el !== hint && el !== key);
  const take = f => { const j = rest.findIndex(f); return j < 0 ? null : rest.splice(j, 1)[0]; };
  const where = take(el => has(el, 'wherec')), peek = take(el => /early peek/i.test(h3(el))), gaps = take(el => /^gaps/i.test(h3(el).trim())), next = take(el => has(el, 'nextc')), fut = take(el => /future map/i.test(h3(el)));
  const proj = take(el => has(el, 'pjc')), cp = take(el => has(el, 'cpcard')), fake = take(el => /fake/i.test(h3(el))), tst = take(el => has(el, 'tstc')), news = take(el => has(el, 'nwcard')), feed = take(el => !!(el.querySelector && el.querySelector('.fe')) && !h3(el));
  const fold = (el, id, title) => { if (!el) return null; const f = document.createElement('details'); f.className = el.className + ' fold'; f.style.cssText = el.style.cssText; const h = el.querySelector('h3'); if (h) h.remove();
    f.innerHTML = `<summary>${title}</summary>`; while (el.firstChild) f.append(el.firstChild); if (OPEN[id]) f.open = true; f.ontoggle = () => { OPEN[id] = f.open; }; return f; };
  let warn = null; if (news) { const w = news.querySelector('.warnbx'); if (w) { warn = w; w.remove(); } }
  const nN = news ? news.querySelectorAll('.nwr').length : 0;
  let syn = null; if (d.syn) { syn = document.createElement('div'); syn.className = 'card synn sm'; syn.innerHTML = '🎲 <b>Deriv synthetic · watch-only.</b> Gaps, chart, agents and ghost candles work the same. The % numbers (Future Map, stays %, forecasts, pattern stats) were measured on FX & metals, so they are hidden here. No alerts for synthetics.'; }
  const order = [seg, warn, syn, where, ch, peek, gaps, next, fut, proj, cp, fake, tst, fold(news, 'news', `📰 News &amp; calendar <span class="mut">· ${nN}</span>`), fold(feed, 'feed', `🕑 Recent events <span class="mut">· ${feed ? feed.querySelectorAll('.fe').length : 0}</span>`), ...rest].filter(Boolean);
  B.textContent = ''; for (const el of order) B.append(el);
}
// v1.9.19 📍 where is price right now vs every live gap''')
    # sheet header: trend pills
    rep(D + 'app.js', "<div style=\"margin-left:auto;text-align:right\" class=\"sm\">${d.btf} trend <b", "<div style=\"margin-left:auto;text-align:right;line-height:1.5\" class=\"sm\">${d.btf} trend <b")
    print('ok desk')

# ───────────────────────── (d) memory (256 MB free server): synthetics must not push Prime + Gap Sniper over the 120 MB heap
if 'mem' in step:
    # Prime: no prepared chart data kept for synthetics — rebuilt only when their chart is opened
    rep('server.js', "  if (st.snap && st.snap.a4.radar < 40) st.revWarn = false;\n}\nlet saveT = null, evals = 0;",
        "  if (st.snap && st.snap.a4.radar < 40) st.revWarn = false;\n  if (RNG(a)) st.P = null;   // v1.9.25 memory: synthetics keep only their snapshot; the chart data is rebuilt on request\n}\nlet saveT = null, evals = 0;")
    rep('server.js', "  const st = S[sym]; if (!st.snap || !st.P) return { sym, pending: true, err: st.err, row: marketRow(a) };\n  const P = st.P, j = P.m5.length - 1;",
        "  const st = S[sym]; let P0 = st.P; if (!P0 && st.snap && RNG(a) && st.m5 && st.h1) { try { P0 = E.prepare(a, withLive(st), st.h1, st.h4, settings); } catch (e) { P0 = null; } }   // v1.9.25\n"
        "  if (!st.snap || !P0) return { sym, pending: true, err: st.err, row: marketRow(a) };\n  const P = P0, j = P.m5.length - 1;")
    # Gap Sniper: the 18 synthetics load ON DEMAND (🎲 tab or a synthetic market opened) and are freed after 30 idle minutes
    G = 'lib/gapsniper/'
    rep(G + 'live.js', "const M = {};   // sym", "const BASE = SYMS.filter(s => !SY.SYN[s]), SYNS = SYMS.filter(s => SY.SYN[s]);   /* v1.9.25 synthetics on demand */\nlet TICK = null, synAt = 0, synReady = false, synLoading = false;\nconst M = {};   // sym")
    rep(G + 'live.js', "  for (let i = 0; i < SYMS.length; i += 5) { if (!alive()) return; await Promise.all(SYMS.slice(i, i + 5).map(one)); await sleep(60); }",
        "  for (let i = 0; i < BASE.length; i += 5) { if (!alive()) return; await Promise.all(BASE.slice(i, i + 5).map(one)); await sleep(60); }")
    rep(G + 'live.js', "async function boot(onTick) {\n", "async function boot(onTick) {\n  TICK = onTick;\n")
    rep(G + 'live.js', "    for (const s of SYMS) { if (!alive()) return; try { await refresh(s, 'M15', 4);", "    for (const s of (synReady ? SYMS : BASE)) { if (!alive()) return; try { await refresh(s, 'M15', 4);")
    rep(G + 'live.js', "    if (n % 2 === 0) await spreads();", "    if (synReady && Date.now() - synAt > 30 * 60e3) synFree();   /* nobody looked at synthetics for 30 min → free them */\n    if (n % 2 === 0) await spreads();")
    rep(G + 'live.js', "function stop() { run++; ready = false; SY.close();", "function synFree() { for (const s of SYNS) M[s] = { M15: [], H1: [], H4: [], D: [], form: {}, spread: 0, upd: 0 }; synReady = false; SY.close(); }\n"
        "async function synLoad() { const me = run; synLoading = true;\n"
        "  try { for (let i = 0; i < SYNS.length; i += 6) { if (run !== me) return; await Promise.all(SYNS.slice(i, i + 6).map(async s => { for (const g of ['D', 'H4', 'H1', 'M15']) for (let a = 0; a < 3 && run === me; a++) { try { await refresh(s, g, cnt(s, g)); break; } catch (e) { lastErr = s + ' ' + g + ': ' + e.message; await sleep(1500); } } })); }\n"
        "    if (run !== me) return; synReady = true; await spreads(); try { TICK && TICK('syn'); } catch (e) { lastErr = 'analyse: ' + e.message; }\n"
        "  } finally { synLoading = false; } }\n"
        "function synTouch() { synAt = Date.now(); if (!_st && ready && !synReady && !synLoading) synLoad(); }\n"
        "function stop() { run++; ready = false; synReady = false; synAt = 0; SY.close();")
    rep(G + 'live.js', "loaded, total: SYMS.length })", "loaded, total: BASE.length, syn: { n: SYNS.length, ready: synReady, loading: synLoading } })")
    rep(G + 'live.js', "module.exports = { SYMS, NAME, dpOf, M, SYN: SY.SYN,", "module.exports = { SYMS, NAME, dpOf, M, SYN: SY.SYN, synTouch,")
    rep(G + 'core.js', "        if (syn && !(z.st === 'fresh'", "        if (synFirst) continue;   /* synthetics just loaded: remember what is there, no flood of old gaps */\n        if (syn && !(z.st === 'fresh'")
    rep(G + 'core.js', "const lname = AN.LANES[ln].name, syn = !!LIVE.SYN[s];", "const lname = AN.LANES[ln].name, syn = !!LIVE.SYN[s], synFirst = syn && !primed[s + '|' + ln]; if (syn) primed[s + '|' + ln] = 1;")
    rep(G + 'core.js', "  const perDay = {};", "  const perDay = {}, primed = {};")
    rep(G + 'core.js', "    if (p === '/gs/api/overview') { touch();", "    if (p === '/gs/api/syn') { touch(); LIVE.synTouch(); return { code: 200, body: { ok: true, ...status() } }; }   // v1.9.25\n    if (p === '/gs/api/overview') { touch(); if (q.get('syn')) LIVE.synTouch();")
    rep(G + 'core.js', "const s = q.get('s'), ln = q.get('lane') || 'INTRADAY'; const v = VIEW[s]", "const s = q.get('s'), ln = q.get('lane') || 'INTRADAY'; if (LIVE.SYN[s]) LIVE.synTouch(); const v = VIEW[s]")
    # desk front end
    D = 'public/gs/'
    rep(D + 'app.js', "OV = await api('/api/overview');", "OV = await api('/api/overview' + (grp === 'syn' ? '?syn=1' : ''));")
    rep(D + 'app.js', "grp = b.dataset.g; LS('grp', grp); render(); });", "grp = b.dataset.g; LS('grp', grp); render(); if (grp === 'syn') load(); });")
    rep(D + 'app.js', "nSyn = L.filter(x => x.syn).length;", "SYS = (OV.st && OV.st.syn) || { n: 0 }, nSyn = SYS.n || 0, synWait = grp === 'syn' && !SYS.ready;\n  if (synWait) { clearTimeout(load.t); load.t = setTimeout(load, 3000); }")
    rep(D + 'app.js', "    (list.length ? `<div class=\"grid\">", "    (synWait ? `<div class=\"card\" style=\"text-align:center;padding:22px 14px\"><div style=\"font-size:26px\">🎲</div><h3 style=\"justify-content:center;border:0;margin:6px 0 2px\">Loading ${nSyn} synthetics</h3><div class=\"sm mut\">From Deriv · about 15 seconds. To save server memory they load only when you open this tab and sleep after 30 idle minutes.</div></div>` : list.length ? `<div class=\"grid\">")
    # Prime: synthetic candles + analysis load ON DEMAND (chart opened) and are freed after 15 idle minutes; live prices always stream (cheap)
    rep('server.js', "const RNG = a => a.cls === 'synthetic' && settings.synthSignals !== true;",
        "const RNG = a => a.cls === 'synthetic' && settings.synthSignals !== true;\nconst synWant = a => !RNG(a) || Date.now() - ((S[a.sym] && S[a.sym].wantAt) || 0) < 15 * 60e3;   // v1.9.25 memory")
    rep('server.js', "      const list = ON().filter(a => scanAll || starred.has(a.sym));\n      await pool(list, 8,", "      const list = ON().filter(a => (scanAll || starred.has(a.sym)) && synWant(a));\n      await pool(list, 8,")
    rep('server.js', "    const st = S[a.sym]; cursor = a.sym;\n    if (!st.m5 || st.err)", "    const st = S[a.sym]; cursor = a.sym;\n    if (!synWant(a)) { if (st.m5) { st.m5 = st.h1 = st.h4 = null; st.snap = st.ov = st.rw = st.rvp = st.form = st.alcForm = st.P = null; } continue; }   // v1.9.25 idle synthetic: free it\n    if (!st.m5 || st.err)")
    rep('server.js', "  const st = S[sym]; let P0 = st.P;", "  const st = S[sym];\n  if (RNG(a)) { st.wantAt = Date.now(); if (!st.snap && !st.lazyBusy) { st.lazyBusy = true; refresh(st, { m5: true, htf: true }).then(() => analyse(st, false)).catch(() => {}).finally(() => { st.lazyBusy = false; }); } }   // v1.9.25 load on demand\n  let P0 = st.P;")
    rep('server.js', "live, ready, arriving: rows.length - ready,", "live, ready, arriving: rows.filter(x => !x.ready && !(x.cls === 'synthetic' && settings.synthSignals !== true)).length,")
    rep('lib/gapsniper/synth.js', "const COUNT = { M15: 600, H1: 500, H4: 450, D: 365 };", "const COUNT = { M15: 400, H1: 400, H4: 360, D: 365 };")
    # Prime BID/ASK tracker candles packed (2 × 2000 per market were ~2/3 of all candle objects)
    shutil.copy(os.path.join(HERE, 'pbar.js'), R + 'lib/pbar.js')
    rep('lib/feeds.js', "const WS = require('./ws');", "const WS = require('./ws'), { pack: PK } = require('./pbar');   // v1.9.25 memory")
    rep('lib/feeds.js', "bars.ba = { bid: side('bid'), ask: side('ask'), at: Date.now() };", "bars.ba = { bid: PK(side('bid')), ask: PK(side('ask')), at: Date.now() };")
    # packed candles (same numbers, ~30% less memory) — output checked identical on all 30 markets × 3 lanes
    shutil.copy(os.path.join(HERE, 'bar.js'), R + 'lib/gapsniper/bar.js')
    rep('lib/gapsniper/live.js', "const SY = require('./synth');", "const SY = require('./synth'), { bar } = require('./bar');")
    rep('lib/gapsniper/live.js', "const b = { t: Date.parse(x.time), o: +x.mid.o, h: +x.mid.h, l: +x.mid.l, c: +x.mid.c, v: x.volume | 0, sp: ba && x.ask ? Math.round(Math.max(x.ask.h - x.bid.h, x.ask.l - x.bid.l) * 1e5) : 0, spc: ba && x.ask ? Math.round((x.ask.c - x.bid.c) * 1e5) : 0 };",
        "const b = bar(Date.parse(x.time), x.mid.o, x.mid.h, x.mid.l, x.mid.c, x.volume | 0, ba && x.ask ? Math.round(Math.max(x.ask.h - x.bid.h, x.ask.l - x.bid.l) * 1e5) : 0, ba && x.ask ? Math.round((x.ask.c - x.bid.c) * 1e5) : 0);")
    rep('lib/gapsniper/synth.js', "const WS = require('../ws');", "const WS = require('../ws'), { bar } = require('./bar');")
    rep('lib/gapsniper/synth.js', "const b = { t: c.epoch * 1000, o: +c.open, h: +c.high, l: +c.low, c: +c.close, v: 0, sp: 0, spc: 0 };", "const b = bar(c.epoch * 1000, c.open, c.high, c.low, c.close, 0, 0, 0);")
    rep('public/sw.js', 'sentinel-fxprime-v1-9-24-forming', 'sentinel-fxprime-v1-9-25-synth')   # phones fetch the new files
    print('ok mem')
