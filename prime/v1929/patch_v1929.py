# Prime v1.9.29 (Nov 14) · owner: "It goes live and give signal and forming and put it close to pro and then make John the AI to access all
#   the app features grant him access to everything and give him the full knowledge of every folder"
#  1 🤖 KEY LEVEL AGENTS go LIVE: OHP/OLP sweep + shift → signals + 🧩 forming + push alerts (owner + members granted 'agents' with alerts).
#    Never auto-traded. Own section (tab 'agents') + 🤖 top-bar button right beside 💠 PRO. Feat 'agents' = owner grants per code, not in Unlock all.
#  2 JOHN: full app map (every section), live data from every section the user may open (owner: everything + owner status + research
#    knowledge of every folder), and he can OPEN any section / market for the user ([[OPEN:tab]] [[MKT:SYM]]).
# Chain: bash unpack_local.sh builds/v1928.js && python3 v1929/patch_v1929.py
import shutil
R = '/home/user/prime/app/src/'
V = '/home/user/prime/v1929/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p, encoding='utf8').read(); c = s.count(a)
    assert c == n, f'{f}: expected {n} got {c}: {a[:90]}'
    open(p, 'w', encoding='utf8').write(s.replace(a, b))
shutil.copy(V + 'keyagents.js', R + 'lib/keyagents.js')

# 1 feature + gating
rep('lib/members.js', "\n];\nconst FK = ", "\n  { k: 'agents', label: '🤖 Key Level Agents (signals)', open: false },   // v1.9.29 owner-only grant (not in \"Unlock all\")\n];\nconst FK = ")
A = 'public/app.js'
rep(A, "(k !== 'edge' || m.feats.includes('edge'))", "(k !== 'edge' || m.feats.includes('edge')) && (k !== 'agents' || m.feats.includes('agents'))")
S = 'server.js'
rep(S, "const KA = require('./lib/keyagents')({ load, save, oandaCandles",
       "function kaEmit(x) { try { const eps = [...new Set([...(owner.endpoints || []), ...MB.endpointsWith(['agents', 'alerts'])])]; Push.sendTo({ ka: true, tag: 'robot_face', p: 4, ...x }, eps, owner.topic).catch(() => {}); } catch (e) { console.error('keyagents emit', e.message); } }   // v1.9.29 LIVE: owner + 🤖 Agents members\nconst KA = require('./lib/keyagents')({ load, save, emit: kaEmit, oandaCandles")
rep(S, "  if ((p.startsWith('/api/keys') || p === '/api/keyagents') && !MB.has(m, 'keys')) {",
       "  if (p === '/api/keyagents' && !MB.has(m, 'agents')) { send(res, 403, { error: '🔒 Key Level Agents are locked by the owner', locked: 'agents' }); return true; }   // v1.9.29\n  if (p.startsWith('/api/keys') && p !== '/api/keyagents' && !MB.has(m, 'keys')) {")

# sw: push → Agents tab
SW = 'public/sw.js'
rep(SW, "const CACHE = 'sentinel-fxprime-v1-9-28-agents';", "const CACHE = 'sentinel-fxprime-v1-9-29-agents-live';")
rep(SW, "      else if (s && s.edge) {", "      else if (s && s.ka) { title = s.title || '🤖 Key Level Agents'; body = s.body || ''; tag = s.id || 'ka'; url = '/?tab=agents'; }   // v1.9.29\n      else if (s && s.edge) {")

# top bar: 🤖 button right beside 💠 PRO
rep('public/index.html', '\n  <button class="gbtn-ic" id="bGs"',
    '\n  <button class="gbtn-ic" id="bAg" title="Key Level Agents" aria-label="Key Level Agents"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 4.5V8"/><circle cx="12" cy="3.6" r="1.1" fill="currentColor"/><circle cx="9.2" cy="13" r="1.3" fill="currentColor"/><circle cx="14.8" cy="13" r="1.3" fill="currentColor"/><path d="M9.5 16.3h5M2.5 12.5v3M21.5 12.5v3"/></svg><span class="agTag">AGENTS</span><span class="agLk">🔒</span><span class="agDot"></span></button>\n  <button class="gbtn-ic" id="bGs"')

# app.js: Key Levels page → link to the Agents section · menu · nav · ?tab=
rep(A, "\n        ${agHtml()}", "\n        <div class=\"kc\" style=\"border-color:#3a2f5f;cursor:pointer\" onclick=\"try{setTab('agents')}catch(e){}\"><h4 style=\"color:#c4b5fd\">🤖 KEY LEVEL AGENTS · LIVE →</h4><div class=\"sm mut\">The 5 agents now have their own section (🤖 button beside 💠 PRO): live signals, forming setups and the live record.</div></div>")
rep(A, "['keys', '🔑 Key Levels'],", "['keys', '🔑 Key Levels'], ['agents', '🤖 Key Agents'],")
rep(A, "const k = tab === 'gs' || tab === 'edge' || tab === 'keys' ? '' :", "const k = tab === 'gs' || tab === 'edge' || tab === 'keys' || tab === 'agents' ? '' :")
rep(A, "if (q.get('tab') === 'keys' || q.get('tab') === 'news')", "if (q.get('tab') === 'keys' || q.get('tab') === 'agents' || q.get('tab') === 'news')")

# John client: act on [[OPEN]] / [[MKT]]
rep(A, "if (j.lang && j.lang !== lang) setLang(j.lang); if (j.left != null)",
       "if (j.lang && j.lang !== lang) setLang(j.lang); if (j.go) setTimeout(() => { try { if (!opt.vm) { const x = document.getElementById('jhX'); if (x) x.click(); } if (j.go.sym && typeof choose === 'function' && D && D.markets && D.markets.some(m => m.sym === j.go.sym)) { choose(j.go.sym, false); renderAll(); } if (j.go.tab) { setTab(j.go.tab); window.scrollTo(0, 0); } if (window.toast) toast('🤖 John opened ' + (j.go.sym ? j.go.sym + ' · ' : '') + (j.go.tab || '')); } catch (e) { } }, 1400);   /* v1.9.29 John opens sections */ if (j.left != null)")

s = open(R + A, encoding='utf8').read().rstrip() + '\n' + open(V + 'agents_tab.js', encoding='utf8').read()
open(R + A, 'w', encoding='utf8').write(s)

# Gap Sniper: a small read-out for John
rep('lib/gapsniper/core.js', "  return { route, status, start, stop, _analyse: analyse };",
    "  return { route, status, start, stop, _analyse: analyse, _john: () => { const st = stats().setups; return { st, feed: feed.slice(0, 6).map(e => (e.sym || '') + (e.lane ? ' ' + e.lane : '') + ': ' + e.text) }; } };   // v1.9.29")

# John knows every section
AI = 'lib/aibot.js'
rep(AI, "TRADING BASICS (always correct — use these exact facts):", open(V + 'john_map.txt', encoding='utf8').read().rstrip() + "\nTRADING BASICS (always correct — use these exact facts):")
rep(AI, "\nHARD RULES (a real mentor is honest):", "\nOPENING SECTIONS (v1.9.29 — you can open any part of the app for the user): when the user asks you to open, show or take them to a section or a market, do it: add at the very END of your reply [[OPEN:<tab>]] and, for a market, [[MKT:<SYMBOL>]] (example: [[OPEN:chart]] [[MKT:XAUUSD]]). Tabs: home, signal (Signals), plus (Prime Plus), forming, reversal, flow (Money Flow), chart, news, stats (results), guides, edge (PRIME X), gs (Gap Sniper), keys (Key Levels), agents (Key Level Agents), more (menu), owner (owner panel, owner only). Only when they want something opened — not on every reply. If the section is locked for them it still opens the lock page: say only the owner can unlock it. Say in words what you opened.\nHARD RULES (a real mentor is honest):")
rep(AI, "    a = a.replace(/\\[\\[\\s*LANG[^\\]]*\\]\\]/gi, '').trim();",
    "    a = a.replace(/\\[\\[\\s*LANG[^\\]]*\\]\\]/gi, '').trim();\n    let go; { const TABS = ['home', 'signal', 'plus', 'forming', 'reversal', 'flow', 'chart', 'news', 'stats', 'guides', 'edge', 'gs', 'keys', 'agents', 'more'].concat(who === 'owner' ? ['owner'] : []);   // v1.9.29 John opens sections\n      const ot = /\\[\\[\\s*OPEN\\s*:\\s*([a-z]{2,12})\\s*\\]\\]/i.exec(a), mk = /\\[\\[\\s*MKT\\s*:\\s*([A-Za-z0-9]{3,8})\\s*\\]\\]/i.exec(a);\n      const tb = ot && TABS.includes(ot[1].toLowerCase()) ? ot[1].toLowerCase() : null, sy = mk ? mk[1].toUpperCase() : null;\n      if (who !== 'visitor' && (tb || sy)) go = { tab: tb || 'chart', sym: sy || undefined };\n      a = a.replace(/\\[\\[\\s*(OPEN|MKT)[^\\]]*\\]\\]/gi, '').trim(); }")
rep(AI, "mem: newMem, left:", "mem: newMem, go, left:")

# John's live data: every section the user may open (owner: everything)
rep(S, "  return L.join('\\n').slice(0, 6000);\n}\nasync function aiRoute(", open(V + 'john_ctx.js', encoding='utf8').read().rstrip() + "\n  return L.join('\\n').slice(0, own ? 14000 : 9000);\n}\nasync function aiRoute(")
# push.js: ntfy text + click + log for agent alerts
rep('lib/push.js', "  if (i.nimp) return {", "  if (i.ka) return { t: i.title, b: i.body, tags: 'robot', p: i.p || 4 };   // v1.9.29 Key Level Agents\n  if (i.nimp) return {")
rep('lib/push.js', "body.click = origin + (info.gs ? '/?tab=gs' : info.edge ?", "body.click = origin + (info.gs ? '/?tab=gs' : info.ka ? '/?tab=agents' : info.edge ?", 2)
rep('lib/push.js', "${info.gs || info.edge ? (info.edge ? 'PRIME X ' : 'GAP SNIPER ') + info.title :", "${info.ka ? 'AGENTS ' + info.title : info.gs || info.edge ? (info.edge ? 'PRIME X ' : 'GAP SNIPER ') + info.title :")
print('v1.9.29 patched')
