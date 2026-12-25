#!/usr/bin/env python3
# Prime v1.9.34 — owner Nov 14: "John is not fast in opening" + "Give John full access to click on anything but not codes"
#  1 Instant open: the page opens on the phone immediately (client-side nav intent), his guide text fills the card when the AI answers.
#  2 John taps anything inside Prime ("tap Swing", "open Gap Sniper and tap Intraday", "scroll down", "go back"), never access codes/unlock/passwords;
#    delete/trade/pause/send buttons need a "yes" first.
# chain: bash unpack_local.sh builds/v1933.js && python3 v1934/patch_v1934.py
import os
R = '/home/user/prime/app/src/'; H = os.path.dirname(os.path.abspath(__file__))
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a); assert c == n, f'{f}: expected {n} got {c}: {a[:90]}'; return s.replace(a, b)

A = 'public/app.js'; s = rd(A)
tap = open(os.path.join(H, 'john_tap.js'), encoding='utf-8').read()
s = rep(s, "  function jCmd(q, jo) {\n", tap + "  function jCmd(q, jo) {\n", f=A)
s = rep(s, "    if (window.SentinelApp && typeof SentinelApp.phoneDo === 'function' && bgSt().acc) {\n      const PH",
        "    { const ia = jInApp(q, jo); if (ia) return ia; }   /* v1.9.34 John taps anything inside Prime (never codes) */\n    if (window.SentinelApp && typeof SentinelApp.phoneDo === 'function' && bgSt().acc) {\n      const PH", f=A)
s = rep(s, "PRIME_GO('chart', { sym: sy, keep: 1 }), 700);", "PRIME_GO('chart', { sym: sy, keep: 1 }), 30);", f=A)
s = rep(s, "PRIME_GO(p, { keep: 1 }), 700);", "PRIME_GO(p, { keep: 1 }), 30);", f=A)
s = rep(s, "   // v1.7.2 voice commands\n",
        "   // v1.7.2 voice commands\n    let preNav = null; if (!att) { try { preNav = jNavLocal(q); } catch (e) { preNav = null; } if (preNav) jGuide({ a: '✅ ' + preNav.label + (preNav.sym ? ' · ' + preNav.sym : '') + ' is open. ⏳ ' + NM() + ' is getting your guide…', go: preNav }, opt); }   /* v1.9.34 instant open: the page opens NOW, the guide fills in */\n", f=A)
s = rep(s, "if (!opt.vm) await new Promise(z => setTimeout(z, Math.min(1200, 250 + j.a.length * 4)));",
        "if (!opt.vm && !preNav) await new Promise(z => setTimeout(z, Math.min(1200, 250 + j.a.length * 4)));", f=A)
s = rep(s, "if (j.go) setTimeout(() => jGuide(j, opt), 900);",
        "if (preNav) jGuide(j.go ? j : Object.assign({}, j, { go: preNav }), Object.assign({}, opt, { upd: 1, noNav: !j.go || (j.go.tab === preNav.tab && (j.go.sym || '') === (preNav.sym || '')) })); else if (j.go) setTimeout(() => jGuide(j, opt), 250);", f=A)
s = rep(s, "else { hist.push({ role: 'assistant', content: j.error || 'John can\\'t answer right now. Try again.', err: 1 });",
        "else { if (preNav) jGuide({ a: '✅ ' + preNav.label + ' is open. Ask me anything about it.', go: preNav }, Object.assign({}, opt, { upd: 1, noNav: true })); hist.push({ role: 'assistant', content: j.error || 'John can\\'t answer right now. Try again.', err: 1 });", f=A)
s = rep(s, "      if (!opt || !opt.vm) { isOpen = false; setTimeout(place, 50); box.classList.remove('on');",
        "      if (opt && opt.upd && isOpen) return;   /* v1.9.34 he reopened the chat: the answer is there */\n      if ((!opt || !opt.vm) && !(opt && opt.upd)) { isOpen = false; setTimeout(place, 50); box.classList.remove('on');", f=A)
s = rep(s, "      if (g.sym && typeof choose === 'function' && typeof D !== 'undefined'", "      if (!(opt && opt.noNav) && g.sym && typeof choose === 'function' && typeof D !== 'undefined'", f=A)
s = rep(s, "      if (g.tab) { setTab(g.tab); window.scrollTo(0, 0); }\n",
        "      if (g.tab && !(opt && opt.noNav)) { setTab(g.tab); window.scrollTo(0, 0); }\n      if (opt && opt.upd && typeof tab !== 'undefined' && g.tab && tab !== g.tab) return;   /* v1.9.34 he already moved on */\n", f=A)
# access-code card is off-limits for John's taps
s = rep(s, "if (!R || !R.members) return `<div style=", "if (!R || !R.members) return `<div data-jtno=\"1\" style=", f=A)
i = s.index('🎟 MEMBER ACCESS</span>', s.index('const act = L.filter(m => m.did && !m.off && !m.expired)')); j = s.rindex('return `<div style=', 0, i); assert i - j < 500
s = s[:j] + 'return `<div data-jtno="1" style=' + s[j + len('return `<div style='):]
s = rep(s, "MINE = '1.9.33'", "MINE = '1.9.34'", f=A)
wr(A, s)

S = 'server.js'; t = rd(S)
t = rep(t, "PRIME_BUILD = '1.9.33';", "PRIME_BUILD = '1.9.34';", f=S)
wr(S, t)

W = 'public/sw.js'; w = rd(W)
w = rep(w, 'sentinel-fxprime-v1-9-33-store', 'sentinel-fxprime-v1-9-34-tap', f=W)
wr(W, w)

B = 'lib/aibot.js'; b = rd(B)
b = rep(b, 'HOW YOU TALK (very important — owner: "it should act human"):\n',
        'IN-APP TAPS (v1.9.34): the APP itself taps any button inside Prime when the user says "tap / click / press <the words on the button>" (e.g. "tap Swing", "open Gap Sniper and tap Intraday", "scroll down", "go back"). So never say you cannot press buttons in Prime — tell them to say "tap" + the button name. It never touches access codes, unlock or passwords, and asks "yes?" before delete / trade / pause / send buttons.\n'
        'HOW YOU TALK (very important — owner: "it should act human"):\n', f=B)
wr(B, b)
print('v1.9.34 patched')
