# Prime v1.9.7: full Prime checklist on every CRT card (owner: "Should add everything on prime strict advanced" -> chose A). Applies to the v196 source.
import os, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = '/home/user/prime/app/src'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:70], c); return s.replace(a, b)
shutil.copy(os.path.join(HERE, 'crt-agent.js'), os.path.join(SRC, 'lib/crt-agent.js'))
w = rd('public/sw.js'); w = rep(w, "sentinel-fxprime-v1-9-6-crthide", "sentinel-fxprime-v1-9-7-crtchecks"); wr('public/sw.js', w)
a = rd('public/app.js')
i = a.index('/* v1.9.3–1.9.5 📡 CRT SIGNALS panel')
a = a[:i].rstrip('\n') + '\n' + open(os.path.join(HERE, 'crt_panel.js'), encoding='utf-8').read().lstrip('\n')
wr('public/app.js', a)
print('v197 patched')
