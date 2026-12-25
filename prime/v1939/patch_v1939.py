# Prime v1.9.39 — owner Nov 14 16:24: "Everything in Prime" grid → members' view only, not on the owner account
import sys
R = '/home/user/prime/app/src/'
def rd(f): return open(R + f, encoding='utf-8').read()
def wr(f, s): open(R + f, 'w', encoding='utf-8').write(s)
def rep(s, a, b, n=1, f=''):
    c = s.count(a)
    if c != n: sys.exit('COUNT %s %d!=%d: %r' % (f, c, n, a[:90]))
    return s.replace(a, b)
A = 'public/app.js'; a = rd(A)
a = rep(a, "    const own = !!(ME && ME.owner), mem = !!(ME && !ME.owner);\n    const T = [['signal', 'Setups']",
        "    const own = !!(ME && ME.owner), mem = !!(ME && !ME.owner);\n"
        "    if (!mem) { el.style.display = 'none'; el.innerHTML = ''; lkSig = ''; return; }   /* v1.9.39 members only — the owner uses the Owner panel */\n"
        "    el.style.display = '';\n"
        "    const T = [['signal', 'Setups']", f=A)
a = rep(a, "MINE = '1.9.38'", "MINE = '1.9.39'", f=A)
wr(A, a)
S = 'server.js'; t = rd(S); t = rep(t, "PRIME_BUILD = '1.9.38';", "PRIME_BUILD = '1.9.39';", f=S); wr(S, t)
W = 'public/sw.js'; w = rd(W); w = rep(w, 'sentinel-fxprime-v1-9-38-owner', 'sentinel-fxprime-v1-9-39-grid', f=W); wr(W, w)
print('v1.9.39 patched')
