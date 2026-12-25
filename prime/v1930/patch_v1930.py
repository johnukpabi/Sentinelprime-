# Prime v1.9.30 (Nov 14) · owner (screenshot: John said "I can't open the screen for you"): "Why can't he open anything I asked him to do …
#   and to continue guiding anyone and then with deep thinking exactly like a human"
#  1 The SERVER detects "open / pull up / show me / take me to / carry me go …" + a section (and a market) → the app opens it every time
#    (before, it depended on the AI adding a hidden tag; Research mode and old "I can't" replies stopped it).
#  2 John keeps GUIDING on the screen: his chat slides away (voice keeps talking), a 🤖 guide card shows his step-by-step walkthrough
#    of that screen (SCREEN GUIDES for every section) with 🔊 Listen / 💬 Ask John.
#  3 Deep thinking: harder questions get Gemini's thinking step (budget 1k; Research 3k) + "think like a human mentor" rules.
# Chain: bash unpack_local.sh builds/v1929.js && python3 v1930/patch_v1930.py
R = '/home/user/prime/app/src/'
V = '/home/user/prime/v1930/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p, encoding='utf8').read(); c = s.count(a)
    assert c == n, f'{f}: expected {n} got {c}: {a[:90]}'
    open(p, 'w', encoding='utf8').write(s.replace(a, b))
AI = 'lib/aibot.js'
rep(AI, "\nconst RULES = `", open(V + 'john_nav.js', encoding='utf8').read() + "\nconst RULES = `")
rep(AI, "\nHARD RULES (a real mentor is honest):", open(V + 'rules_add.txt', encoding='utf8').read() + "\nHARD RULES (a real mentor is honest):")
# gemini(): thinking step (falls back to no thinking if a model refuses it)
rep(AI, "  async function gemini(sys, msgs, maxT, temp) {", "  async function gemini(sys, msgs, maxT, temp, think) {")
rep(AI, "if (!gm) body.systemInstruction = { parts: [{ text: sys }] };",
        "if (!gm) body.systemInstruction = { parts: [{ text: sys }] };\n        if (!gm && think && /gemini-(2\\.5|[3-9])|-latest$/.test(model)) { body.generationConfig.thinkingConfig = { thinkingBudget: think }; body.generationConfig.maxOutputTokens += think; }   // v1.9.30 thinks first")
rep(AI, "        let j; try { j = D.qp ? await postJSON(base + '?key=' + encodeURIComponent(D.key), body, {}, 20000) : await postJSON(base, body, { 'x-goog-api-key': D.key }, 20000); }\n        catch (e) { if (!/HTTP 401/.test(e.message)) throw e; j = await postJSON(D.qp ? base : base + '?key=' + encodeURIComponent(D.key), body, D.qp ? { 'x-goog-api-key': D.key } : {}, 20000); D.qp = !D.qp; }",
        "        const TMO = body.generationConfig.thinkingConfig ? 40000 : 20000, call = async () => { let j; try { j = D.qp ? await postJSON(base + '?key=' + encodeURIComponent(D.key), body, {}, TMO) : await postJSON(base, body, { 'x-goog-api-key': D.key }, TMO); }\n        catch (e) { if (!/HTTP 401/.test(e.message)) throw e; j = await postJSON(D.qp ? base : base + '?key=' + encodeURIComponent(D.key), body, D.qp ? { 'x-goog-api-key': D.key } : {}, TMO); D.qp = !D.qp; } return j; };\n        let j; try { j = await call(); } catch (e) { if (body.generationConfig.thinkingConfig && /HTTP 400/.test(e.message || '')) { delete body.generationConfig.thinkingConfig; body.generationConfig.maxOutputTokens = maxT || 800; j = await call(); } else throw e; }")
rep(AI, "if (t) { delete D.mErr[model]; return { text: t, brain: gm ? 'Gemma (Google)' : 'Gemini', model }; }",
        "if (t) { delete D.mErr[model]; return { text: t, brain: gm ? 'Gemma (Google)' : 'Gemini' + (body.generationConfig.thinkingConfig ? ' · thinking' : ''), model }; }")
# ask(): nav intent → research off, guide prompt, forced go, thinking budget
rep(AI, "    const isDeep = !!deep || urls.length > 0 || /",
        "    let nav = who === 'visitor' ? null : navIntent(q, who); if (nav && !/\\b(open|pull|bring|take me|go to|goto|navigate|launch|carry me|switch to)\\b/i.test(q) && needWeb(q)) nav = null;   // v1.9.30\n    const isDeep = !nav && (!!deep || urls.length > 0) || !nav && /")
rep(AI, "    if ((isDeep || needWeb(q)) && !(AT && AT.kind !== 'text') && !(pagesOk && !deep)) {",
        "    if (nav) sysX += '\\n\\nAPP ACTION — DONE BY THE APP RIGHT NOW: the app IS OPENING ' + nav.label + (nav.sym ? ' on ' + nav.sym : '') + ' for the user (your chat slides away and your words stay on their screen as a guide card). Start with ONE short line saying you opened it. Then GUIDE them like a patient human teacher standing beside them, looking at the same screen: what they are looking at, the 2-4 parts that matter most (use the real LIVE DATA if it has numbers for this section), and exactly what to tap or watch next. Short lines, plain words. End with one short question offering the next step. If this section is 🔒 locked for this user, say the owner must unlock it and stop.\\nSCREEN GUIDE: ' + (SCREEN_GUIDE[nav.tab] || '');\n    const think = isDeep ? 3072 : who !== 'visitor' && (HARD_Q.test(q) || q.length > 160) ? 1024 : nav ? 512 : 0;   // v1.9.30 deep thinking on harder questions\n    if (!nav && (isDeep || needWeb(q)) && !(AT && AT.kind !== 'text') && !(pagesOk && !deep)) {")
rep(AI, "gemini(sysX, msgs, isDeep ? 2400 : 800)", "gemini(sysX, msgs, isDeep ? 2400 : nav ? 1000 : 800, undefined, think)")
rep(AI, "      if (who !== 'visitor' && (tb || sy)) go = { tab: tb || 'chart', sym: sy || undefined };",
        "      if (who !== 'visitor' && (tb || sy)) go = { tab: tb || 'chart', sym: sy || undefined };\n      if (nav) go = { tab: nav.tab, sym: nav.sym || (go && go.sym) || undefined, label: nav.label };   // v1.9.30 the server decides: opens every time")
rep(AI, "      if (nav) go = { tab: nav.tab,", "      if (nav && a.length < 220 && SCREEN_GUIDE[nav.tab]) a += '\\n\\n👀 What you\\'re looking at: ' + SCREEN_GUIDE[nav.tab].replace(/^[A-Z ]+:\\s*/, '');   // never a thin guide\n      if (nav) go = { tab: nav.tab,")
rep(AI, "    let go; { const TABS =", "    a = a.replace(/\\uFFFD+/g, '-');   // v1.9.30 no garbled characters\n    let go; { const TABS =")
# client: guide card instead of closing John (and never cut his voice)
A = 'public/app.js'
rep(A, "if (j.go) setTimeout(() => { try { if (!opt.vm) { const x = document.getElementById('jhX'); if (x) x.click(); } if (j.go.sym && typeof choose === 'function' && D && D.markets && D.markets.some(m => m.sym === j.go.sym)) { choose(j.go.sym, false); renderAll(); } if (j.go.tab) { setTab(j.go.tab); window.scrollTo(0, 0); } if (window.toast) toast('🤖 John opened ' + (j.go.sym ? j.go.sym + ' · ' : '') + (j.go.tab || '')); } catch (e) { } }, 1400);   /* v1.9.29 John opens sections */",
       "if (j.go) setTimeout(() => jGuide(j, opt), 900);   /* v1.9.30 John opens the section and keeps guiding */")
rep(A, "  function close() { isOpen = false; setTimeout(place, 50); box.classList.remove('on');", open(V + 'guide_client.js', encoding='utf8').read() + "  function close() { isOpen = false; setTimeout(place, 50); box.classList.remove('on');")
rep(A, "    if (!att) { const cm = jCmd(q); if (cm) {", "    if (!att) { const cm = jCmd(q, opt); if (cm) {")
rep(A, "  function jCmd(q) {", "  function jCmd(q, jo) {")
rep(A, "    const m = s.match(/^(?:(?:hey |hi |ok |okay )?(?:john|jane)[, ]+)?(?:(?:please|abeg|kindly|oya|now|can you|could you)\\s+)*(open|launch|show me|take me to|go to|bring up|carry me go|switch to)", "    if (!(jo && jo.vm)) return null;   /* v1.9.30 typed chat: the server opens the section AND John guides on it (fast local path stays for voice calls) */\n    const m = s.match(/^(?:(?:hey |hi |ok |okay )?(?:john|jane)[, ]+)?(?:(?:please|abeg|kindly|oya|now|can you|could you)\\s+)*(open|launch|show me|take me to|go to|bring up|carry me go|switch to)")
rep('public/sw.js', "const CACHE = 'sentinel-fxprime-v1-9-29-agents-live';", "const CACHE = 'sentinel-fxprime-v1-9-30-john-guide';")
print('v1.9.30 patched')
