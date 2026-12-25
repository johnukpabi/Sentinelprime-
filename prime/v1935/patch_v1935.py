#!/usr/bin/env python3
# Prime v1.9.35 — owner Nov 14:
#   "Why is it saying ahm good question — Jane or John should stop with that, he should act very human not like a machine"
#   "And it should scroll up or down if it's been asked to"
# 1) no more canned "Hmm, good question / Okay, let me check" voice fillers; the AI is told never to open with stock lines; the server strips any that slip through
# 2) scroll: any natural phrasing (scroll / stroll / swipe / move / go / page + up/down/top/bottom, "a bit", "more", "again", "keep going"),
#    works with or without "?", and scrolls the right thing (page, Gap Sniper frame, or the screen's own scroll box), smooth like a finger
# chain: bash unpack_local.sh builds/v1934.js && python3 v1935/patch_v1935.py
import re
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a); assert c == n, f'{f}: expected {n} got {c}: {a[:110]}'; return s.replace(a, b)

# ── lib/aibot.js
B = 'lib/aibot.js'; b = rd(B)
b = rep(b, 'React to what the person said before answering ("Ah, I get you", "Good question!", "Sorry about that loss, it happens to every trader 🙏"). Vary your words — never sound like a template.',
        'React to what the person actually said, the way a friend would (e.g. "Sorry about that loss, it happens to every trader 🙏"), then get to the point. Vary your words — never sound like a template.\n'
        '- NEVER open with canned filler (owner, v1.9.35: "stop with that, act very human not like a machine"): no "Good question", "Great question", "That\'s a good question", "Hmm", "Ahm", "Umm", "Erm", "Let me check", "Certainly", "Absolutely", "As an AI". Real people just answer. Don\'t start two replies the same way.', f=B)
b = rep(b, "const RULES = `You are JOHN",
        "/* v1.9.35 strip canned openers (\"Hmm, good question!\") that slip through */\n"
        "const DEFILL = /^\\s*(?:(?:a+h+m+|a+m+|u+m+|u+h+m*|h+m+|e+r+m*|e+h+m*)\\b[\\s,.!…-]*|(?:o+h+,?\\s*|well,?\\s*|okay,?\\s*|ok,?\\s*)?(?:na\\s+|that'?s\\s+(?:a\\s+|such\\s+a\\s+|really\\s+a\\s+)?|what\\s+a\\s+|such\\s+a\\s+)?(?:really\\s+|very\\s+)?(?:good|great|nice|excellent|interesting|fantastic|brilliant|smart|solid|fair|awesome|lovely)\\s+(?:question|ask)(?:\\s*,?\\s*(?:boss|bro|sis|my (?:guy|friend|brother|sister|person)|oga|madam|sir))?(?:\\s+(?:o+|sha|jare|oh))?\\s*[!.,…—–-]*\\s*(?:🙂|😊|👍|🤔)?\\s*|(?:certainly|absolutely)\\s*[!.,]+\\s*(?=\\S)|(?:(?:okay|ok|alright|sure)(?:\\s+boss)?,?\\s*)?let me (?:check|see|think)(?: (?:that|this|am))?(?: for you)?\\s*[.!…,]+\\s*(?=\\S))/i;\n"
        "function deFill(a) { let s = String(a || ''), k = 0; while (k++ < 4) { const m = DEFILL.exec(s); if (!m || !m[0] || m[0].length >= s.length) break; s = s.slice(m[0].length); } s = s.replace(/^\\s*[,.!…—–-]+\\s*/, ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : String(a || ''); }\n"
        "const RULES = `You are JOHN", f=B)
b = rep(b, "    a = a.replace(/\\uFFFD+/g, '-');   // v1.9.30 no garbled characters",
        "    a = deFill(a.replace(/\\uFFFD+/g, '-'));   // v1.9.30 no garbled characters · v1.9.35 no canned openers", f=B)
b = rep(b, "  const FILL_TXT = ['Okay, let me check.', 'Alright, one moment.', 'Hmm, good question.', 'Okay Boss, give me a second.', 'Sure, let me see.'];",
        "  const FILL_TXT = [];   /* v1.9.35 no canned thinking lines */", f=B)
b = rep(b, "    if (Array.isArray(FILL[k]) && FILL[k].length >= 3) return { voice: k, clips: FILL[k] };",
        "    return { voice: k, clips: [] };   /* v1.9.35 */\n    if (Array.isArray(FILL[k]) && FILL[k].length >= 3) return { voice: k, clips: FILL[k] };", f=B)
b = rep(b, '"scroll down", "go back").', '"scroll down", "scroll up a bit", "go to the top", "go back").', f=B)
wr(B, b)

# ── public/app.js
A = 'public/app.js'; a = rd(A)
# 1) voice: no filler line before the answer
a = rep(a, "      ngWarm(FT); const fillP = ngOn() ? ngFill() : (NTTS() || ownV()) ? (/^(Auto|English|Nigerian Pidgin)$/.test(lang) ? pSpeak(FT[Math.floor(Math.random() * FT.length)]) : Promise.resolve()) : fillOK() ? playB64(FILLC.clips[Math.floor(Math.random() * FILLC.clips.length)]) : Promise.resolve();",
        "      const fillP = Promise.resolve();   /* v1.9.35 owner: no \"Hmm, good question\" — he just answers */", f=A)
a = rep(a, "function loadFill() { if (NTTS() || ownV() || ngOn()) return;", "function loadFill() { return; if (NTTS() || ownV() || ngOn()) return;", f=A)
# 2) scroll understanding + the right scroll target
OLD_SC = "    if ((m = /^scroll(?: (?:it|the page|page))?(?: (down|up|to the top|to the bottom|top|bottom))?(?: (?:a bit|small|more|again))?$/.exec(sl)) || (m = /^go (?:to )?(?:the )?(top|bottom)(?: of the page)?$/.exec(sl))) {\n      const d = m[1] || 'down';\n      return { msg: /top/.test(d) ? 'Back at the top.' : /bottom/.test(d) ? 'At the bottom.' : d === 'up' ? 'Scrolled up.' : 'Scrolled down.', run: () => { jtHide(jo); setTimeout(() => { if (/top/.test(d)) scrollTo({ top: 0 }); else if (/bottom/.test(d)) scrollTo({ top: document.body.scrollHeight }); else scrollBy({ top: (d === 'up' ? -1 : 1) * innerHeight * 0.7 }); }, 60); } };\n    }\n"
NEW_SC = "    { const sc = jtScrollIntent(sl); if (sc) return { msg: jtScrollMsg(sc), run: () => { jtHide(jo); setTimeout(() => jtScrollDo(sc), 80); } }; }   /* v1.9.35 */\n"
a = rep(a, OLD_SC, NEW_SC, f=A)
a = rep(a, "  const jtName = L => {",
        "  /* v1.9.35 scroll: natural words, speech slips (stroll/scrawl), amounts, repeat — and the right scroller */\n"
        "  let JT_SC = { d: 'down', at: 0 };\n"
        "  function jtScrollIntent(x) {\n"
        "    let s = String(x || '').toLowerCase().replace(/[\\u2019]/g, \"'\").replace(/[?.!,]+/g, ' ').replace(/\\b(?:stroll|scrawl|scrol+|scrow|skrol+|squall|scroll)(?:ing|s|ed)?\\b/g, 'scroll').replace(/\\s+/g, ' ').trim().replace(JN_PRE, '').trim();\n"
        "    s = s.replace(/^(?:(?:i said|i say|i want you to|i need you to|help me|you should|make you|abeg|please|kindly|oya|now|just|can you|could you|will you|would you)\\s+)+/, '').replace(/\\s+(?:please|abeg|for me|now|oya|sharp sharp|quick|jare)+$/g, '').trim();\n"
        "    if (!s || /\\b(?:don'?t|do not|never|stop|no need)\\b/.test(s)) return null;\n"
        "    const amt = /\\b(?:a bit|a little|little|small small|small|slightly|abit|small bit)\\b/.test(s) ? 0.35 : /\\b(?:a lot|plenty|well well|far|much)\\b/.test(s) ? 1.2 : 0.7;\n"
        "    if (/^(?:(?:keep|continue)(?: scroll| going| moving)?|more|scroll more|scroll again|again|further|go on|carry on|next)$/.test(s) && Date.now() - JT_SC.at < 120e3) return { d: JT_SC.d, amt };\n"
        "    if (/^(?:down|up)(?: (?:a bit|a little|small|small small|more|again))?$/.test(s) && Date.now() - JT_SC.at < 120e3) return { d: /^up/.test(s) ? 'up' : 'down', amt };\n"
        "    let m = /\\b(?:scroll|swipe|slide|move|go|page|push)(?: (?:it|am|me|this|the page|the screen|page|screen|small|small small|a bit|a little|little|more|again|back|all the way|right|further|well well))* (down|up|downward|upward|downwards|upwards|to the top|to the bottom|to the end|to the start|top|bottom|end|start)\\b/.exec(s);\n"
        "    if (!m && /^scroll(?: (?:it|the page|page|screen|the screen|more|again|small|a bit|a little))*$/.test(s)) m = [s, 'down'];\n"
        "    if (!m) return null;\n"
        "    if (/^(?:go|move|push)$/.test((/\\b(scroll|swipe|slide|move|go|page|push)\\b/.exec(s) || [])[1] || '') && !/^(?:(?:go|move|push)\\b)/.test(s)) return null;   /* \"the price will go up\" is not a command */\n"
        "    let d = m[1]; d = /top|start/.test(d) ? 'top' : /bottom|end/.test(d) || /all the way down/.test(s) ? 'bottom' : /up/.test(d) ? (/all the way up/.test(s) ? 'top' : 'up') : 'down';\n"
        "    return { d, amt };\n"
        "  }\n"
        "  function jtScroller() {   /* what actually scrolls on this screen */\n"
        "    const can = el => el && el.scrollHeight > el.clientHeight + 30 && /(auto|scroll)/.test(getComputedStyle(el).overflowY);\n"
        "    try { if (typeof tab !== 'undefined' && tab === 'gs') { const f = document.getElementById('gsFrame'), w = f && f.contentWindow, dd = w && w.document; if (dd && dd.documentElement.scrollHeight > w.innerHeight + 30) return { win: w, doc: dd }; } } catch (e) { }\n"
        "    const de = document.scrollingElement || document.documentElement; if (de.scrollHeight > innerHeight + 30) return { win: window, doc: document };\n"
        "    let best = null, bh = 0; document.querySelectorAll('main, section, div, ul').forEach(el => { if (el.closest('#jhBox, #jvO, #jgCard')) return; if (!el.offsetParent || !can(el)) return; const h = el.getBoundingClientRect().height; if (h > bh && h > 180) { best = el; bh = h; } });\n"
        "    return best ? { el: best } : { win: window, doc: document };\n"
        "  }\n"
        "  function jtScrollDo(sc) {\n"
        "    JT_SC = { d: sc.d === 'top' ? 'down' : sc.d === 'bottom' ? 'up' : sc.d, at: Date.now() };\n"
        "    const t = jtScroller(), el = t.el || null, w = t.win, se = el || (t.doc.scrollingElement || t.doc.documentElement), vh = el ? el.clientHeight : w.innerHeight;\n"
        "    const to = sc.d === 'top' ? 0 : sc.d === 'bottom' ? se.scrollHeight : null, dy = (sc.d === 'up' ? -1 : 1) * Math.round(vh * (sc.amt || 0.7));\n"
        "    const tgt = el || w; try { to != null ? tgt.scrollTo({ top: to, behavior: 'smooth' }) : tgt.scrollBy({ top: dy, behavior: 'smooth' }); } catch (e) { to != null ? tgt.scrollTo(0, to) : tgt.scrollBy(0, dy); }\n"
        "  }\n"
        "  function jtScrollMsg(sc) {\n"
        "    try { const t = jtScroller(), se = t.el || (t.doc.scrollingElement || t.doc.documentElement), vh = t.el ? t.el.clientHeight : t.win.innerHeight, y = se.scrollTop, max = se.scrollHeight - vh;\n"
        "      if ((sc.d === 'down' || sc.d === 'bottom') && y >= max - 4) return 'That\\'s the bottom of this screen already.';\n"
        "      if ((sc.d === 'up' || sc.d === 'top') && y <= 4) return 'You\\'re at the top already.'; } catch (e) { }\n"
        "    const P = { top: ['Back at the top.', 'Top of the page.'], bottom: ['All the way down.', 'That\\'s the bottom.'], up: ['Going up.', 'Up a bit.', 'Moved up.'], down: ['Going down.', 'Down a bit.', 'Moved down.'] }[sc.d];\n"
        "    return P[Math.floor(Math.random() * P.length)];\n"
        "  }\n"
        "  const jtName = L => {", f=A)
# question / single-part gates must let scroll through ("can you scroll down?", "stroll down", "move up")
a = rep(a, "    if (JN_Q.test(sl.replace(JN_PRE, '')) || /\\?/.test(s)) return null;\n    const parts",
        "    if (jtScrollIntent(sl) && !/\\b(?:and then|then|after that)\\b/.test(sl)) { const st = jtStep(s, jo); if (st && st.run) { st.run(); return st.msg; } }   /* v1.9.35 scroll always obeys */\n"
        "    if (JN_Q.test(sl.replace(JN_PRE, '')) || /\\?/.test(s)) return null;\n    const parts", f=A)
a = rep(a, "    const isTapCmd = x => /^(?:tap|click|press|hit|touch|select|choose|pick|toggle|push|scroll|go back|back$|go (?:to )?(?:the )?(?:top|bottom))/i.test(x.replace(JN_PRE, ''));",
        "    const isTapCmd = x => /^(?:tap|click|press|hit|touch|select|choose|pick|toggle|push|scroll|go back|back$|go (?:to )?(?:the )?(?:top|bottom))/i.test(x.replace(JN_PRE, '')) || !!jtScrollIntent(x);", f=A)
a = rep(a, "(?=(?:tap|click|press|hit|select|choose|pick|toggle|open|go|take|show|scroll|switch|pull|bring)\\b)",
        "(?=(?:tap|click|press|hit|select|choose|pick|toggle|open|go|take|show|scroll|stroll|swipe|move|switch|pull|bring)\\b)", f=A)
a = rep(a, "MINE = '1.9.34'", "MINE = '1.9.35'", f=A)
wr(A, a)

S = 'server.js'; t = rd(S); t = rep(t, "PRIME_BUILD = '1.9.34';", "PRIME_BUILD = '1.9.35';", f=S); wr(S, t)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-34-fsig', 'sentinel-fxprime-v1-9-35-human', f=W); wr(W, w)
print('v1.9.35 patched')
