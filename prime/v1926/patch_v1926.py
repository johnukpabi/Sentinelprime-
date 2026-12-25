# Prime v1.9.26 (Nov 14)
#  1 FIX (owner screenshot): Plus "✓ checks" chips were squeezed into a 22px column over the cards — their box used class .ck,
#    which is also the global round ✓ badge (22.5px). Renamed to .plck.
#  2 🧪 BTC Lone Gap in PRIME X (owner: "I need it to trade this week" → signals + alerts, all PRIME X). Owner-only TEST:
#    tested 2017-2026 (research/cryptox/RESULTS.md): passes but fragile → alerts to the owner only, hidden from members,
#    NOT counted in the PRIME X score, does not use one of the 4 Daily slots, max 1 open. Daily Fade on crypto failed → off. ETH failed → off.
#  3 FORMING: says "forex closed for the weekend" instead of a bare "nothing building".
# Chain: bash unpack_local.sh builds/v1925.js && python3 v1926/patch_v1926.py
import os, sys
R = '/home/user/prime/app/src/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p, encoding='utf8').read(); c = s.count(a)
    assert c == n, f'{f}: expected {n} got {c}: {a[:80]}'
    open(p, 'w', encoding='utf8').write(s.replace(a, b))

# 1 — Plus check chips
rep('public/app.js', '.plc .ck{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.plc .ck span{', '.plc .plck{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.plc .plck span{max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;')
rep('public/app.js', "x.ck ? `<div class=\"ck\">${x.ck.map(", "x.ck ? `<div class=\"plck\">${x.ck.map(")

# 2 — BTC in the shared Lone Gap scanner: like Gold/Silver (own move vs USD strength), never part of the currency-strength maths
L = 'lib/gapsniper/lone.js'
rep(L, "let T = 0; for (const s of syms) { const D = M[s].D; if (D.length) T = Math.max(T, D[D.length - 1].t); }",
       "let T = 0; for (const s of syms) { if (/BTC/.test(s)) continue; const D = M[s].D; if (D.length) T = Math.max(T, D[D.length - 1].t); }   // v1.9.26 BTC never sets the day")
rep(L, "AT[s] = a; if (/XA/.test(s)) continue; const j = D.length - 1; if (D[j].t !== T) continue;", "AT[s] = a; if (/XA|BTC/.test(s)) continue; const j = D.length - 1; if (D[j].t !== T) continue;")
rep(L, "const sB = /XA/.test(s) ? 0 : S[s.slice(0, 3)], sQ = S[s.slice(3)];", "const sB = /XA|BTC/.test(s) ? 0 : S[s.slice(0, 3)], sQ = S[s.slice(3)];")

E = 'lib/edge-stack.js'
rep(E, "'CADCHF','XAUUSD','XAGUSD'];", "'CADCHF','XAUUSD','XAGUSD','BTCUSD'];   // v1.9.26 BTCUSD = owner-only TEST (Lone Gap only)\nconst TEST = s => s === 'BTCUSD';")
rep(E, "module.exports = function makeEdge({ load, save, oandaCandles, costOf, lotsOf, emit = () => {}, log = () => {} }) {",
       "module.exports = function makeEdge({ load, save, oandaCandles, costOf, lotsOf, emit = () => {}, emitOwner = () => {}, log = () => {} }) {")
rep(E, "const dpOf = s => /JPY/.test(s) ? 3 : s === 'XAUUSD' ? 2 : s === 'XAGUSD' ? 4 : 5;", "const dpOf = s => /JPY/.test(s) ? 3 : s === 'XAUUSD' ? 2 : s === 'XAGUSD' ? 4 : s === 'BTCUSD' ? 1 : 5;")
rep(E, "if (t.st !== was && t.r != null) { t.r = +(t.r * (t.riskX || 1)).toFixed(2); emit({ id: 'edge-' + t.id + '-x', sym: t.sym, title: `${t.r > 0 ? '✅' : t.r === 0 ? '🛡' : '⚠️'} PRIME X",
       "if (t.st !== was && t.r != null) { t.r = +(t.r * (t.riskX || 1)).toFixed(2); (t.test ? emitOwner : emit)({ id: 'edge-' + t.id + '-x', sym: t.sym, title: `${t.r > 0 ? '✅' : t.r === 0 ? '🛡' : '⚠️'} ${t.test ? '🧪 TEST ' : ''}PRIME X")
rep(E, "if (ST.trades.some(t => t.id === g.id) || ST.skip.some(t => t.id === g.id)) continue;",
       "if (ST.trades.some(t => t.id === g.id) || ST.skip.some(t => t.id === g.id)) continue;\n        if (TEST(g.sym)) { if (g.type !== 'LONE') continue; g.test = true; if (ST.trades.some(t => t.test && t.st === 'open')) { ST.skip.unshift({ id: g.id, why: 'BTC test trade already open', at: Date.now() }); continue; } }   // v1.9.26 BTC: Lone Gap only (Fade failed on crypto), 1 at a time")
rep(E, "if (ST.trades.filter(t => t.st === 'open').length >= 4) {", "if (!g.test && ST.trades.filter(t => t.st === 'open' && !t.test).length >= 4) {")
rep(E, "costPx: costOf(g.sym, 0),", "costPx: costOf(g.sym, 0) || (g.test ? g.entry * 0.00065 : 0),")
s = open(R + E, encoding='utf8').read()
i = s.index("ST.trades.unshift(t); log(`EDGE"); j = s.index("emit({", i)
assert s[j-1] in ' ;', s[j-5:j+5]
s = s[:j] + "(t.test ? emitOwner : emit)({" + s[j+6:]
s = s.replace("title: `💠 PRIME X ${t.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${t.sym}", "title: `${t.test ? '🧪 TEST · ' : ''}💠 PRIME X ${t.d > 0 ? '🟢 BUY' : '🔴 SELL'} ${t.sym}", 1)
open(R + E, 'w', encoding='utf8').write(s)
# FORMING for BTC
rep(E, "W[s] = { b, a, j, cur }; if (/XA/.test(s)) continue;", "W[s] = { b, a, j, cur }; if (/XA|BTC/.test(s)) continue;")
rep(E, "const sB = /XA/.test(s) ? 0 : S[s.slice(0, 3)], sQ = S[s.slice(3)];", "const sB = /XA|BTC/.test(s) ? 0 : S[s.slice(0, 3)], sQ = S[s.slice(3)];")
rep(E, "const openN = ST.trades.filter(t => t.st === 'open').length, out = [];", "const openN = ST.trades.filter(t => t.st === 'open' && !t.test).length, out = [];")
rep(E, "out.push({ type: 'LONE', sym: s, d, dp, pct", "out.push({ type: 'LONE', test: TEST(s), sym: s, d, dp, pct")
rep(E, "[/XA/.test(s) ? `${s.slice(0, 3)} ${d > 0 ? 'rising' : 'falling'}", "[/XA|BTC/.test(s) ? `${s.slice(0, 3)} ${d > 0 ? 'rising' : 'falling'}")
rep(E, "if (vol > 1.3 && run > 3) {", "if (!TEST(s) && vol > 1.3 && run > 3) {")
# payload: members never see the test; the PRIME X score never counts it; owner gets its own line
rep(E, "function payload(plusList, priceOf, plusForming) {", "function payload(plusList, priceOf, plusForming, own) {\n    const TR = own ? ST.trades : ST.trades.filter(t => !t.test);   // v1.9.26")
rep(E, "const daily = ST.trades.slice(0, 80).map(t => ({ src: t.type, id: t.id, sym: t.sym,", "const daily = TR.slice(0, 80).map(t => ({ src: t.type, test: !!t.test, id: t.id, sym: t.sym,")
rep(E, "dr = rec(ST.trades);", "dr = rec(ST.trades.filter(t => !t.test)), btc = own ? rec(ST.trades.filter(t => t.test)) : null;")
rep(E, "forming: { daily: (() => { try { return forming(priceOf); } catch (e) { return []; } })(),", "btc, forming: { daily: (() => { try { const f = forming(priceOf); return own ? f : f.filter(x => !x.test); } catch (e) { return []; } })(),")

S = 'server.js'
rep(S, "const EDGE = require('./lib/edge-stack')({ load, save, oandaCandles: F.oandaCandles, emit: edgeEmit,",
       "const EDGE = require('./lib/edge-stack')({ load, save, oandaCandles: F.oandaCandles, emit: edgeEmit, emitOwner: x => { try { Push.sendOwner({ edge: true, tag: 'test_tube', p: 4, ...x }, owner.endpoints || [], owner.topic).catch(() => {}); } catch (e) { console.error('edge test emit', e.message); } },")
rep(S, ": req.who === 'owner' ? EDGE.payload(PLUS._st.list, priceOf, (() => { try { return PLUS.forming(formingPayload().markets); } catch (e) { return []; } })()) :",
       ": req.who === 'owner' ? EDGE.payload(PLUS._st.list, priceOf, (() => { try { return PLUS.forming(formingPayload().markets); } catch (e) { return []; } })(), true) :")

A = 'public/app.js'
rep(A, "<span class=\"bdg\">${NAME[x.src] || x.src}${x.strong ? ' ⭐' : ''}</span>", "<span class=\"bdg\">${NAME[x.src] || x.src}${x.strong ? ' ⭐' : ''}${x.test ? ' · 🧪 TEST' : ''}</span>")
rep(A, "<span class=\"bdg\">${NAME[f.type]}${f.strong ? ' ⭐' : ''}</span>", "<span class=\"bdg\">${NAME[f.type]}${f.strong ? ' ⭐' : ''}${f.test ? ' · 🧪 TEST' : ''}</span>")
rep(A, "${F.daily.length ? F.daily.map(fdaily).join('') : '<div class=\"sm mut\">🧲↩ No Daily setup is building today.</div>'}",
       "${ED.btc ? `<div class=\"sm\" style=\"margin:2px 0 6px;color:#c4b5fd\">🧪 <b>BTC Lone Gap · owner-only TEST</b> (members don't see it; not in the PRIME X score): ${ED.btc.n} closed · ${ED.btc.r >= 0 ? '+' : ''}${ED.btc.r}R · ${ED.btc.open} open. Tested 2017–2026: passes, but a few big runs make most of the profit.</div>` : ''}\n        ${F.daily.length ? F.daily.map(fdaily).join('') : (() => { const d = new Date(), u = d.getUTCDay(), h = d.getUTCHours(); return (u === 5 && h >= 22) || u === 6 || (u === 0 && h < 22) ? '<div class=\"sm mut\">🌙 Forex & gold are closed for the weekend. Daily setups come back when the new candle opens on Sunday ≈ 23:00 WAT.</div>' : '<div class=\"sm mut\">🧲↩ No Daily setup is building today.</div>'; })()}")
rep('public/sw.js', 'sentinel-fxprime-v1-9-25-synth', 'sentinel-fxprime-v1-9-26-btc')
print('ok v1926')
