# Prime v1.9.11: quality score on Prime Plus cards (owner: "What about quality score on plus"). Applies to the v1910 source.
# Display only: Prime's provisional plans re-priced with Plus rules (TP 0.25 × stop, Monthly check on trend). No new alerts, no rule changes.
import os, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = '/home/user/prime/app/src'
def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(SRC, p), 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:80], c); return s.replace(a, b)
shutil.copy(os.path.join(HERE, 'plus-agent.js'), os.path.join(SRC, 'lib/plus-agent.js'))
w = rd('public/sw.js'); w = rep(w, "sentinel-fxprime-v1-9-10-plusform", "sentinel-fxprime-v1-9-11-plusq"); wr('public/sw.js', w)
a = rd('public/app.js'); i = a.index('/* v1.9.8 💎 PRIME PLUS tab (own bottom button).')
a = a[:i] + open(os.path.join(HERE, 'plus_panel.js'), encoding='utf-8').read().lstrip('\n').replace('\n/* v1.9.8', '/* v1.9.8', 1)
assert a.count('PRIME PLUS tab (own bottom button)') == 1
wr('public/app.js', a)
print('v1911 patched')
