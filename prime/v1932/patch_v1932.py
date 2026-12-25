# Prime v1.9.32 (Nov 14) · owner screenshot: "switch over to prime prime x now" → John asked "which screen?"; "Open signal" → "Opening Signals."
#   but his chat box stayed open; "John is not switching to my command … His always remain on his chat box"
#  Causes: (a) "switch over to" / "signal board" were not understood; (b) the phone was still running the OLD page code
#  (an open app page keeps its old code until reloaded) → (c) PRIME_GO had no PRIME X / Agents / Key Levels.
#  1 More command words (switch over to, change to, move to, go over to, jump to, open up…) + "signal board" = PRIME X
#  2 Short commands like "prime x now" / "signal board" open the screen
#  3 If the AI says it is opening the screen the user named → the app really opens it (instead of removing the line)
#  4 The app UPDATES ITSELF: page checks the server build every 2 min + when you come back to the app → reloads (not while you type/talk to John)
#  5 PRIME_GO knows PRIME X, Agents, Key Levels
# Chain: bash unpack_local.sh builds/v1931.js && python3 v1932/patch_v1932.py
R = '/home/user/prime/app/src/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p, encoding='utf8').read(); c = s.count(a)
    assert c == n, f'{f}: expected {n} got {c}: {a[:90]}'
    open(p, 'w', encoding='utf8').write(s.replace(a, b))
AI = 'lib/aibot.js'; A = 'public/app.js'; S = 'server.js'; BUILD = '1.9.32'
rep(AI, "const NAV = [\n", "const NAV = [\n  [/\\b(signals? ?board|edge ?board|today'?s best|best signal of the day)\\b/i, 'edge', '💠 PRIME X'],   /* v1.9.32 */\n")
rep(AI, "|carry me|switch to|", "|carry me|switch(?: it| me)?(?: over| back)? to|change (?:it |me )?to|move (?:me )?to|go (?:over |back )?to|jump to|flip to|put (?:me )?on|open up|show am|switch over|")
rep(AI, "    const isDeep = !nav && (!!deep",
r"""    if (!nav && who !== 'visitor' && q.split(/\s+/).length <= 4 && !/\?/.test(q) && !/^(what|why|how|when|who|which|is|are|do|does|can|should|explain|tell)\b/i.test(q) && !/\b(is|are|was|were|not|no|good|bad|bet|better|best|work|working)\b/i.test(q)) { const n3 = navIntent('open ' + q, who); if (n3) nav = n3; }   /* v1.9.32 "prime x now", "signal board" */
    const isDeep = !nav && (!!deep""")
rep(AI, "        const a0 = a; a = a.replace(CLAIM, ' ')",
r"""        const n4 = a.replace(CLAIM, ' ') !== a ? navIntent('open ' + q, who) : null; if (n4) { go = { tab: n4.tab, sym: n4.sym, label: n4.label }; }   /* v1.9.32 he said he'd open the screen the user named → really open it */
        const a0 = a; if (!n4) a = a.replace(CLAIM, ' ')""")
rep(AI, "|i have (?:opened|pulled|brought|loaded))|(?:^|\\s)(?:opening",
        "|i have (?:opened|pulled|brought|loaded)|i'?ve got (?:the|your) [^.!?\\n]{0,30} (?:open|up)|got (?:it|that) open)|(?:^|\\s)(?:opening")
# 4 self-update
rep(S, "const server = http.createServer(async (req, res) => {\n  const url = new URL(req.url, 'http://x');\n",
"const PRIME_BUILD = '" + BUILD + "';   /* v1.9.32 phones reload themselves when this changes */\nconst server = http.createServer(async (req, res) => {\n  const url = new URL(req.url, 'http://x');\n  if (url.pathname === '/api/build') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ b: PRIME_BUILD })); }\n")
s = open(R + A, encoding='utf8').read()
s += "\n/* v1.9.32 self-update: an open page (phone app / browser tab) keeps its old code until reloaded → check the server build and reload when it changed (never while typing or talking to John) */\n(function () { const MINE = '" + BUILD + "'; let pend = false;\n  const busy = () => !!(document.querySelector('#jhBox.on') || document.querySelector('#jvO.on') || (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)));\n  const go = () => { if (!pend) return; if (document.hidden || !busy()) { pend = false; try { toast('⬆️ Updating Prime…'); } catch {} setTimeout(() => location.reload(), 700); } };\n  const chk = async () => { try { const j = await (await fetch('/api/build', { cache: 'no-store' })).json(); if (j && j.b && j.b !== MINE) pend = true; } catch {} go(); };\n  setTimeout(chk, 8000); setInterval(chk, 120000); setInterval(go, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) chk(); });\n})();\n"
open(R + A, 'w', encoding='utf8').write(s)
rep(A, "gs: 'gs', 'gap sniper': 'gs', sniper: 'gs' };", "gs: 'gs', 'gap sniper': 'gs', sniper: 'gs', edge: 'edge', 'prime x': 'edge', primex: 'edge', pro: 'edge', agents: 'agents', 'key level agents': 'agents', keys: 'keys', 'key levels': 'keys' };   /* v1.9.32 */")
rep('public/sw.js', "const CACHE = 'sentinel-fxprime-v1-9-31-john-asks';", "const CACHE = 'sentinel-fxprime-v1-9-32-self-update';")
print('v1.9.32 patched')
