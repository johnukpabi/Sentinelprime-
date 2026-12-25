# Sentinel FX Prime v1.9.4 "CRT = Prime gate" — CRT signals must pass Prime's full TREND gate; forming alerts need HTF + Prime quality ≥ 60.
# Apply to app/src unpacked from builds/v193.js.
import os, shutil
SRC = '/home/user/prime/app/src'; HERE = '/home/user/prime/v194'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:80], c); return s.replace(a, b)
shutil.copy(os.path.join(HERE, 'crt-agent.js'), os.path.join(SRC, 'lib/crt-agent.js'))
s = rd('server.js')
s = rep(s, "    if (type === 'forming') { title = `🧩 CRT FORMING · ${g.side} ${g.sym} · ${g.tfl} · TEST`;", "    if (type === 'forming') { title = `🧩 CRT FORMING · ${g.side} ${g.sym} · ${g.tfl} · Q${g.pq} · TEST`;")
s = rep(s, "(50%) · ${lots} lots${g.note ? ' · ⚠ ' + g.note : ''}`; }", "(50%) · ${lots} lots${g.wait && g.wait.length ? '\\nPrime still needs: ' + g.wait.join(' · ') : ''}${g.note ? ' · ⚠ ' + g.note : ''}`; }")
s = rep(s, "\\n${lots} lots ($${g.riskUSD} risk) · ${ltf} MSS confirmed`; }", "\\n${lots} lots ($${g.riskUSD} risk) · ${ltf} MSS · ✅ Prime gate 6/6 · Q${g.pq}`; }")
wr('server.js', s)
w = rd('public/sw.js'); w = rep(w, "const CACHE = 'sentinel-fxprime-v1-9-3-crtsig';", "const CACHE = 'sentinel-fxprime-v1-9-4-crtgate';"); wr('public/sw.js', w)
a = rd('public/app.js')
i = a.index('/* v1.9.3 📡 CRT SIGNALS panel (TEST)'); a = a[:i].rstrip('\n') + '\n' + open(os.path.join(HERE, 'crt_panel.js'), encoding='utf-8').read().lstrip('\n')
a = rep(a, 'src="/crt/index.html?v=193"', 'src="/crt/index.html?v=194"')
wr('public/app.js', a)
print('v1.9.4 patch ok')
