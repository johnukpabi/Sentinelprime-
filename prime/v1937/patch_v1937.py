#!/usr/bin/env python3
# Prime v1.9.37 — owner Nov 14 (Infinix X6887 · Android 16 · app 1.8.4): "It goes dark on me always — one response and nothing again"
# Cause: after John answers he listens again; Android often returns "no match / no speech" (his own voice tail, or you take a few
#   seconds) and v1.9.36 then went idle (dim orb) at once.
# Fix: a 45 s conversation window after every answer / tap — quiet mic restarts (beep is muted by app 1.8.4) on
#   no-speech / no-match / mic errors (max 10), then idle. + owner-only voice trace → owner phone log (op:'bglog') to see what the phone does.
# chain: bash unpack_local.sh builds/v1936.js && python3 v1937/patch_v1937.py
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a); assert c == n, f'{f}: expected {n} got {c}: {a[:110]}'; return s.replace(a, b)

A = 'public/app.js'; a = rd(A)
a = rep(a, "    const said = () => (buf + ' ' + (heard || '')).trim(); let JV_FIN = 0;",
        "    const said = () => (buf + ' ' + (heard || '')).trim(); let JV_FIN = 0, convUntil = 0, convN = 0;\n"
        "    /* v1.9.37 owner-only voice trace → the owner phone log (helps fix voice problems on his phone) */\n"
        "    const VT = []; const vt = x => { try { if (!(me && me.owner)) return; VT.push(new Date().toTimeString().slice(0, 8) + ' 🎙 ' + x); if (VT.length >= 30) vtFlush(); } catch {} };\n"
        "    function vtFlush() { if (!VT.length) return; const ev = VT.splice(0); fetch('api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ op: 'bglog', ev, dev: 'web voice · ' + ((navigator.userAgent.match(/SentinelFXApp\\/[\\d.]+/) || ['browser'])[0]) + ' · ' + PRIME_VER() }) }).catch(() => {}); }\n"
        "    const PRIME_VER = () => { try { return typeof MINE !== 'undefined' ? MINE : ''; } catch { return ''; } };\n"
        "    setInterval(vtFlush, 15000);", f=A)
# listen(keep): a fresh 45 s window unless this is a quiet retry
a = rep(a, "    function listen() {\n      stopAll(); clearTimeout(silT); clearTimeout(contT); heard = ''; buf = '';",
        "    function listen(keep) {\n      if (!keep) { convUntil = Date.now() + 45000; convN = 0; } vt('listen' + (keep ? ' (again ' + convN + ')' : '') + ' · ' + engine());\n      stopAll(); clearTimeout(silT); clearTimeout(contT); heard = ''; buf = '';", f=A)
# failed(): quiet restarts inside the window
a = rep(a, "      if (why !== 'denied' && said()) return final(said());   /* v1.9.36 never throw away what he already heard */\n",
        "      vt('mic says: ' + why + (said() ? ' (heard ' + said().length + ' chars)' : ''));\n"
        "      if (why !== 'denied' && said()) return final(said());   /* v1.9.36 never throw away what he already heard */\n"
        "      if (/^(no-speech|no-match|nostart|client|busy|start|error-\\d+)$/.test(why) && why !== 'error-9' && Date.now() < convUntil && ++convN <= 10) {   /* v1.9.37 keep the conversation open (45 s) */\n"
        "        try { if (NAT()) SentinelApp.cancelListen(); } catch {} const g0 = gen; return setTimeout(() => { if (S === 'listen' && g0 === gen) listen(true); }, /^no-/.test(why) ? 250 : 1000); }\n", f=A)
a = rep(a, "      if (why === 'no-speech' || why === 'no-match') { stopAll(); return set('idle', 'Tap the ball and talk to me.'); }",
        "      if (why === 'no-speech' || why === 'no-match' || why === 'nostart') { stopAll(); vt('idle (quiet 45 s)'); return set('idle', 'Tap the ball and talk to me.'); }", f=A)
# trace the rest of the turn
a = rep(a, "      if (!t) return failed('no-speech');\n      failed.n = 0;",
        "      if (!t) return failed('no-speech');\n      failed.n = 0; convN = 0; vt('heard: ' + t.slice(0, 40));", f=A)
a = rep(a, "      if (!a) { set('idle', 'John couldn\\'t answer. Tap the ball to try again.'); return; }",
        "      vt(a ? 'answer ' + a.length + ' chars · voice ' + (ngOn() ? 'ng' : NTTS() ? 'phone' : ownV() ? 'own' : 'google') : 'NO ANSWER ' + ((lastJ && lastJ.error) || ''));\n"
        "      if (!a) { set('idle', 'John couldn\\'t answer. Tap the ball to try again.'); return; }", f=A)
a = rep(a, "      const next = () => { if (g === gen && S === 'speak') setTimeout(() => { if (g === gen && S === 'speak') listen(); }, 800); };",
        "      const next = () => { vt('spoke · next ' + (g === gen && S === 'speak' ? 'listen' : 'skip ' + S)); if (g === gen && S === 'speak') setTimeout(() => { if (g === gen && S === 'speak') listen(); }, 800); };", f=A)
a = rep(a, "    window.JOHN_NATIVE = { on(type, text) {\n      if (S !== 'listen') return;",
        "    window.JOHN_NATIVE = { on(type, text) {\n      if (type !== 'level' && type !== 'partial') vt('phone: ' + type + (text ? ' ' + String(text).slice(0, 30) : '') + (S !== 'listen' ? ' [ignored, ' + S + ']' : ''));\n      if (S !== 'listen') return;", f=A)
a = rep(a, "    function close() { try { window.SentinelApp && SentinelApp.bgHold && SentinelApp.bgHold(false); } catch {} stopAll();",
        "    function close() { vt('closed'); vtFlush(); try { window.SentinelApp && SentinelApp.bgHold && SentinelApp.bgHold(false); } catch {} stopAll();", f=A)
a = rep(a, "MINE = '1.9.36'", "MINE = '1.9.37'", f=A)
wr(A, a)
S = 'server.js'; t = rd(S); t = rep(t, "PRIME_BUILD = '1.9.36';", "PRIME_BUILD = '1.9.37';", f=S); wr(S, t)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-36-quiet', 'sentinel-fxprime-v1-9-37-talk', f=W); wr(W, w)
print('v1.9.37 patched')
