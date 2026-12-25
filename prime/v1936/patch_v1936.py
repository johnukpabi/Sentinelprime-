#!/usr/bin/env python3
# Prime v1.9.36 — owner Nov 14 (Infinix X6887 · Android 16 · app 1.8.2, in-app talk):
#   "They are not responding to me, I had to speak more than 4x before it responds, and that beeps should stop immediately"
# Causes found: (1) after every sentence the mic was restarted to "keep listening" → extra beep + Android 16 mic error 5,
#   (2) on a mic error John restarted and WIPED what he had already heard, (3) "no speech" restarted the mic again,
#   (4) re-listening 250 ms after John spoke hit the still-busy mic.
# Fix: send the moment Android gives the sentence · never throw away heard words · one quiet retry only (1.2 s later) ·
#   no auto re-listen on silence · 0.8 s settle before listening again · audio waits for the app's beep-mute to lift.
# + app v1.8.4 (beep muted) offered once to app users on an older version; /download serves 1.8.4.
# chain: bash unpack_local.sh builds/v1935.js && python3 v1936/patch_v1936.py
import shutil
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a); assert c == n, f'{f}: expected {n} got {c}: {a[:110]}'; return s.replace(a, b)

A = 'public/app.js'; a = rd(A)
# (2)+(3) failed(): keep heard words; no re-listen on silence; ONE retry after mic errors, with a longer settle
a = rep(a, "      if ((why === 'no-speech' || why === 'no-match' || why === 'nostart') && said()) return final(said());\n      if (why === 'no-speech' || why === 'no-match') { if (++miss < 2) return listen(); return set('idle', 'I didn\\'t hear anything. Tap the ball to talk.'); }\n      if ((why === 'client' || why === 'start' || why === 'error-11' || why === 'nostart' || why === 'error-5') && NAT() && (failed.n = (failed.n || 0) + 1) <= 2) { try { SentinelApp.bgHold && SentinelApp.bgHold(true); } catch {} return setTimeout(() => { if (S === 'listen' || S === 'idle') listen(); }, 700); }   // v1.8: Android 16 'mic error 5'",
        "      if (why !== 'denied' && said()) return final(said());   /* v1.9.36 never throw away what he already heard */\n      if (why === 'no-speech' || why === 'no-match') { stopAll(); return set('idle', 'Tap the ball and talk to me.'); }   /* v1.9.36 no extra mic restart (= no extra beep) */\n      if ((why === 'client' || why === 'start' || why === 'error-11' || why === 'nostart' || why === 'error-5' || why === 'busy') && NAT() && (failed.n = (failed.n || 0) + 1) <= 1) { try { SentinelApp.bgHold && SentinelApp.bgHold(true); } catch {} try { SentinelApp.cancelListen(); } catch {} return setTimeout(() => { if (S === 'listen' || S === 'idle') listen(); }, 1200); }   // v1.8: Android 16 'mic error 5' · v1.9.36 one retry, 1.2 s settle", f=A)
# (1) native final → send now (no restart = no extra beep, no error 5)
a = rep(a, "        clearTimeout(contT); const g = gen; contT = setTimeout(() => { if (g === gen && S === 'listen') { try { SentinelApp.cancelListen(); } catch {} final(buf); } }, 1500);\n        try { SentinelApp.listen(code()); } catch { final(buf); } }   // you only paused → keep listening; quiet for 1.5 s → send",
        "        clearTimeout(contT); JV_FIN = Date.now(); final(buf); }   /* v1.9.36 Android already waited for you to finish → John answers now (no mic restart, no extra beep) */", f=A)
a = rep(a, "    const said = () => (buf + ' ' + (heard || '')).trim();", "    const said = () => (buf + ' ' + (heard || '')).trim(); let JV_FIN = 0;", f=A)
# (4) settle before listening again after he spoke
a = rep(a, "      const next = () => { if (g === gen && S === 'speak') listen(); };",
        "      const next = () => { if (g === gen && S === 'speak') setTimeout(() => { if (g === gen && S === 'speak') listen(); }, 800); };   /* v1.9.36 let Android free the mic first */", f=A)
# his voice never starts while the app's beep-mute is still on (0.35 s after the result)
a = rep(a, "      const a = await send(t, { vm: true });\n      if (g !== gen || S === 'off') return;\n      if (!a) {",
        "      const a = await send(t, { vm: true });\n      if (g !== gen || S === 'off') return;\n      if (NAT() && JV_FIN) { const w = 450 - (Date.now() - JV_FIN); if (w > 0) await new Promise(z => setTimeout(z, w)); if (g !== gen || S === 'off') return; }   /* v1.9.36 */\n      if (!a) {", f=A)
# offer the quiet app once
a += r'''
/* v1.9.36 app v1.8.4 = John's mic without the beep → offer it once to app users on an older version (never the store edition) */
(function () { try {
  const m = /SentinelFXApp\/([\d.]+)( store)?/.exec(navigator.userAgent || ''); if (!m || m[2]) return;
  const v = m[1].split('.').map(Number), old = (v[0] || 0) * 1e6 + (v[1] || 0) * 1e3 + (v[2] || 0) < 1008004; if (!old) return;
  if (localStorage.getItem('sfx.app184')) return;
  setTimeout(() => { if (document.getElementById('app184')) return; const d = document.createElement('div'); d.id = 'app184';
    d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147479000;background:#111;border:1.5px solid #d4af37;border-radius:14px;padding:11px 12px;color:#eee;font:13px/1.4 Inter,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.6);display:flex;gap:10px;align-items:center';
    d.innerHTML = '<div style="flex:1"><b style="color:#f3d77a">🔕 New Prime app 1.8.4</b><br>John\'s mic without the beep. Install it over this one — your login stays.</div><a href="SentinelFXPrime.apk" id="app184g" style="background:#d4af37;color:#000;font-weight:800;border-radius:10px;padding:8px 11px;text-decoration:none;white-space:nowrap">⬇ Get it</a><button id="app184x" aria-label="Close" style="background:none;border:0;color:#999;font-size:18px">✕</button>';
    document.body.appendChild(d); const done = () => { localStorage.setItem('sfx.app184', '1'); d.remove(); };
    document.getElementById('app184x').onclick = done; document.getElementById('app184g').addEventListener('click', () => setTimeout(done, 300)); }, 6000);
} catch (e) { } })();
'''
a = rep(a, "MINE = '1.9.35'", "MINE = '1.9.36'", f=A)
wr(A, a)

S = 'server.js'; t = rd(S); t = rep(t, "PRIME_BUILD = '1.9.35';", "PRIME_BUILD = '1.9.36';", f=S); wr(S, t)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-35-human', 'sentinel-fxprime-v1-9-36-quiet', f=W); wr(W, w)
shutil.copy('/home/user/prime/android_src/SentinelFXPrime-v1.8.4.apk', R + 'public/SentinelFXPrime.apk')
D = 'public/download.html'; d = rd(D); d = rep(d, 'Android app v1.8.2', 'Android app v1.8.4', f=D); wr(D, d)
print('v1.9.36 patched')
