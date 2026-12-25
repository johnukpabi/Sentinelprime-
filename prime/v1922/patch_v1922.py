# Prime v1.9.22 — 💠 PRIME X · EDGE STACK: a new locked section (owner: "create something that will be greater than prime 3x better than it",
# answers: inside Prime · goal "Both"). One watch-only book: 💎 Prime Plus + 🧲 Lone Gap (Daily) + ↩ Daily Fade (½ risk).
# Honest test (2025-03 → 2026-11): main Prime −11.2R · Plus +26.5R · STACK +52.5R (≈2× Plus, win ≈ 80% — the 95% goal is NOT met and the card says so).
import shutil
B = '/home/user/prime/app/src'
def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:90], s.count(a)); return s.replace(a, b)
def edit(p, pairs):
    s = open(B + '/' + p).read()
    for a, b in pairs: s = rep(s, a, b)
    open(B + '/' + p, 'w').write(s)
shutil.copy('/home/user/prime/v1922/stack.js', B + '/lib/edge-stack.js')
edit('lib/members.js', [("  { k: 'gapsniper', label: '🎯 Gap Sniper (advanced)', open: false },   // v1.9.12 owner-only grant\n",
  "  { k: 'gapsniper', label: '🎯 Gap Sniper (advanced)', open: false },   // v1.9.12 owner-only grant\n  { k: 'edge', label: '💠 PRIME X Edge Stack', open: false },   // v1.9.22 owner-only grant (not in \"Unlock all\")\n")])
edit('server.js', [
("  if ((p.startsWith('/gs/api/') || p === '/gs/guide.html') && !MB.has(m, 'gapsniper'))",
 "  if (p === '/api/edge' && !MB.has(m, 'edge')) { send(res, 403, { error: '🔒 PRIME X is locked by the owner', locked: 'edge' }); return true; }   // v1.9.22\n  if ((p.startsWith('/gs/api/') || p === '/gs/guide.html') && !MB.has(m, 'gapsniper'))"),
("const PLUS = require('./lib/plus-agent')({ S, load, save, getSettings: () => settings, usdPt: (a, p) => usdPerPtLot(a, p, priceOf), emit: plusEmit, log: m => console.log(m) }); PLUS.start();",
 """const PLUS = require('./lib/plus-agent')({ S, load, save, getSettings: () => settings, usdPt: (a, p) => usdPerPtLot(a, p, priceOf), emit: plusEmit, log: m => console.log(m) }); PLUS.start();
// v1.9.22 💠 PRIME X · EDGE STACK (watch-only): Plus signals + its own small Daily scanner (Lone Gap + Daily Fade). Alerts: owner + members granted PRIME X AND push alerts.
function edgeEmit(x) { try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['edge', 'alerts'])])]; Push.sendTo({ edge: true, tag: 'diamond_shape_with_a_dot_inside', p: 4, ...x }, eps, owner.topic).catch(() => {}); } catch (e) { console.error('edge emit', e.message); } }
const EDGE = require('./lib/edge-stack')({ load, save, oandaCandles: F.oandaCandles, emit: edgeEmit, log: m => console.log(m),
  costOf: sym => { const a = BY[sym]; return a && a.sprPx != null ? a.sprPx * 1.3 : 0; },
  lotsOf: (sym, entry, sl, x) => { const a = BY[sym]; if (!a) return null; const riskUSD = (settings.account || 5000) * (settings.riskPct || 0.25) / 100 * (x || 1), u = usdPerPtLot(a, entry, priceOf), pts = Math.abs(entry - sl) / a.pt;
    return { lots: u > 0 && pts > 0 ? Math.max(0.01, Math.floor(riskUSD / (pts * u) * 100) / 100) : null, riskUSD: Math.round(riskUSD * 100) / 100 }; } }); EDGE.start();"""),
("    if (url.pathname === '/api/plus') return send(res, 200,",
 "    if (url.pathname === '/api/edge') return send(res, 200, req.who === 'owner' || req.who === 'member' ? EDGE.payload(PLUS._st.list, priceOf) : { hidden: true });   // v1.9.22 💠 PRIME X (members pass memberGate first)\n    if (url.pathname === '/api/plus') return send(res, 200,"),
])
edit('lib/push.js', [
("  if (i.gs) return { t: i.title, b: i.body, tags: 'dart', p: i.p || 4 };   // v1.9.12 Gap Sniper",
 "  if (i.gs) return { t: i.title, b: i.body, tags: 'dart', p: i.p || 4 };   // v1.9.12 Gap Sniper\n  if (i.edge) return { t: i.title, b: i.body, tags: 'gem', p: i.p || 4 };   // v1.9.22 PRIME X"),
])
s = open(B + '/lib/push.js').read()
s = rep(s, "body.click = origin + (info.gs ? '/?tab=gs' :", "body.click = origin + (info.gs ? '/?tab=gs' : info.edge ? '/?tab=edge' :", 2)
s = rep(s, "console.log(`[push] ${info.gs ? 'GAP SNIPER ' + info.title :", "console.log(`[push] ${info.gs || info.edge ? (info.edge ? 'PRIME X ' : 'GAP SNIPER ') + info.title :")
open(B + '/lib/push.js', 'w').write(s)
w = open(B + '/public/sw.js').read()
w = rep(w, "      else if (s && s.gs) { title = s.title || '🎯 Gap Sniper'; body = s.body || ''; tag = s.id || 'gs'; url = '/?tab=gs'; }   // v1.9.12",
 "      else if (s && s.gs) { title = s.title || '🎯 Gap Sniper'; body = s.body || ''; tag = s.id || 'gs'; url = '/?tab=gs'; }   // v1.9.12\n      else if (s && s.edge) { title = s.title || '💠 PRIME X'; body = s.body || ''; tag = s.id || 'edge'; url = '/?tab=edge'; }   // v1.9.22")
w = rep(w, "sentinel-fxprime-v1-9-21-longshort", "sentinel-fxprime-v1-9-22-primex")
open(B + '/public/sw.js', 'w').write(w)
edit('public/app.js', [
("const FEAT_ICON = { flow: '💰',", "const FEAT_ICON = { edge: '💠', gapsniper: '🎯', flow: '💰',"),
("(OWM.feats || []).map(f => f.k).filter(k => k !== 'gapsniper' || m.feats.includes('gapsniper')) }, '🔓 Everything unlocked for ' + m.name + (m.feats.includes('gapsniper') ? '' : ' · 🎯 Gap Sniper stays locked — tap its own switch to grant it'));",
 "(OWM.feats || []).map(f => f.k).filter(k => (k !== 'gapsniper' || m.feats.includes('gapsniper')) && (k !== 'edge' || m.feats.includes('edge'))) }, '🔓 Everything unlocked for ' + m.name + (m.feats.includes('gapsniper') && m.feats.includes('edge') ? '' : ' · 🎯 Gap Sniper / 💠 PRIME X stay locked — tap their own switches to grant them'));   // v1.9.22"),
("if (q.get('tab') === 'gs') setTimeout", "if (q.get('tab') === 'edge') setTimeout(() => { try { setTab('edge'); } catch {} }, 900); if (q.get('tab') === 'gs') setTimeout"),
("    const k = tab === 'gs' ? '' : (NAVMAP[tab] || 'home');", "    const k = tab === 'gs' || tab === 'edge' ? '' : (NAVMAP[tab] || 'home');   // v1.9.22 PRIME X lights none"),
("['plus', '💎 Prime Plus'], ['gs', '🎯 Gap Sniper'],", "['edge', '💠 PRIME X'], ['plus', '💎 Prime Plus'], ['gs', '🎯 Gap Sniper'],"),
("  ICON.gs = '", "  ICON.edge = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2.5 21.5 12 12 21.5 2.5 12z\"/><path d=\"M12 7.5 16.5 12 12 16.5 7.5 12z\"/><circle cx=\"12\" cy=\"12\" r=\"1.2\" fill=\"currentColor\"/></svg>';   // v1.9.22\n  ICON.gs = '"),
])
a = open(B + '/public/app.js').read(); a += open('/home/user/prime/v1922/edge_client.js').read(); open(B + '/public/app.js', 'w').write(a)
print('ok')
