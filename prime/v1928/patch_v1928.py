# Prime v1.9.28 (Nov 14) · owner: "run intensive comprehensive advance everything on the 5 levels if you can create agents in charge of it do it l need an act on it"
#  DEEP TEST (research/levels/RESULTS.md): 19,206 rule versions (12 setup versions × 232 filter combos × TP 1/2/3R × D/H4/H1), rules picked on
#  2009-2018 only, checked on 2019-2026, luck baseline (same search on random trades) and 22 unseen markets.
#  → H1/H4: nothing works. OB / RB / filtered FVG: no edge. ONE survivor: Daily liquidity sweep + shift (OHP/OLP): +0.43R/trade on 2019-26
#    but −0.08R on 22 unseen markets → fragile.
#  1 🤖 KEY LEVEL AGENTS (lib/keyagents.js): 🧱 OB · 🕯 RB · 🕳 FVG agents (watch + report) · 🔺 OHP · 🔻 OLP agents run the sweep + shift rule
#    as an OWNER-ONLY 🧪 LIVE TEST (signals + owner alerts, entry/SL/TP 3R/lots, tracked to the close, NEVER auto-trades, hidden from members)
#    · 🧠 Chief = live record. Live code fires on the same days as the research engine 94% of the time (research/levels/parity.js).
#  2 Key Levels page: agents desk on top; honest table updated with the deep-test verdicts.
# Chain: bash unpack_local.sh builds/v1927.js && python3 v1928/patch_v1928.py
import shutil
R = '/home/user/prime/app/src/'
V = '/home/user/prime/v1928/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p, encoding='utf8').read(); c = s.count(a)
    assert c == n, f'{f}: expected {n} got {c}: {a[:90]}'
    open(p, 'w', encoding='utf8').write(s.replace(a, b))
shutil.copy(V + 'keyagents.js', R + 'lib/keyagents.js')

# honest table → deep-test verdicts
K = 'lib/keylevels.js'
rep(K, "OB: { D: '❌ lost', H4: '❌ lost', H1: '❌ lost', v: 'Order Block lost money on every timeframe in the 17-year test (−0.04R to −0.24R a trade).' },",
       "OB: { D: '❌ no edge', H4: '❌ lost', H1: '❌ lost', v: 'Order Block: no edge on any timeframe after the deep test (19,206 rule versions).' },")
rep(K, "RB: { D: '⚠️ unstable', H4: '❌ lost', H1: '❌ lost', v: 'Rejection Block: H1/H4 lost. Daily made +0.07R but lost in 8 of 18 years.' },",
       "RB: { D: '❌ no edge', H4: '❌ lost', H1: '❌ lost', v: 'Rejection Block: best Daily rule no better than luck; lost on unseen markets.' },")
rep(K, "OHP: { D: '❌ lost', H4: '❌ lost', H1: '❌ lost', v: 'Old high purged (CRT-style): lost on every timeframe.' },",
       "OHP: { D: '🧪 live test', H4: '❌ lost', H1: '❌ lost', v: 'Old high purged: the plain fade loses; sweep + SHIFT + trend + calm on Daily is in an owner live test.' },")
rep(K, "OLP: { D: '❌ lost', H4: '❌ lost', H1: '❌ lost', v: 'Old low purged (CRT-style): lost on every timeframe.' },",
       "OLP: { D: '🧪 live test', H4: '❌ lost', H1: '❌ lost', v: 'Old low purged: the plain fade loses; sweep + SHIFT + trend + calm on Daily is in an owner live test.' },")
rep(K, "FVG: { D: '✅ small edge', H4: '≈ break-even', H1: '❌ lost',", "FVG: { D: '⚠️ tiny edge', H4: '❌ ≈ 0', H1: '❌ lost',")

# server
S = 'server.js'
rep(S, "const KL = require('./lib/keylevels'), KLC = {};",
       """const KL = require('./lib/keylevels'), KLC = {};
// v1.9.28 🤖 KEY LEVEL AGENTS: 5 agents + Chief · OHP/OLP sweep + shift = owner-only 🧪 live test (alerts to the owner, never trades)
const KA = require('./lib/keyagents')({ load, save, oandaCandles: F.oandaCandles, detect: KL.detect, priceOf, log: m => console.log(m),
  emitOwner: x => { try { Push.sendOwner({ edge: true, tag: 'test_tube', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('keyagents emit', e.message); } },
  costOf: sym => { const a = BY[sym]; return a && a.sprPx != null ? a.sprPx * 1.3 : 0; },
  lotsOf: (sym, entry, sl, x) => { const a = BY[sym]; if (!a) return null; const riskUSD = (settings.account || 5000) * (settings.riskPct || 0.25) / 100 * (x || 1), u = usdPerPtLot(a, entry, priceOf), pts = Math.abs(entry - sl) / a.pt;
    return { lots: u > 0 && pts > 0 ? Math.max(0.01, Math.floor(riskUSD / (pts * u) * 100) / 100) : null, riskUSD: Math.round(riskUSD * 100) / 100 }; } }); KA.start();""")
rep(S, "    if (url.pathname === '/api/keys' || url.pathname === '/api/keys/scan') return",
       "    if (url.pathname === '/api/keyagents') return req.who === 'owner' || req.who === 'member' ? send(res, 200, KA.payload(req.who === 'owner')) : send(res, 403, { error: 'Locked', locked: 'keys' });   // v1.9.28\n    if (url.pathname === '/api/keys' || url.pathname === '/api/keys/scan') return")
rep(S, "  if (p.startsWith('/api/keys') && !MB.has(m, 'keys')) {", "  if ((p.startsWith('/api/keys') || p === '/api/keyagents') && !MB.has(m, 'keys')) {")

# sw
rep('public/sw.js', "const CACHE = 'sentinel-fxprime-v1-9-27-keys';", "const CACHE = 'sentinel-fxprime-v1-9-28-agents';")

# app.js · Key Levels page: agents desk
A = 'public/app.js'
rep(A, "        const [a, b] = await Promise.all([fetch('/api/keys?s=' + encodeURIComponent(sym) + '&tf=' + tf, { credentials: 'same-origin', cache: 'no-store' }), fetch('/api/keys/scan?tf=' + tf, { credentials: 'same-origin', cache: 'no-store' })]);\n        if (a.ok) K = await a.json(); if (b.ok) SC = await b.json(); render();",
       "        const [a, b, c] = await Promise.all([fetch('/api/keys?s=' + encodeURIComponent(sym) + '&tf=' + tf, { credentials: 'same-origin', cache: 'no-store' }), fetch('/api/keys/scan?tf=' + tf, { credentials: 'same-origin', cache: 'no-store' }), fetch('/api/keyagents', { credentials: 'same-origin', cache: 'no-store' })]);\n        if (a.ok) K = await a.json(); if (b.ok) SC = await b.json(); if (c.ok) AGD = await c.json(); render();")
rep(A, "    function render() {\n      const el = sec(); const ms = mkts();", open(V + 'agents_ui.js', encoding='utf8').read() + "    function render() {\n      const el = sec(); const ms = mkts();")
rep(A, "For reference only: these are <b>not signals</b> and the app never trades them.</div>",
       "For reference only: the levels are <b>not signals</b> and the app never trades them.</div>\n        ${agHtml()}")
rep(A, "<div class=\"note\"><b>Straight talk:</b> on their own, Order Blocks, Rejection Blocks and old high/low purges <b>lost money</b> in the 17-year test (with real costs and no peeking at the future). Only the <b>Daily FVG</b> made a small profit, and Prime already uses its best version in 💠 PRIME X (Lone Gap). Use these levels as a map, not as entry signals.</div>",
       "<div class=\"note\"><b>Straight talk:</b> the deep test tried 19,206 rule versions (2009-2026, real costs, no peeking at the future, rules picked on 2009-2018 and checked on 2019-2026). Order Blocks, Rejection Blocks and FVG filters showed <b>no edge</b>, and nothing worked on H1/H4. One Daily rule survived: a <b>sweep of an old high/low + a shift back</b> in a calm, trending market (+0.43R a trade on 2019-2026). It lost on 22 other markets, so it is only a live test for now. Use the levels as a map, not as entry signals.</div>")
# 3 news box: live source count instead of the stale "37 sources"
rep(A, "New headlines every minute · 37 sources</div>", "New headlines every minute · ${N && N.sources ? N.sources + ' of ' + (N.total || N.sources) + ' sources live' : 'all sources'}</div>")
print('v1.9.28 patched')
