#!/usr/bin/env python3
# v1.5.7L LOOK ONLY (owner Nov 11: 'Only the new look' — on top of v1.5.5, NO TP fix). Traxa look for Sentinel FX Prime (apply on top of v1.5.6: unpack_head.sh && patch_tpguard.py && patch_traxa.py)
import pathlib, sys
P = pathlib.Path('/home/user/prime/app/src/public')
T = pathlib.Path('/home/user/prime/traxa')
idx = (P / 'index.html').read_text()
app = (P / 'app.js').read_text()
sw = (P / 'sw.js').read_text()
assert 'txCss' not in idx and 'TRAXA LOOK' not in app, 'already patched'
assert idx.count('</head>') == 1
idx = idx.replace('</head>', '<style id="txBase">' + (T / 'traxa-base.css').read_text() + '</style>\n<style id="txCss">' + (T / 'traxa.css').read_text() + '</style>\n<script>try{if(localStorage.getItem("sfx.uiMode")==='"old"')document.getElementById("txCss").disabled=true}catch(e){}</script>\n</head>')
idx = idx.replace('<meta name="theme-color" content="#000000">', '<meta name="theme-color" content="#050608">')
TJ = (T / 'traxa.js').read_text()
g = " ⛔ TP1 TOO CLOSE means the target is too near the live price after costs — skip it. ✅ TESTED SETUP marks the one forming type that tested profitable after costs."
assert TJ.count(g) == 1, 'guide text'
TJ = TJ.replace(g, "")
app = app.rstrip() + '\n' + TJ
assert sw.count("sentinel-fxprime-v1-5-5-flog") == 1
sw = sw.replace("sentinel-fxprime-v1-5-5-flog", "sentinel-fxprime-v1-5-7-look")
(P / 'index.html').write_text(idx); (P / 'app.js').write_text(app); (P / 'sw.js').write_text(sw)
print('traxa patched', len(idx), len(app))
# fonts (Orbitron + Inter, SIL OFL) served from Prime itself so the look works offline / in the APK
import shutil
F = P / 'fonts'; F.mkdir(exist_ok=True)
for n in ('orbitron.woff2', 'inter.woff2'): shutil.copy(T / 'fonts' / n, F / n)
S = pathlib.Path('/home/user/prime/app/src/server.js'); srv = S.read_text()
old = "'.apk': 'application/vnd.android.package-archive' };"
assert srv.count(old) == 1
srv = srv.replace(old, "'.apk': 'application/vnd.android.package-archive', '.woff2': 'font/woff2' };")
old2 = "if (url.pathname === '/api/owner/settings') { if (typeof body.notifyNew === 'boolean') owner.notifyNew = body.notifyNew;"
assert srv.count(old2) == 1
srv = srv.replace(old2, "if (url.pathname === '/api/owner/settings') { if (body.ui === 'new' || body.ui === 'old') { settings.ui = body.ui; save('settings.json', settings); say('SYS', 'App look switched to ' + (body.ui === 'old' ? 'CLASSIC' : 'NEW') + ' by the owner', null, 'ok'); } if (typeof body.notifyNew === 'boolean') owner.notifyNew = body.notifyNew;")
S.write_text(srv); print('fonts + mime + look switch ok')
