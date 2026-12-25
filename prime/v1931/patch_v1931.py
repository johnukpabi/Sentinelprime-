# Prime v1.9.31 (Nov 14) · owner screenshot: user typed "John" / "hey John" → John replied "Opening the Signals tab for you now"
#   (nothing was asked, and nothing opened). "open it now" also did nothing.  "fix this too"
#  1 Name / greeting only ("John", "hey John", "hello") → instant "I'm here" reply, no AI, no screen, doesn't use a question
#  2 John may only open a screen when the user ASKED (open/show/pull up…). Model-only [[OPEN]] tags without an ask are dropped.
#  3 Any "I'm opening / let me pull that up…" sentence with no real opening is removed and he asks which screen instead
#  4 "open it / open am / open that now" → uses the screen named in the last few messages
# Chain: bash unpack_local.sh builds/v1930.js && python3 v1931/patch_v1931.py
R = '/home/user/prime/app/src/'
def rep(f, a, b, n=1):
    p = R + f; s = open(p, encoding='utf8').read(); c = s.count(a)
    assert c == n, f'{f}: expected {n} got {c}: {a[:90]}'
    open(p, 'w', encoding='utf8').write(s.replace(a, b))
AI = 'lib/aibot.js'
# 1 greeting / name only
rep(AI, "    if (now - (last[uid] || 0) < 2500) return { code: 429, body: { error: 'One moment… John is still thinking.' } };",
r"""    if (!AT && /^(?:(?:hey|hi|hello|hallo|ok|okay|yo|oya|abeg|good (?:morning|afternoon|evening))[\s,!.]*)?(?:john|jane|johnny)?[\s,!.?]*$/i.test(q) && /\S/.test(q)) {   /* v1.9.31 just his name / a greeting: answer at once, never act */
      const nmF = sex === 'f' ? 'Jane' : 'John', bo = who === 'owner' ? ', Boss' : '';
      return { code: 200, body: { a: (voice ? 'Yes' + bo + ", I'm here. What do you need?" : 'Yes' + bo + ", " + nmF + " is here. What do you want me to open or check for you? (e.g. \"open Gap Sniper\", \"show me the gold chart\", \"any signal today?\")"), brain: who === 'owner' ? 'instant' : undefined, left: who === 'owner' ? null : undefined } };
    }
    if (now - (last[uid] || 0) < 2500) return { code: 429, body: { error: 'One moment… John is still thinking.' } };""")
# 4 "open it now" → screen named in the last messages
rep(AI, "    const isDeep = !nav && (!!deep",
r"""    if (!nav && who !== 'visitor' && NAV_VERB.test(q) && /\b(it|that|this|am|dat|the (screen|page|section|tab))\b/i.test(q) && !/\b(trade|position|order|buy|sell|account|link|file|pdf|picture)\b/i.test(q)) {   /* v1.9.31 "open it now" */
      const pv = H.slice(-6).reverse(); for (const m of pv.filter(m => m.role === 'user').concat(pv.filter(m => m.role === 'assistant' && m.content.length < 260))) { const n2 = navIntent('open ' + m.content, who); if (n2) { nav = n2; break; } }
    }
    const isDeep = !nav && (!!deep""")
# 2 + 3 no unasked opening, no false "I'm opening" claims
rep(AI, "      if (who !== 'visitor' && (tb || sy)) go = { tab: tb || 'chart', sym: sy || undefined };",
r"""      if (who !== 'visitor' && (tb || sy) && NAV_VERB.test(q)) go = { tab: tb || 'chart', sym: sy || undefined };   /* v1.9.31 only when they asked */
      if (!nav && !go) { const CLAIM = /[^.!?\n]*(?:\b(?:let me (?:open|pull|bring|show|take|load|switch)|i'?m (?:opening|pulling|bringing|taking you|loading|switching)|i am (?:opening|pulling|bringing|taking you|loading)|i'?ll (?:open|pull|bring|take you|load|switch)|i will (?:open|pull|bring|take you|load)|i'?ve (?:opened|pulled|brought|loaded|switched)|i have (?:opened|pulled|brought|loaded))|(?:^|\s)(?:opening|pulling up|bringing up|loading) (?:the|your|it|that|up)\b)[^.!?\n]*[.!?]*/gim;
        const a0 = a; a = a.replace(CLAIM, ' ').replace(/[ \t]{2,}/g, ' ').replace(/^\s*[,.;]\s*/, '').trim();   /* v1.9.31 never claim an opening that did not happen */
        if (a !== a0) a = (a.length > 3 ? a + ' ' : (who === 'owner' ? "I'm here, Boss. " : "I'm here. ")) + 'Which screen do you want me to open? Say e.g. "open Signals", "open Gap Sniper", "show me the gold chart".'; }""")
rep(AI, "      if (nav && a.length < 220 && SCREEN_GUIDE[nav.tab])",
r"""      if (nav) { a = a.replace(/[^.!?\n]*\b(which (screen|one|section|page|tab)|what (screen|section|page) (do|would) you|just let me know|i can'?t open|i cannot open|unable to open|not able to open)\b[^.!?\n]*[.!?]*/gi, ' ').replace(/[ \t]{2,}/g, ' ').trim();   /* v1.9.31 the app opened it: no "which screen?" */
        if (!/\b(open(ed|ing)?|pull(ed|ing) up|here (it is|you go)|done)\b/i.test(a.slice(0, 140))) a = '✅ Opened ' + nav.label + (nav.sym ? ' · ' + nav.sym : '') + '. ' + a; }
      if (nav && a.length < 220 && SCREEN_GUIDE[nav.tab])""")
rep(AI, "\nHARD RULES (a real mentor is honest):",
"\nONLY OPEN WHEN ASKED (v1.9.31): the app opens a screen only when the user asks for one, and then an APP ACTION note appears below. If there is NO APP ACTION note for this message, do NOT say you are opening, pulling up, bringing up or showing any screen — just answer. If they say only your name or hello, just say you're here and ask what they need. If they ask to open something but it's not clear which screen, ask which one.\nHARD RULES (a real mentor is honest):")
rep('public/sw.js', "const CACHE = 'sentinel-fxprime-v1-9-30-john-guide';", "const CACHE = 'sentinel-fxprime-v1-9-31-john-asks';")
print('v1.9.31 patched')
